// Package config memuat konfigurasi aplikasi dari environment variable.
package config

import (
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"
)

// DefaultJWTSecret menandai secret bawaan untuk pengembangan.
const DefaultJWTSecret = "dev-secret-change-me"

// Config menampung seluruh konfigurasi runtime server.
type Config struct {
	Port          string
	DBHost        string
	DBPort        string
	DBUser        string
	DBPassword    string
	DBName        string
	JWTSecret     string
	JWTTTL        time.Duration
	CORSOrigins   []string
	SeedOnStart   bool
	AdminUsername string
	AdminPassword string
	// FCMServiceAccountPath menunjuk file service account Firebase.
	// Kosong = notifikasi push dinonaktifkan.
	FCMServiceAccountPath string
	// WAStorePath menunjuk file SQLite untuk sesi whatsmeow.
	// Kosong = client WhatsApp dinonaktifkan.
	WAStorePath string
	// WACafePhone adalah nomor WhatsApp cafe format 62xxx (untuk tombol wa.me).
	WACafePhone string
}

// Load membaca konfigurasi dari environment (opsional dari file .env),
// lalu mengisi nilai default untuk variabel yang belum diset.
func Load() (*Config, error) {
	loadDotEnv(".env")

	ttl, err := time.ParseDuration(getenv("JWT_TTL", "24h"))
	if err != nil {
		return nil, fmt.Errorf("JWT_TTL tidak valid: %w", err)
	}

	seed, err := strconv.ParseBool(getenv("SEED_ON_START", "true"))
	if err != nil {
		return nil, fmt.Errorf("SEED_ON_START tidak valid: %w", err)
	}

	return &Config{
		Port:          getenv("PORT", "8080"),
		DBHost:        getenv("DB_HOST", "127.0.0.1"),
		DBPort:        getenv("DB_PORT", "3306"),
		DBUser:        getenv("DB_USER", "seasons"),
		DBPassword:    getenv("DB_PASSWORD", ""),
		DBName:        getenv("DB_NAME", "seasons"),
		JWTSecret:     getenv("JWT_SECRET", DefaultJWTSecret),
		JWTTTL:        ttl,
		CORSOrigins:   splitList(getenv("CORS_ORIGINS", "http://localhost:3000")),
		SeedOnStart:   seed,
		AdminUsername: getenv("ADMIN_USERNAME", "admin"),
		AdminPassword: getenv("ADMIN_PASSWORD", "admin123"),

		FCMServiceAccountPath: getenv("FCM_SERVICE_ACCOUNT_PATH", ""),
		WAStorePath:           getenv("WA_STORE_PATH", ""),
		WACafePhone:           getenv("WA_CAFE_PHONE", "6282330741950"),
	}, nil
}

// UsesDefaultJWTSecret dipakai saat startup untuk memperingatkan operator.
func (c *Config) UsesDefaultJWTSecret() bool {
	return c.JWTSecret == DefaultJWTSecret
}

// Addr mengembalikan alamat listen dalam format host:port.
func (c *Config) Addr() string {
	return ":" + c.Port
}

func getenv(key, fallback string) string {
	if v, ok := os.LookupEnv(key); ok && strings.TrimSpace(v) != "" {
		return v
	}
	return fallback
}

func splitList(raw string) []string {
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		if p = strings.TrimSpace(p); p != "" {
			out = append(out, p)
		}
	}
	return out
}
