-- 0006_wa_messages.sql
-- Riwayat pesan WhatsApp masuk/keluar untuk inbox kasir.

CREATE TABLE wa_messages (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  chat_jid VARCHAR(100) NOT NULL,
  sender_name VARCHAR(255) NOT NULL DEFAULT '',
  direction VARCHAR(8) NOT NULL,
  body TEXT NOT NULL,
  wa_msg_id VARCHAR(128) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP())
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_wa_messages_chat ON wa_messages (chat_jid, created_at);
CREATE INDEX idx_wa_messages_created ON wa_messages (created_at);
