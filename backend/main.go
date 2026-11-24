// Command server menjalankan API backend Seasons Coffee Malang.
package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"seasonscoffee/backend/internal/config"
	"seasonscoffee/backend/internal/db"
	"seasonscoffee/backend/internal/handler"
	"seasonscoffee/backend/internal/repository"
	"seasonscoffee/backend/internal/router"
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

	h := handler.New(handler.Deps{
		Config:       cfg,
		Logger:       logger,
		Site:         repository.NewSiteRepository(conn),
		Menu:         repository.NewMenuRepository(conn),
		Gallery:      repository.NewGalleryRepository(conn),
		Reviews:      repository.NewReviewRepository(conn),
		Admins:       repository.NewAdminRepository(conn),
		Reservations: repository.NewReservationRepository(conn),
	})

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
