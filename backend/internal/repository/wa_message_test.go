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

	// SaveIfNew tidak menduplikasi pesan dengan wa_msg_id sama dan simpan CreatedAt kustom.
	customTime := msgs[0].CreatedAt.Add(-24 * 60 * 60 * 1e9).UTC()
	inserted, err := repo.SaveIfNew(ctx, model.WAMessage{
		ChatJID:    jidB,
		SenderName: "Siti",
		Direction:  "in",
		Body:       "Pesan lama kemarin",
		WAMsgID:    "msg-old-1",
		CreatedAt:  customTime,
	})
	if err != nil || !inserted {
		t.Fatalf("SaveIfNew baru: inserted=%v err=%v", inserted, err)
	}
	dup, err := repo.SaveIfNew(ctx, model.WAMessage{
		ChatJID:   jidB,
		Direction: "in",
		Body:      "Pesan lama kemarin",
		WAMsgID:   "msg-old-1",
	})
	if err != nil || dup {
		t.Fatalf("SaveIfNew duplikat: dup=%v err=%v, want false/nil", dup, err)
	}
	msgsB, err := repo.ListMessages(ctx, jidB, 50)
	if err != nil || len(msgsB) != 2 {
		t.Fatalf("ListMessages jidB len=%d err=%v", len(msgsB), err)
	}
	if !msgsB[0].CreatedAt.Equal(customTime) || msgsB[0].Body != "Pesan lama kemarin" {
		t.Fatalf("msgsB[0] = %+v, want Pesan lama kemarin (%v)", msgsB[0], customTime)
	}

	// Pesan lama dari HistorySync tidak menggeser urutan thread terbaru.
	threadsAfterSync, err := repo.ListThreads(ctx, 50)
	if err != nil {
		t.Fatalf("ListThreads after sync: %v", err)
	}
	if threadsAfterSync[0].ChatJID != jidA || threadsAfterSync[1].LastBody != "Mau reservasi" {
		t.Fatalf("urutan thread tergeser oleh pesan lama: %+v", threadsAfterSync)
	}

	// UnreadCount menghitung pesan 'in' yang belum dibaca, dan MarkRead meresetnya.
	if threadsAfterSync[0].UnreadCount != 1 || threadsAfterSync[1].UnreadCount != 2 {
		t.Fatalf("unread awal salah: jidA=%d jidB=%d, want 1 & 2",
			threadsAfterSync[0].UnreadCount, threadsAfterSync[1].UnreadCount)
	}
	if err := repo.MarkRead(ctx, jidB); err != nil {
		t.Fatalf("MarkRead: %v", err)
	}
	if err := repo.UpsertContact(ctx, jidB, "Siti Asli", "https://pps.whatsapp.net/siti.jpg"); err != nil {
		t.Fatalf("UpsertContact: %v", err)
	}
	threadsAfterRead, err := repo.ListThreads(ctx, 50)
	if err != nil {
		t.Fatalf("ListThreads after read: %v", err)
	}
	if threadsAfterRead[1].UnreadCount != 0 {
		t.Fatalf("jidB UnreadCount setelah MarkRead = %d, want 0", threadsAfterRead[1].UnreadCount)
	}
	if threadsAfterRead[1].SenderName != "Siti Asli" || threadsAfterRead[1].AvatarURL != "https://pps.whatsapp.net/siti.jpg" {
		t.Fatalf("kontak jidB = %+v, want Siti Asli + avatar", threadsAfterRead[1])
	}
	if _, err := repo.Save(ctx, model.WAMessage{
		ChatJID:   jidB,
		Direction: "in",
		Body:      "Ada meja kosong?",
		WAMsgID:   "msg-4",
	}); err != nil {
		t.Fatalf("Save 4: %v", err)
	}
	threadsNew, err := repo.ListThreads(ctx, 50)
	if err != nil {
		t.Fatalf("ListThreads new msg: %v", err)
	}
	if threadsNew[0].ChatJID != jidB || threadsNew[0].UnreadCount != 1 {
		t.Fatalf("threadsNew[0] = %+v, want jidB unread 1", threadsNew[0])
	}
}
