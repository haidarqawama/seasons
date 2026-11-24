-- 0002_reservations.sql
-- Tabel reservasi (RSVP) Seasons Coffee.

CREATE TABLE IF NOT EXISTS reservations (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  phone         TEXT NOT NULL,
  party_size    INTEGER NOT NULL,
  reserved_date TEXT NOT NULL,
  reserved_time TEXT NOT NULL,
  note          TEXT NOT NULL DEFAULT '',
  status        TEXT NOT NULL DEFAULT 'new',
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
