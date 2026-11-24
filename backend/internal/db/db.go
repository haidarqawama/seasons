// Package db menangani koneksi SQLite dan menjalankan migrasi.
package db

import (
	"context"
	"database/sql"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"

	_ "modernc.org/sqlite" // driver SQLite pure-Go, tanpa cgo
)

// Open membuka database SQLite pada path tertentu, membuat direktori induk
// bila belum ada, dan mengaktifkan pragma penting (foreign key, WAL).
func Open(path string) (*sql.DB, error) {
	if dir := filepath.Dir(path); dir != "" && dir != "." {
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return nil, fmt.Errorf("buat direktori database: %w", err)
		}
	}

	dsn := "file:" + escapeDSNPath(path) +
		"?_pragma=busy_timeout(5000)" +
		"&_pragma=journal_mode(WAL)" +
		"&_pragma=foreign_keys(1)" +
		"&_pragma=synchronous(NORMAL)"

	conn, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, fmt.Errorf("buka sqlite: %w", err)
	}
	conn.SetMaxOpenConns(4)
	conn.SetMaxIdleConns(4)
	conn.SetConnMaxLifetime(time.Hour)

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := conn.PingContext(ctx); err != nil {
		conn.Close()
		return nil, fmt.Errorf("ping sqlite: %w", err)
	}
	return conn, nil
}

// Migrate menjalankan semua file .sql yang belum pernah diterapkan.
// Setiap file dijalankan dalam satu transaksi dan dicatat di schema_migrations.
func Migrate(ctx context.Context, conn *sql.DB, fsys fs.FS) error {
	const createTable = `CREATE TABLE IF NOT EXISTS schema_migrations (
		version    TEXT PRIMARY KEY,
		applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
	)`
	if _, err := conn.ExecContext(ctx, createTable); err != nil {
		return fmt.Errorf("buat tabel schema_migrations: %w", err)
	}
	return applyMigrations(ctx, conn, fsys)
}

// applyMigrations menerapkan file .sql berurutan yang belum tercatat di
// schema_migrations. Tabel schema_migrations diasumsikan sudah dibuat oleh
// pemanggil; logika loop ini dipakai bersama oleh Migrate (SQLite) dan
// MigrateMariaDB (MariaDB).
func applyMigrations(ctx context.Context, conn *sql.DB, fsys fs.FS) error {
	names, err := fs.Glob(fsys, "*.sql")
	if err != nil {
		return fmt.Errorf("baca daftar migrasi: %w", err)
	}
	sort.Strings(names)

	for _, name := range names {
		var applied int
		if err := conn.QueryRowContext(ctx,
			`SELECT COUNT(1) FROM schema_migrations WHERE version = ?`, name,
		).Scan(&applied); err != nil {
			return fmt.Errorf("cek migrasi %s: %w", name, err)
		}
		if applied > 0 {
			continue
		}

		content, err := fs.ReadFile(fsys, name)
		if err != nil {
			return fmt.Errorf("baca migrasi %s: %w", name, err)
		}

		tx, err := conn.BeginTx(ctx, nil)
		if err != nil {
			return fmt.Errorf("mulai transaksi migrasi %s: %w", name, err)
		}
		// go-sql-driver/mysql menolak multi-statement dalam satu eksekusi,
		// jadi setiap file dipecah per statement. (Catatan: MariaDB melakukan
		// implicit commit pada DDL; transaksi hanya melindungi langkah DML.)
		for i, stmt := range splitStatements(string(content)) {
			if _, err := tx.ExecContext(ctx, stmt); err != nil {
				_ = tx.Rollback()
				return fmt.Errorf("jalankan migrasi %s (statement %d): %w", name, i+1, err)
			}
		}
		if _, err := tx.ExecContext(ctx,
			`INSERT INTO schema_migrations (version) VALUES (?)`, name,
		); err != nil {
			_ = tx.Rollback()
			return fmt.Errorf("catat migrasi %s: %w", name, err)
		}
		if err := tx.Commit(); err != nil {
			return fmt.Errorf("commit migrasi %s: %w", name, err)
		}
	}
	return nil
}

// splitStatements memecah isi file SQL menjadi statement individual yang
// dipisah titik koma. Titik koma di dalam string literal ('...') dan comment
// `-- ...` tidak dianggap pemisah. Statement yang hanya berisi comment atau
// whitespace dibuang.
func splitStatements(content string) []string {
	var (
		stmts   []string
		b       strings.Builder
		inStr   bool
		inCmt   bool
		escaped bool
	)
	flush := func() {
		if stmt := strings.TrimSpace(b.String()); stmt != "" && hasExecutableSQL(stmt) {
			stmts = append(stmts, stmt)
		}
		b.Reset()
	}
	for i := 0; i < len(content); i++ {
		c := content[i]
		if inCmt {
			b.WriteByte(c)
			if c == '\n' {
				inCmt = false
			}
			continue
		}
		if inStr {
			b.WriteByte(c)
			switch {
			case escaped:
				escaped = false
			case c == '\\':
				escaped = true
			case c == '\'':
				if i+1 < len(content) && content[i+1] == '\'' {
					b.WriteByte(content[i+1])
					i++
				} else {
					inStr = false
				}
			}
			continue
		}
		switch {
		case c == '-' && i+1 < len(content) && content[i+1] == '-':
			inCmt = true
			b.WriteByte(c)
			b.WriteByte(content[i+1])
			i++
		case c == '\'':
			inStr = true
			b.WriteByte(c)
		case c == ';':
			flush()
		default:
			b.WriteByte(c)
		}
	}
	flush()
	return stmts
}

// hasExecutableSQL melaporkan apakah s masih memuat kode SQL setelah comment
// dan whitespace dibuang. Dipakai agar statement murni comment tidak dieksekusi.
func hasExecutableSQL(s string) bool {
	inStr := false
	for i := 0; i < len(s); i++ {
		c := s[i]
		if inStr {
			if c == '\'' {
				if i+1 < len(s) && s[i+1] == '\'' {
					i++
				} else {
					inStr = false
				}
			}
			continue
		}
		switch {
		case c == '-' && i+1 < len(s) && s[i+1] == '-':
			for i < len(s) && s[i] != '\n' {
				i++
			}
		case c == '\'':
			inStr = true
		case c == ' ' || c == '\t' || c == '\n' || c == '\r':
		default:
			return true
		}
	}
	return false
}

// escapeDSNPath meng-encode karakter yang bermakna khusus di DSN berbasis URI.
func escapeDSNPath(path string) string {
	return strings.NewReplacer("?", "%3F", "#", "%23", " ", "%20").Replace(path)
}
