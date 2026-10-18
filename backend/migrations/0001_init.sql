-- 0001_init.sql
-- Skema awal Seasons Coffee Malang (SQLite).
-- Tipe DATETIME dipakai agar driver modernc.org/sqlite memetakan kolom ke time.Time.

CREATE TABLE IF NOT EXISTS site_settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS menu_categories (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT     NOT NULL,
    slug       TEXT     NOT NULL UNIQUE,
    sort_order INTEGER  NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS menu_items (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id    INTEGER  NOT NULL REFERENCES menu_categories (id) ON DELETE CASCADE,
    name           TEXT     NOT NULL,
    description    TEXT     NOT NULL DEFAULT '',
    price          INTEGER  NOT NULL DEFAULT 0,
    image_path     TEXT     NOT NULL DEFAULT '',
    is_recommended INTEGER  NOT NULL DEFAULT 0,
    is_available   INTEGER  NOT NULL DEFAULT 1,
    sort_order     INTEGER  NOT NULL DEFAULT 0,
    created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_menu_items_category ON menu_items (category_id, sort_order);

CREATE TABLE IF NOT EXISTS galleries (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    image_path TEXT     NOT NULL,
    label      TEXT     NOT NULL DEFAULT '',
    sort_order INTEGER  NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reviews (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    author       TEXT     NOT NULL,
    body         TEXT     NOT NULL,
    rating       INTEGER  NOT NULL DEFAULT 5,
    source       TEXT     NOT NULL DEFAULT '',
    is_published INTEGER  NOT NULL DEFAULT 1,
    sort_order   INTEGER  NOT NULL DEFAULT 0,
    created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admin_users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT     NOT NULL UNIQUE,
    password_hash TEXT     NOT NULL,
    created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
