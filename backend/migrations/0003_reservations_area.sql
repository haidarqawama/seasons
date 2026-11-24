-- 0003_reservations_area.sql
-- Kolom area: pilihan tempat duduk reservasi (Indoor, Outdoor, dll).

ALTER TABLE reservations ADD COLUMN area TEXT NOT NULL DEFAULT '';
