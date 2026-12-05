package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/go-sql-driver/mysql"

	"seasonscoffee/backend/internal/model"
)

const (
	upsertReadMariaDB = `INSERT INTO wa_chat_reads (chat_jid, last_read_msg_id, updated_at)
		VALUES (?, ?, ?)
		ON DUPLICATE KEY UPDATE last_read_msg_id = GREATEST(last_read_msg_id, VALUES(last_read_msg_id)), updated_at = VALUES(updated_at)`
	upsertReadSQLite = `INSERT INTO wa_chat_reads (chat_jid, last_read_msg_id, updated_at)
		VALUES (?, ?, ?)
		ON CONFLICT(chat_jid) DO UPDATE SET last_read_msg_id = MAX(last_read_msg_id, excluded.last_read_msg_id), updated_at = excluded.updated_at`

	upsertContactMariaDB = `INSERT INTO wa_contacts (chat_jid, display_name, avatar_url, updated_at)
		VALUES (?, ?, ?, ?)
		ON DUPLICATE KEY UPDATE
			display_name = COALESCE(NULLIF(VALUES(display_name), ''), display_name),
			avatar_url = COALESCE(NULLIF(VALUES(avatar_url), ''), avatar_url),
			updated_at = VALUES(updated_at)`
	upsertContactSQLite = `INSERT INTO wa_contacts (chat_jid, display_name, avatar_url, updated_at)
		VALUES (?, ?, ?, ?)
		ON CONFLICT(chat_jid) DO UPDATE SET
			display_name = COALESCE(NULLIF(excluded.display_name, ''), display_name),
			avatar_url = COALESCE(NULLIF(excluded.avatar_url, ''), avatar_url),
			updated_at = excluded.updated_at`
)

// WAMessageRepository mengelola riwayat pesan WhatsApp di tabel wa_messages.
type WAMessageRepository struct {
	db             *sql.DB
	upsertReadQ    string
	upsertContactQ string
}

// NewWAMessageRepository membuat repository riwayat pesan WhatsApp.
func NewWAMessageRepository(db *sql.DB) *WAMessageRepository {
	readQ := upsertReadSQLite
	contactQ := upsertContactSQLite
	if _, ok := db.Driver().(*mysql.MySQLDriver); ok {
		readQ = upsertReadMariaDB
		contactQ = upsertContactMariaDB
	}
	return &WAMessageRepository{
		db:             db,
		upsertReadQ:    readQ,
		upsertContactQ: contactQ,
	}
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

// LastReadID mengembalikan ID pesan terakhir yang sudah dibaca pada chatJID (0 jika belum pernah).
func (r *WAMessageRepository) LastReadID(ctx context.Context, chatJID string) (int64, error) {
	var lastID int64
	err := r.db.QueryRowContext(ctx,
		`SELECT COALESCE(last_read_msg_id, 0) FROM wa_chat_reads WHERE chat_jid = ?`,
		chatJID,
	).Scan(&lastID)
	if errors.Is(err, sql.ErrNoRows) {
		return 0, nil
	}
	if err != nil {
		return 0, fmt.Errorf("ambil wa_chat_reads: %w", err)
	}
	return lastID, nil
}

// MarkRead menandai seluruh pesan pada chatJID hingga ID terbaru telah dibaca.
func (r *WAMessageRepository) MarkRead(ctx context.Context, chatJID string) error {
	var maxID int64
	if err := r.db.QueryRowContext(ctx,
		`SELECT COALESCE(MAX(id), 0) FROM wa_messages WHERE chat_jid = ?`,
		chatJID,
	).Scan(&maxID); err != nil {
		return fmt.Errorf("ambil max id wa_messages: %w", err)
	}
	if _, err := r.db.ExecContext(ctx, r.upsertReadQ, chatJID, maxID, time.Now().UTC()); err != nil {
		return fmt.Errorf("simpan wa_chat_reads: %w", err)
	}
	return nil
}

// UpsertContact menyimpan atau memperbarui nama tampilan dan avatar URL kontak WhatsApp.
func (r *WAMessageRepository) UpsertContact(ctx context.Context, chatJID, displayName, avatarURL string) error {
	displayName = strings.TrimSpace(displayName)
	avatarURL = strings.TrimSpace(avatarURL)
	if displayName == "" && avatarURL == "" {
		return nil
	}
	if _, err := r.db.ExecContext(ctx, r.upsertContactQ, chatJID, displayName, avatarURL, time.Now().UTC()); err != nil {
		return fmt.Errorf("simpan wa_contacts: %w", err)
	}
	return nil
}

// ListThreads mengembalikan daftar percakapan urut waktu terbaru dengan pesan terakhir per JID.
func (r *WAMessageRepository) ListThreads(ctx context.Context, limit int) ([]model.WAChatThread, error) {
	if limit <= 0 {
		limit = 50
	}
	rows, err := r.db.QueryContext(ctx, `
		SELECT
			m.chat_jid,
			COALESCE(
				NULLIF(c.display_name, ''),
				NULLIF(m.sender_name, ''),
				(SELECT s.sender_name FROM wa_messages s
				 WHERE s.chat_jid = m.chat_jid AND s.sender_name <> ''
				 ORDER BY s.created_at DESC, s.id DESC LIMIT 1),
				''
			) AS sender_name,
			COALESCE(c.avatar_url, '') AS avatar_url,
			m.body,
			m.direction,
			(SELECT COUNT(*) FROM wa_messages u
			 WHERE u.chat_jid = m.chat_jid
			   AND u.direction = 'in'
			   AND u.id > COALESCE(r.last_read_msg_id, 0)) AS unread_count,
			m.created_at
		FROM wa_messages m
		LEFT JOIN wa_contacts c ON c.chat_jid = m.chat_jid
		LEFT JOIN wa_chat_reads r ON r.chat_jid = m.chat_jid
		WHERE NOT EXISTS (
			SELECT 1 FROM wa_messages m2
			WHERE m2.chat_jid = m.chat_jid
			  AND (m2.created_at > m.created_at OR (m2.created_at = m.created_at AND m2.id > m.id))
		)
		ORDER BY m.created_at DESC, m.id DESC
		LIMIT ?`, limit)
	if err != nil {
		return nil, fmt.Errorf("list thread wa_messages: %w", err)
	}
	defer rows.Close()

	threads := make([]model.WAChatThread, 0)
	for rows.Next() {
		var t model.WAChatThread
		if err := rows.Scan(&t.ChatJID, &t.SenderName, &t.AvatarURL, &t.LastBody, &t.LastDirection, &t.UnreadCount, &t.UpdatedAt); err != nil {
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
		ORDER BY created_at DESC, id DESC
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
