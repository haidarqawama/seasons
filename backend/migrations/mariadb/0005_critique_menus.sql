-- 0005_critique_menus.sql
-- Pivot kritik & saran: satu kritik bisa menyebut lebih dari satu menu.

CREATE TABLE critique_menus (
  critique_id BIGINT NOT NULL,
  menu_name VARCHAR(255) NOT NULL,
  PRIMARY KEY (critique_id, menu_name),
  CONSTRAINT fk_critique_menus_critique
    FOREIGN KEY (critique_id) REFERENCES critiques (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO critique_menus (critique_id, menu_name)
SELECT id, menu_name FROM critiques
WHERE menu_name IS NOT NULL AND menu_name <> '';

ALTER TABLE critiques DROP COLUMN menu_name;
