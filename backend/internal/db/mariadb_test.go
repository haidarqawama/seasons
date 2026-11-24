package db_test

import (
	"testing"

	"seasonscoffee/backend/internal/db"
)

func TestDSN(t *testing.T) {
	got := db.DSN("127.0.0.1", "3306", "seasons", "secret", "seasons")
	want := "seasons:secret@tcp(127.0.0.1:3306)/seasons?parseTime=true&loc=UTC"
	if got != want {
		t.Errorf("DSN = %q, ingin %q", got, want)
	}
}
