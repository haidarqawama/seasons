// Package importer memindahkan konten snapshot SQLite ke MariaDB dengan
// verifikasi manifest sebelum menulis apa pun.
package importer

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
	"time"

	_ "modernc.org/sqlite" // driver SQLite pure-Go, hanya untuk baca sumber
)

// ContentTables adalah tabel konten yang dipindahkan, berurutan agar kategori
// terisi sebelum item menu (foreign key). schema_migrations tidak disertakan;
// MariaDB mencatat versi migrasinya sendiri.
var ContentTables = []string{
	"site_settings",
	"menu_categories",
	"menu_items",
	"galleries",
	"reviews",
	"admin_users",
	"reservations",
}

// ExcludedReservation adalah satu baris reservasi yang tidak dipindahkan,
// beserta alasan verifikasi yang wajib diisi.
type ExcludedReservation struct {
	ID     int64  `json:"id"`
	Reason string `json:"reason"`
}

// Manifest mengidentifikasi snapshot sumber dan aturan pemindahannya.
type Manifest struct {
	SourceID       string                `json:"source_id"`
	SourcePath     string                `json:"source_path"`
	SnapshotSHA256 string                `json:"snapshot_sha256"`
	RowCounts      map[string]int        `json:"row_counts"`
	ExcludedRSVP   []ExcludedReservation `json:"excluded_rsvp"`
}

// Validate memastikan manifest lengkap dan konsisten: identitas sumber,
// checksum, jumlah baris tiap tabel konten, serta pengecualian RSVP yang
// punya alasan dan tidak duplikat.
func (m Manifest) Validate() error {
	if strings.TrimSpace(m.SourceID) == "" {
		return fmt.Errorf("source_id wajib diisi")
	}
	if strings.TrimSpace(m.SourcePath) == "" {
		return fmt.Errorf("source_path wajib diisi")
	}
	if !isSHA256Hex(m.SnapshotSHA256) {
		return fmt.Errorf("snapshot_sha256 harus 64 digit heksadesimal, dapat %q", m.SnapshotSHA256)
	}
	if len(m.RowCounts) == 0 {
		return fmt.Errorf("row_counts wajib memuat jumlah baris tiap tabel konten")
	}
	for _, table := range ContentTables {
		if _, ok := m.RowCounts[table]; !ok {
			return fmt.Errorf("row_counts tidak memuat tabel %s", table)
		}
	}
	seen := make(map[int64]bool, len(m.ExcludedRSVP))
	for _, e := range m.ExcludedRSVP {
		if e.ID <= 0 {
			return fmt.Errorf("eksklusi RSVP id %d tidak valid", e.ID)
		}
		if seen[e.ID] {
			return fmt.Errorf("eksklusi RSVP id %d duplikat", e.ID)
		}
		seen[e.ID] = true
		if strings.TrimSpace(e.Reason) == "" {
			return fmt.Errorf("eksklusi RSVP id %d wajib punya alasan", e.ID)
		}
	}
	return nil
}

// LoadManifest membaca dan memvalidasi manifest JSON dari disk.
func LoadManifest(path string) (Manifest, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return Manifest{}, fmt.Errorf("baca manifest %s: %w", path, err)
	}
	var m Manifest
	if err := json.Unmarshal(data, &m); err != nil {
		return Manifest{}, fmt.Errorf("parse manifest %s: %w", path, err)
	}
	if err := m.Validate(); err != nil {
		return Manifest{}, fmt.Errorf("manifest %s tidak valid: %w", path, err)
	}
	return m, nil
}

// NewManifest membaca snapshot sumber lalu menghitung identitasnya: checksum
// SHA-256 dan jumlah baris tiap tabel konten. Dipakai operator untuk membuat
// manifest cutover; daftar pengecualian RSVP diberikan eksplisit.
func NewManifest(srcPath, sourceID string, exclusions []ExcludedReservation) (Manifest, error) {
	sum, err := sha256File(srcPath)
	if err != nil {
		return Manifest{}, err
	}
	conn, err := OpenReadOnly(srcPath)
	if err != nil {
		return Manifest{}, err
	}
	defer conn.Close()

	counts, err := countContentTables(context.Background(), conn)
	if err != nil {
		return Manifest{}, fmt.Errorf("hitung baris sumber %s: %w", srcPath, err)
	}
	abs, err := filepath.Abs(srcPath)
	if err != nil {
		return Manifest{}, fmt.Errorf("path absolut %s: %w", srcPath, err)
	}
	m := Manifest{
		SourceID:       sourceID,
		SourcePath:     abs,
		SnapshotSHA256: sum,
		RowCounts:      counts,
		ExcludedRSVP:   exclusions,
	}
	if err := m.Validate(); err != nil {
		return Manifest{}, fmt.Errorf("manifest baru tidak valid: %w", err)
	}
	return m, nil
}

