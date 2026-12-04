-- 0004_wa_messages.sql
-- Riwayat pesan WhatsApp masuk/keluar untuk inbox kasir (SQLite).

CREATE TABLE IF NOT EXISTS wa_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_jid TEXT NOT NULL,
  sender_name TEXT NOT NULL DEFAULT '',
  direction TEXT NOT NULL,
  body TEXT NOT NULL,
  wa_msg_id TEXT NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_wa_messages_chat ON wa_messages (chat_jid, created_at);
CREATE INDEX IF NOT EXISTS idx_wa_messages_created ON wa_messages (created_at);
