-- 0002_reservations.sql
-- Tabel reservasi (RSVP) Seasons Coffee (MariaDB).
-- reserved_date YYYY-MM-DD, reserved_time HH:MM dipertahankan sebagai string
-- agar model/API tetap konsisten. created_at default UTC.

CREATE TABLE IF NOT EXISTS reservations (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(32) NOT NULL,
    party_size INT NOT NULL,
    reserved_date VARCHAR(10) NOT NULL,
    reserved_time VARCHAR(5) NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    status VARCHAR(32) NOT NULL DEFAULT 'new',
    area VARCHAR(64) NOT NULL DEFAULT '',
    created_at DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP()),
    PRIMARY KEY (id),
    KEY idx_reservations_date_time (reserved_date, reserved_time, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
