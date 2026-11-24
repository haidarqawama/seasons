package repository_test

import (
	"context"
	"testing"

	"seasonscoffee/backend/internal/repository"
)

// TestDeviceUpsertListDeleteOnMariaDB memastikan upsert idempoten (token sama
// tidak menghasilkan baris ganda), List mengembalikan semua token, dan Delete
// menghapus satu token tanpa error saat diulang.
func TestDeviceUpsertListDeleteOnMariaDB(t *testing.T) {
	conn := migratedTestMariaDB(t)
	ctx := context.Background()
	repo := repository.NewDeviceRepository(conn)

	if err := repo.Upsert(ctx, "token-a", "android"); err != nil {
		t.Fatalf("upsert pertama: %v", err)
	}
	// Ulangi token sama dengan platform berbeda: harus update, bukan duplikat.
	if err := repo.Upsert(ctx, "token-a", "ios"); err != nil {
		t.Fatalf("upsert kedua (update): %v", err)
	}
	if err := repo.Upsert(ctx, "token-b", "android"); err != nil {
		t.Fatalf("upsert token-b: %v", err)
	}

	var n int
	if err := conn.QueryRowContext(ctx,
		`SELECT COUNT(1) FROM device_tokens WHERE token = ?`, "token-a").Scan(&n); err != nil {
		t.Fatalf("hitung token-a: %v", err)
	}
	if n != 1 {
		t.Errorf("baris token-a = %d, ingin 1 (upsert idempoten)", n)
	}
	var platform string
	if err := conn.QueryRowContext(ctx,
		`SELECT platform FROM device_tokens WHERE token = ?`, "token-a").Scan(&platform); err != nil {
		t.Fatalf("baca platform: %v", err)
	}
	if platform != "ios" {
		t.Errorf("platform = %q, ingin ios (nilai terakhir menang)", platform)
	}

	tokens, err := repo.List(ctx)
	if err != nil {
		t.Fatalf("List: %v", err)
	}
	if len(tokens) != 2 || tokens[0] != "token-a" || tokens[1] != "token-b" {
		t.Errorf("List = %v, ingin [token-a token-b]", tokens)
	}

	if err := repo.Delete(ctx, "token-a"); err != nil {
		t.Fatalf("Delete: %v", err)
	}
	// Delete kedua (token sudah absen) tidak boleh error — idempoten.
	if err := repo.Delete(ctx, "token-a"); err != nil {
		t.Fatalf("Delete ulang: %v", err)
	}

	tokens, err = repo.List(ctx)
	if err != nil {
		t.Fatalf("List setelah delete: %v", err)
	}
	if len(tokens) != 1 || tokens[0] != "token-b" {
		t.Errorf("List setelah delete = %v, ingin [token-b]", tokens)
	}
}
