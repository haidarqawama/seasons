-- 0004_critiques.sql
-- Kritik & saran tamu: menu yang dikeluhkan + statistik per menu (admin).

CREATE TABLE critiques (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  visited_date VARCHAR(10) NOT NULL,
  visited_time VARCHAR(5) NOT NULL,
  menu_name VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT (UTC_TIMESTAMP())
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
