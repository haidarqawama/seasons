// Command server menjalankan API backend Seasons Coffee Malang.
package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"strings"
	"syscall"
	"time"

	"seasonscoffee/backend/internal/config"
	"seasonscoffee/backend/internal/db"
	"seasonscoffee/backend/internal/handler"
	"seasonscoffee/backend/internal/importer"
	"seasonscoffee/backend/internal/repository"
	"seasonscoffee/backend/internal/router"
	"seasonscoffee/backend/internal/wa"
	"seasonscoffee/backend/migrations/mariadb"
	"seasonscoffee/backend/seed"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))
	slog.SetDefault(logger)

	if err := run(logger); err != nil {
		logger.Error("server berhenti karena error", slog.Any("error", err))
		os.Exit(1)
	}
}

func run(logger *slog.Logger) error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	// Mode `server manifest` tidak butuh MariaDB: hanya baca snapshot SQLite.
	// Dipangkas sebelum warning JWT_SECRET supaya mode ini tidak memunculkan
	// peringatan yang tidak relevan (tidak ada traffic HTTP yang dibuat).
	if len(os.Args) > 1 && os.Args[1] == "manifest" {
		return runManifest(logger, os.Args[2:])
	}

	if cfg.UsesDefaultJWTSecret() {
		logger.Warn("JWT_SECRET masih memakai nilai default, ganti sebelum deploy")
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	conn, err := db.OpenMariaDB(cfg.DBHost, cfg.DBPort, cfg.DBUser, cfg.DBPassword, cfg.DBName)
	if err != nil {
		return err
	}
	defer conn.Close()

	// Mode operasi `server migrate`: terapkan skema MariaDB lalu keluar (exit 0).
	// Runtime API tidak menjalankan DDL; migrasi adalah langkah eksplisit
	// sebelum API menerima traffic (akun runtime hanya DML).
	if len(os.Args) > 1 && os.Args[1] == "migrate" {
		if err := db.MigrateMariaDB(ctx, conn, mariadb.FS); err != nil {
			return err
		}
		logger.Info("migrasi MariaDB selesai", slog.String("db", cfg.DBName))
		return nil
	}

	// Mode operasi `server import-sqlite`: pindahkan konten snapshot SQLite
	// ke MariaDB sekali jalan. Verifikasi manifest dan sumber berjalan sebelum
	// transaksi target; kegagalan apa pun keluar dengan exit code non-zero.
	if len(os.Args) > 1 && os.Args[1] == "import-sqlite" {
		return runImportSQLite(ctx, logger, conn, os.Args[2:])
	}

	if cfg.SeedOnStart {
		result, err := seed.Run(ctx, conn, cfg.AdminUsername, cfg.AdminPassword)
		if err != nil {
			return err
		}
		logger.Info("seed selesai",
			slog.Int("site_settings", result.SiteSettings),
			slog.Int("categories", result.Categories),
			slog.Int("items", result.Items),
			slog.Int("gallery", result.Gallery),
			slog.Int("reviews", result.Reviews),
			slog.Int("admins", result.Admins),
		)
	}

	waRepo := repository.NewWAMessageRepository(conn)
	var waSvc *wa.Service
	if strings.TrimSpace(cfg.WAStorePath) != "" {
		svc, err := wa.NewService(ctx, cfg.WAStorePath, waRepo, logger)
		if err != nil {
			logger.Error("gagal menginisialisasi WhatsApp service", slog.Any("error", err))
		} else {
			waSvc = svc
			defer waSvc.Close()
		}
	}

	var waSender wa.Sender
	if waSvc != nil {
		waSender = waSvc
	}

	h := handler.New(handler.Deps{
		Config:       cfg,
		Logger:       logger,
		Site:         repository.NewSiteRepository(conn),
		Menu:         repository.NewMenuRepository(conn),
		Gallery:      repository.NewGalleryRepository(conn),
		Reviews:      repository.NewReviewRepository(conn),
		Admins:       repository.NewAdminRepository(conn),
		Reservations: repository.NewReservationRepository(conn),
		Devices:      repository.NewDeviceRepository(conn),
		Critiques:    repository.NewCritiqueRepository(conn),
		WAMessages:   waRepo,
		WA:           waSender,
	})
	if waSvc != nil {
		waSvc.SetOnMessage(h.NotifyWAMessage)
	}

	srv := &http.Server{
		Addr:              cfg.Addr(),
		Handler:           router.New(router.Options{Config: cfg, Logger: logger, Handler: h}),
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	serverErr := make(chan error, 1)
	go func() {
		logger.Info("server siap", slog.String("addr", srv.Addr), slog.Any("cors_origins", cfg.CORSOrigins))
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			serverErr <- err
		}
	}()

	select {
	case err := <-serverErr:
		return err
	case <-ctx.Done():
		logger.Info("sinyal berhenti diterima, menutup server")
	}

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		return err
	}
	logger.Info("server berhenti dengan rapi")
	return nil
}

