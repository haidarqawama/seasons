// Package db menangani koneksi database dan menjalankan migrasi.
package db

import (
	"context"
	"database/sql"
	"fmt"
	"time"

	_ "github.com/go-sql-driver/mysql" // driver MariaDB/MySQL
)

// DSN membangun string DSN MariaDB dengan parseTime=true dan loc=UTC
// agar kolom DATETIME dibaca sebagai time.Time dalam UTC.
func DSN(host, port, user, password, name string) string {
	return fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?parseTime=true&loc=UTC",
		user, password, host, port, name)
}

// OpenMariaDB membuka koneksi ke MariaDB, mengatur connection pool,
// dan memastikan server siap lewat ping sebelum mengembalikan *sql.DB.
func OpenMariaDB(host, port, user, password, name string) (*sql.DB, error) {
	conn, err := sql.Open("mysql", DSN(host, port, user, password, name))
	if err != nil {
		return nil, fmt.Errorf("buka mysql: %w", err)
	}
	conn.SetMaxOpenConns(10)
	conn.SetMaxIdleConns(10)
	conn.SetConnMaxLifetime(time.Hour)

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := conn.PingContext(ctx); err != nil {
		conn.Close()
		return nil, fmt.Errorf("ping mysql: %w", err)
	}
	return conn, nil
}
