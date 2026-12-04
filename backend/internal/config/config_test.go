package config_test

import (
	"testing"

	"seasonscoffee/backend/internal/config"
)

func TestLoadReadsDBEnv(t *testing.T) {
	t.Setenv("DB_HOST", "127.0.0.1")
	t.Setenv("DB_PORT", "3306")
	t.Setenv("DB_USER", "seasons")
	t.Setenv("DB_PASSWORD", "secret")
	t.Setenv("DB_NAME", "seasons")

	cfg, err := config.Load()
	if err != nil {
		t.Fatalf("Load: %v", err)
	}

	if cfg.DBHost != "127.0.0.1" {
		t.Errorf("DBHost = %q, ingin 127.0.0.1", cfg.DBHost)
	}
	if cfg.DBPort != "3306" {
		t.Errorf("DBPort = %q, ingin 3306", cfg.DBPort)
	}
	if cfg.DBUser != "seasons" {
		t.Errorf("DBUser = %q, ingin seasons", cfg.DBUser)
	}
	if cfg.DBPassword != "secret" {
		t.Errorf("DBPassword = %q, ingin secret", cfg.DBPassword)
	}
	if cfg.DBName != "seasons" {
		t.Errorf("DBName = %q, ingin seasons", cfg.DBName)
	}
}

func TestLoadWAConfigDefaults(t *testing.T) {
	t.Setenv("WA_STORE_PATH", "")
	t.Setenv("WA_CAFE_PHONE", "")
	cfg, err := config.Load()
	if err != nil {
		t.Fatalf("Load: %v", err)
	}
	if cfg.WAStorePath != "" {
		t.Fatalf("WAStorePath = %q, want empty", cfg.WAStorePath)
	}
	if cfg.WACafePhone != "6282330741950" {
		t.Fatalf("WACafePhone = %q, want 6282330741950", cfg.WACafePhone)
	}
}
