package model

import "time"

// WAMessage merepresentasikan satu pesan WhatsApp masuk/keluar.
type WAMessage struct {
	ID         int64     `json:"id"`
	ChatJID    string    `json:"chat_jid"`
	SenderName string    `json:"sender_name"`
	Direction  string    `json:"direction"`
	Body       string    `json:"body"`
	WAMsgID    string    `json:"wa_msg_id"`
	CreatedAt  time.Time `json:"created_at"`
}

// WAChatThread merangkum percakapan terakhir per JID untuk daftar inbox.
type WAChatThread struct {
	ChatJID       string    `json:"chat_jid"`
	SenderName    string    `json:"sender_name"`
	AvatarURL     string    `json:"avatar_url"`
	LastBody      string    `json:"last_body"`
	LastDirection string    `json:"last_direction"`
	UnreadCount   int       `json:"unread_count"`
	UpdatedAt     time.Time `json:"updated_at"`
}