// VerifySource memastikan srcPath adalah snapshot yang tercatat di manifest:
// identitas path, checksum SHA-256, dan jumlah baris tiap tabel konten.
// Setiap ketidakcocokan mengembalikan error sebelum ada penulisan.
func VerifySource(srcPath string, m Manifest) error {
	if err := m.Validate(); err != nil {
		return fmt.Errorf("manifest tidak valid: %w", err)
	}
	same, err := sameFilePath(srcPath, m.SourcePath)
	if err != nil {
		return fmt.Errorf("bandingkan path sumber: %w", err)
	}
	if !same {
		return fmt.Errorf("path sumber %q tidak cocok dengan manifest %q", srcPath, m.SourcePath)
	}
	sum, err := sha256File(srcPath)
	if err != nil {
		return err
	}
	if !strings.EqualFold(sum, m.SnapshotSHA256) {
		return fmt.Errorf("checksum snapshot %s = %s, manifest = %s; sumber tidak cocok",
			srcPath, sum, m.SnapshotSHA256)
	}

	conn, err := OpenReadOnly(srcPath)
	if err != nil {
		return err
	}
	defer conn.Close()

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	got, err := countContentTables(ctx, conn)
	if err != nil {
		return fmt.Errorf("hitung baris sumber %s: %w", srcPath, err)
	}
	for _, table := range ContentTables {
		if got[table] != m.RowCounts[table] {
			return fmt.Errorf("jumlah baris %s = %d, manifest = %d; sumber tidak cocok",
				table, got[table], m.RowCounts[table])
		}
	}
	return nil
}

// OpenReadOnly membuka snapshot SQLite dalam mode baca-saja. Ini satu-satunya
// jalur yang dipakai importer untuk menyentuh file sumber.
func OpenReadOnly(srcPath string) (*sql.DB, error) {
	dsn := "file:" + escapeDSNPath(srcPath) +
		"?mode=ro" +
		"&_pragma=query_only(1)" +
		"&_pragma=busy_timeout(5000)"
	conn, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, fmt.Errorf("buka sqlite read-only %s: %w", srcPath, err)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := conn.PingContext(ctx); err != nil {
		conn.Close()
		return nil, fmt.Errorf("ping sqlite read-only %s: %w", srcPath, err)
	}
	return conn, nil
}

// countContentTables menghitung baris tiap tabel konten pada koneksi mana pun
// (SQLite sumber maupun MariaDB target) — namanya sama di keduanya.
func countContentTables(ctx context.Context, conn *sql.DB) (map[string]int, error) {
	out := make(map[string]int, len(ContentTables))
	for _, table := range ContentTables {
		var n int
		if err := conn.QueryRowContext(ctx, "SELECT COUNT(*) FROM "+table).Scan(&n); err != nil {
			return nil, fmt.Errorf("hitung baris tabel %s: %w", table, err)
		}
		out[table] = n
	}
	return out, nil
}

// sha256File menghitung checksum SHA-256 (heksadesimal huruf kecil) sebuah file.
func sha256File(path string) (string, error) {
	f, err := os.Open(path)
	if err != nil {
		return "", fmt.Errorf("buka file untuk checksum %s: %w", path, err)
	}
	defer f.Close()
	h := sha256.New()
	if _, err := io.Copy(h, f); err != nil {
		return "", fmt.Errorf("hash file %s: %w", path, err)
	}
	return hex.EncodeToString(h.Sum(nil)), nil
}

// sameFilePath membandingkan identitas dua path: absolut lalu hasil
// resolusi symlink bila keduanya dapat diselesaikan.
func sameFilePath(a, b string) (bool, error) {
	aa, err := filepath.Abs(a)
	if err != nil {
		return false, err
	}
	bb, err := filepath.Abs(b)
	if err != nil {
		return false, err
	}
	if filepath.Clean(aa) == filepath.Clean(bb) {
		return true, nil
	}
	ra, errA := filepath.EvalSymlinks(aa)
	rb, errB := filepath.EvalSymlinks(bb)
	if errA == nil && errB == nil {
		return ra == rb, nil
	}
	return false, nil
}

func isSHA256Hex(s string) bool {
	if len(s) != 64 {
		return false
	}
	_, err := hex.DecodeString(s)
	return err == nil
}

// escapeDSNPath meng-encode karakter bermakna khusus dalam DSN berbasis URI.
func escapeDSNPath(path string) string {
	return strings.NewReplacer("?", "%3F", "#", "%23", " ", "%20").Replace(path)
}