// runImportSQLite menjalankan alur `server import-sqlite --source <path>
// --manifest <path>`: LoadManifest → VerifySource → Import. Sumber dibuka
// read-only; laporan hasil dicatat sebelum keluar.
func runImportSQLite(ctx context.Context, logger *slog.Logger, conn *sql.DB, args []string) error {
	fs := flag.NewFlagSet("import-sqlite", flag.ContinueOnError)
	source := fs.String("source", "", "path snapshot SQLite sumber")
	manifestPath := fs.String("manifest", "", "path manifest JSON")
	if err := fs.Parse(args); err != nil {
		return fmt.Errorf("parameter import-sqlite: %w", err)
	}
	if *source == "" || *manifestPath == "" {
		return errors.New("import-sqlite wajib menyertakan --source dan --manifest")
	}

	m, err := importer.LoadManifest(*manifestPath)
	if err != nil {
		return err
	}
	if err := importer.VerifySource(*source, m); err != nil {
		return err
	}

	src, err := importer.OpenReadOnly(*source)
	if err != nil {
		return err
	}
	defer src.Close()

	report, err := importer.Import(ctx, src, conn, m)
	if err != nil {
		return err
	}

	sourceRows := 0
	for _, n := range m.RowCounts {
		sourceRows += n
	}
	logger.Info("import SQLite ke MariaDB selesai",
		slog.String("source_id", m.SourceID),
		slog.String("source", *source),
		slog.Int("source_rows", sourceRows),
		slog.Any("copied", report.Copied),
		slog.Any("excluded_rsvp", report.Excluded),
	)
	return nil
}

// runManifest menjalankan alur `server manifest --source <path> --source-id
// <id> --out <path> [--exclude id:reason ...]`: baca snapshot, hitung checksum
// dan jumlah baris, validasi eksklusi ada di sumber, tulis JSON ke --out.
// Sumber hanya dibuka read-only; kegagalan keluar non-zero.
func runManifest(logger *slog.Logger, args []string) error {
	fs := flag.NewFlagSet("manifest", flag.ContinueOnError)
	source := fs.String("source", "", "path snapshot SQLite sumber")
	sourceID := fs.String("source-id", "", "identitas sumber")
	out := fs.String("out", "", "path output manifest JSON")
	var rawExcludes excludeFlags
	fs.Var(&rawExcludes, "exclude", "pengecualian RSVP `id:reason` (bisa diulang)")
	if err := fs.Parse(args); err != nil {
		return fmt.Errorf("parameter manifest: %w", err)
	}
	if *source == "" || *sourceID == "" || *out == "" {
		return errors.New("manifest wajib menyertakan --source, --source-id, dan --out")
	}
	exclusions, err := rawExcludes.parse()
	if err != nil {
		return err
	}
	m, err := importer.NewManifest(*source, *sourceID, exclusions)
	if err != nil {
		return err
	}
	if err := verifyExclusionsExist(*source, m.ExcludedRSVP); err != nil {
		return err
	}
	data, err := json.MarshalIndent(m, "", "  ")
	if err != nil {
		return fmt.Errorf("encode manifest: %w", err)
	}
	if err := os.WriteFile(*out, append(data, '\n'), 0o600); err != nil {
		return fmt.Errorf("tulis manifest %s: %w", *out, err)
	}
	sourceRows := 0
	for _, n := range m.RowCounts {
		sourceRows += n
	}
	logger.Info("manifest dibuat",
		slog.String("source_id", m.SourceID),
		slog.String("out", *out),
		slog.Int("source_rows", sourceRows),
		slog.Any("excluded_rsvp", m.ExcludedRSVP),
	)
	return nil
}

// excludeFlags menampung flag --exclude berulang berformat `id:reason`.
type excludeFlags []string

func (e *excludeFlags) String() string     { return strings.Join(*e, ", ") }
func (e *excludeFlags) Set(v string) error { *e = append(*e, v); return nil }

// parse memecah tiap entri jadi ExcludedReservation. ID harus bilangan bulat
// positif dan reason wajib tidak kosong; duplikat ditolak oleh Manifest.Validate.
func (e excludeFlags) parse() ([]importer.ExcludedReservation, error) {
	out := make([]importer.ExcludedReservation, 0, len(e))
	for _, raw := range e {
		idStr, reason, ok := strings.Cut(raw, ":")
		id, err := strconv.ParseInt(strings.TrimSpace(idStr), 10, 64)
		if !ok || err != nil || id <= 0 || strings.TrimSpace(reason) == "" {
			return nil, fmt.Errorf("--exclude %q tidak valid: pakai id:reason dengan id > 0", raw)
		}
		out = append(out, importer.ExcludedReservation{ID: id, Reason: strings.TrimSpace(reason)})
	}
	return out, nil
}

// verifyExclusionsExist memastikan tiap ID eksklusi benar-benar ada di tabel
// reservasi sumber; ID asing ditolak sebelum manifest ditulis.
func verifyExclusionsExist(srcPath string, exclusions []importer.ExcludedReservation) error {
	if len(exclusions) == 0 {
		return nil
	}
	src, err := importer.OpenReadOnly(srcPath)
	if err != nil {
		return err
	}
	defer src.Close()
	for _, e := range exclusions {
		var n int
		if err := src.QueryRow(`SELECT COUNT(*) FROM reservations WHERE id = ?`, e.ID).Scan(&n); err != nil {
			return fmt.Errorf("cek reservasi id %d di sumber: %w", e.ID, err)
		}
		if n == 0 {
			return fmt.Errorf("eksklusi id %d tidak ada di sumber %s", e.ID, srcPath)
		}
	}
	return nil
}
