package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	"seasonscoffee/backend/internal/model"
)

// WAMessageRepository mengelola riwayat pesan WhatsApp di tabel wa_messages.
type WAMessageRepository struct {
	db *sql.DB
}

// NewWAMessageRepository membuat repository riwayat pesan WhatsApp.
func NewWAMessageRepository(db *sql.DB) *WAMessageRepository {
	return &WAMessageRepository{db: db}
}

// Save menyimpan satu pesan WhatsApp masuk atau keluar.
func (r *WAMessageRepository) Save(ctx context.Context, msg model.WAMessage) (int64, error) {
	var (
		res sql.Result
		err error
	)
	if !msg.CreatedAt.IsZero() {
		res, err = r.db.ExecContext(ctx,
			`INSERT INTO wa_messages (chat_jid, sender_name, direction, body, wa_msg_id, created_at)
			 VALUES (?, ?, ?, ?, ?, ?)`,
			msg.ChatJID, msg.SenderName, msg.Direction, msg.Body, msg.WAMsgID, msg.CreatedAt.UTC(),
		)
	} else {
		res, err = r.db.ExecContext(ctx,
			`INSERT INTO wa_messages (chat_jid, sender_name, direction, body, wa_msg_id)
			 VALUES (?, ?, ?, ?, ?)`,
			msg.ChatJID, msg.SenderName, msg.Direction, msg.Body, msg.WAMsgID,
		)
	}
	if err != nil {
		return 0, fmt.Errorf("simpan wa_messages: %w", err)
	}
	id, err := res.LastInsertId()
	if err != nil {
		return 0, fmt.Errorf("ambil id wa_messages: %w", err)
	}
	return id, nil
}

// SaveIfNew menyimpan pesan hanya bila wa_msg_id belum ada di database.
// Berguna untuk sinkronisasi riwayat chat agar tidak terjadi duplikasi.
func (r *WAMessageRepository) SaveIfNew(ctx context.Context, msg model.WAMessage) (bool, error) {
	if msg.WAMsgID != "" {
		var exists int
		err := r.db.QueryRowContext(ctx,
			`SELECT 1 FROM wa_messages WHERE wa_msg_id = ? LIMIT 1`,
			msg.WAMsgID,
		).Scan(&exists)
		if err == nil {
			return false, nil
		}
		if !errors.Is(err, sql.ErrNoRows) {
			return false, fmt.Errorf("cek duplikat wa_messages: %w", err)
		}
	}
	if _, err := r.Save(ctx, msg); err != nil {
		return false, err
	}
	return true, nil
}

// ListThreads mengembalikan daftar percakapan urut terbaru dengan pesan terakhir per JID.
func (r *WAMessageRepository) ListThreads(ctx context.Context, limit int) ([]model.WAChatThread, error) {
	if limit <= 0 {
		limit = 50
	}
	rows, err := r.db.QueryContext(ctx, `
		SELECT
			m.chat_jid,
			COALESCE(
				NULLIF(m.sender_name, ''),
				(SELECT s.sender_name FROM wa_messages s
				 WHERE s.chat_jid = m.chat_jid AND s.sender_name <> ''
				 ORDER BY s.id DESC LIMIT 1),
				''
			) AS sender_name,
			m.body,
			m.direction,
			m.created_at
		FROM wa_messages m
		INNER JOIN (
			SELECT chat_jid, MAX(id) AS max_id
			FROM wa_messages
			GROUP BY chat_jid
		) latest ON m.id = latest.max_id
		ORDER BY m.id DESC
		LIMIT ?`, limit)
	if err != nil {
		return nil, fmt.Errorf("list thread wa_messages: %w", err)
	}
	defer rows.Close()

	threads := make([]model.WAChatThread, 0)
	for rows.Next() {
		var t model.WAChatThread
		if err := rows.Scan(&t.ChatJID, &t.SenderName, &t.LastBody, &t.LastDirection, &t.UpdatedAt); err != nil {
			return nil, fmt.Errorf("scan thread wa_messages: %w", err)
		}
		threads = append(threads, t)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterasi thread wa_messages: %w", err)
	}
	return threads, nil
}

// ListMessages mengembalikan pesan untuk satu JID secara kronologis (lama ke baru).
func (r *WAMessageRepository) ListMessages(ctx context.Context, chatJID string, limit int) ([]model.WAMessage, error) {
	if limit <= 0 {
		limit = 100
	}
	rows, err := r.db.QueryContext(ctx, `
		SELECT id, chat_jid, sender_name, direction, body, wa_msg_id, created_at
		FROM wa_messages
		WHERE chat_jid = ?
		ORDER BY id DESC
		LIMIT ?`, chatJID, limit)
	if err != nil {
		return nil, fmt.Errorf("list pesan wa_messages: %w", err)
	}
	defer rows.Close()

	msgs := make([]model.WAMessage, 0)
	for rows.Next() {
		var m model.WAMessage
		if err := rows.Scan(&m.ID, &m.ChatJID, &m.SenderName, &m.Direction, &m.Body, &m.WAMsgID, &m.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan pesan wa_messages: %w", err)
		}
		msgs = append(msgs, m)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterasi pesan wa_messages: %w", err)
	}
	// Balik urutan agar lama -> baru.
	for i, j := 0, len(msgs)-1; i < j; i, j = i+1, j-1 {
		msgs[i], msgs[j] = msgs[j], msgs[i]
	}
	return msgs, nil
}
