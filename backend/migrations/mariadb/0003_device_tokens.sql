-- 0003_device_tokens.sql
-- Token device (FCM registration token) untuk notifikasi push reservasi.
-- token UNIQUE agar upsert idempoten; updated_at di-refresh tiap upsert.

CREATE TABLE IF NOT EXISTS device_tokens (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    token VARCHAR(255) NOT NULL,
    platform VARCHAR(32) NOT NULL DEFAULT 'android',
    created_at DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
    updated_at DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
    UNIQUE KEY uq_device_tokens_token (token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
