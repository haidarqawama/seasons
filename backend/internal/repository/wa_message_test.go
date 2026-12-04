package repository_test

import (
	"context"
	"testing"

	"seasonscoffee/backend/internal/db"
	"seasonscoffee/backend/internal/model"
	"seasonscoffee/backend/internal/repository"
	"seasonscoffee/backend/migrations"
)

func TestWAMessageRepository(t *testing.T) {
	ctx := context.Background()
	conn, err := db.Open(t.TempDir() + "/wa.db")
	if err != nil {
		t.Fatalf("db.Open: %v", err)
	}
	defer conn.Close()
	if err := db.Migrate(ctx, conn, migrations.FS); err != nil {
		t.Fatalf("db.Migrate: %v", err)
	}

	repo := repository.NewWAMessageRepository(conn)

	jidA := "628111111111@s.whatsapp.net"
	jidB := "628222222222@s.whatsapp.net"

	if _, err := repo.Save(ctx, model.WAMessage{
		ChatJID:    jidA,
		SenderName: "Budi",
		Direction:  "in",
		Body:       "Halo kak",
		WAMsgID:    "msg-1",
	}); err != nil {
		t.Fatalf("Save 1: %v", err)
	}
	if _, err := repo.Save(ctx, model.WAMessage{
		ChatJID:   jidB,
		SenderName: "Siti",
		Direction: "in",
		Body:      "Mau reservasi",
		WAMsgID:   "msg-2",
	}); err != nil {
		t.Fatalf("Save 2: %v", err)
	}
	if _, err := repo.Save(ctx, model.WAMessage{
		ChatJID:   jidA,
		Direction: "out",
		Body:      "Halo Budi, silakan",
		WAMsgID:   "msg-3",
	}); err != nil {
		t.Fatalf("Save 3: %v", err)
	}

	threads, err := repo.ListThreads(ctx, 50)
	if err != nil {
		t.Fatalf("ListThreads: %v", err)
	}
	if len(threads) != 2 {
		t.Fatalf("len(threads) = %d, want 2", len(threads))
	}
	if threads[0].ChatJID != jidA || threads[0].LastBody != "Halo Budi, silakan" || threads[0].LastDirection != "out" {
		t.Fatalf("threads[0] = %+v, want jidA latest out", threads[0])
	}
	if threads[0].SenderName != "Budi" {
		t.Fatalf("threads[0].SenderName = %q, want Budi", threads[0].SenderName)
	}
	if threads[1].ChatJID != jidB || threads[1].LastBody != "Mau reservasi" {
		t.Fatalf("threads[1] = %+v, want jidB", threads[1])
	}

	msgs, err := repo.ListMessages(ctx, jidA, 50)
	if err != nil {
		t.Fatalf("ListMessages: %v", err)
	}
	if len(msgs) != 2 {
		t.Fatalf("len(msgs) = %d, want 2", len(msgs))
	}
	if msgs[0].Body != "Halo kak" || msgs[1].Body != "Halo Budi, silakan" {
		t.Fatalf("urutan kronologis salah: %+v", msgs)
	}
}
