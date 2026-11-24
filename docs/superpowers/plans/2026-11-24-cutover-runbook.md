# Runbook Cutover Seasons Coffee: SQLite → MariaDB

Prosedur operasional sekali jalan. Semua perintah dieksekusi dari root repo kecuali ditandai lain. Tandai tiap langkah selesai sebelum lanjut.

**Prasyarat:** `docker` + `docker compose` (produksi), `sqlite3` CLI (snapshot), `go 1.26` (manifest lokal). File env `.env` dan `db-admin.env` sudah terisi (salin dari `.env.example` / `db-admin.env.example`); jangan pernah menaruh nilai rahasia di dokumen ini.

**Aturan mutlak:**

- Pengecualian RSVP ID 1–7 (`--exclude 1:RSVP uji lokal` … `7:RSVP uji lokal`) **hanya** untuk sumber lokal canonical `backend/data/seasons.db` yang sudah diverifikasi. Sumber lain (produksi) wajib verifikasi record dulu; daftar eksklusi mengikuti hasil verifikasi, bukan salin lokal.
- Sumber produksi **hanya** snapshot eksplisit dari volume aktif `/app/data/seasons.db` yang diverifikasi operator. Jangan pernah memakai file lokal repo sebagai fallback produksi.
- **Setelah MariaDB menerima write baru, rollback ke SQLite dilarang.** Satu-satunya jalur pemulihan = backup MariaDB (mysqldump / salinan volume), bukan kembali ke file SQLite. Sebelum write pertama, cutover masih bisa dibatalkan dengan mengaktifkan konfigurasi lama.
- SQLite asli tidak dihapus dan tidak ditulis setelah cutover; simpan sebagai backup immutable.

---

## 1. Bekukan penulisan SQLite

Hentikan semua proses yang menulis `seasons.db` (backend lokal / container API lama) supaya snapshot konsisten.

```bash
# Deploy lama (container menulis SQLite):
docker stop seasons-api          # atau container lama yang menulis volume SQLite

# Dev lokal:
# hentikan `go run .` / proses backend yang berjalan

# Verifikasi tidak ada writer (harus kosong):
fuser -v /path/seasons.db        # atau: lsof /path/seasons.db
ls -la /path/seasons.db*         # catat ada/tidaknya -wal / -shm
```

Jangan lanjut kalau masih ada writer.

## 2. Snapshot SQLite konsisten (WAL-aware)

Karena DB bisa memakai WAL, jangan menyalin hanya `seasons.db` saat backend masih menulis. Pakai `.backup` yang membaca konsisten lewat mekanisme SQLite sendiri:

```bash
# Produksi: path = host path dari volume aktif /app/data/seasons.db.
# Identifikasi dulu — jangan menebak:
docker inspect <container-api-aktif> --format '{{range .Mounts}}{{.Source}} -> {{.Destination}}{{"\n"}}{{end}}'
# Pastikan baris yang menunjuk /app/data/seasons.db; catat Source-nya sebagai SNAPSHOT_SRC.

SNAPSHOT_SRC=/host/path/ke/data/seasons.db     # hasil verifikasi operator di atas
DEST="/backup/seasons-snapshot-$(date +%Y%m%d-%H%M%S).db"
mkdir -p /backup

# Cara utama: .backup (konsisten, aman saat WAL):
sqlite3 "$SNAPSHOT_SRC" ".backup '$DEST'"

# Alternatif VACUUM INTO (hasil file terkompresi/defrag, juga konsisten):
sqlite3 "$SNAPSHOT_SRC" "VACUUM INTO '$DEST'"

# Integritas snapshot wajib lolos:
sqlite3 "$DEST" "PRAGMA integrity_check;"   # harus: ok
sha256sum "$DEST" | tee "$DEST.sha256"
```

Untuk sumber lokal canonical (dev, sudah diverifikasi):

```bash
cd backend
sqlite3 data/seasons.db ".backup '/tmp/seasons-snapshot.db'"
sqlite3 /tmp/seasons-snapshot.db "PRAGMA integrity_check;"
```

Jangan pakai `backend/cmd/server/data/seasons.db` (duplikat lama tanpa reservasi).

## 3. Buat manifest

```bash
cd backend

# Sumber lokal canonical (dev/audit) — eksklusi RSVP uji 1–7:
go run . manifest \
  --source /tmp/seasons-snapshot.db \
  --source-id local-canonical \
  --out /tmp/manifest-local.json \
  --exclude "1:RSVP uji lokal" \
  --exclude "2:RSVP uji lokal" \
  --exclude "3:RSVP uji lokal" \
  --exclude "4:RSVP uji lokal" \
  --exclude "5:RSVP uji lokal" \
  --exclude "6:RSVP uji lokal" \
  --exclude "7:RSVP uji lokal"

# Sumber produksi — TANPA eksklusi otomatis; daftar eksklusi hanya dari hasil
# verifikasi record per sumber (mis. setelah audit RSVP mana yang uji):
go run . manifest \
  --source "$DEST" \
  --source-id "prod-volume-$(date +%Y%m%d)" \
  --out /tmp/manifest-prod.json
```

Keluaran: exit 0 + log jumlah baris; exit non-zero bila ID eksklusi tidak ada di sumber, alasan kosong, atau path tidak terbaca. Periksa JSON: `source_id`, `snapshot_sha256` cocok dengan `sha256sum $DEST`, `row_counts`, `excluded_rsvp`.

## 4. Migrasi skema MariaDB (akun DDL)

```bash
docker compose up -d seasons-db
docker compose ps                       # seasons-db healthy
docker compose run --rm seasons-db-init  # sekali: akun migrate + runtime DML
docker compose run --rm seasons-migrate  # migrasi DDL; aman diulang bila gagal
docker compose run --rm seasons-migrate  # rerun membuktikan idempoten
```

`seasons-migrate` exit non-zero bila gagal → perbaiki penyebab lalu ulang; migrasi forward-only dan rerunnable. Target wajib kosong sebelum import (selain `schema_migrations`).

## 5. Import snapshot ke MariaDB

```bash
docker compose run --rm --no-deps \
  -v /backup:/backup:ro \
  seasons-api import-sqlite \
    --source /backup/seasons-snapshot-<timestamp>.db \
    --manifest /backup/manifest-prod.json
```

(Variasi lokal: `go run . import-sqlite --source /tmp/seasons-snapshot.db --manifest /tmp/manifest-local.json` dengan `DB_HOST=127.0.0.1 DB_PORT=3306`. `3306` = MariaDB LAMPP lokal; Compose memetakan admin MariaDB ke `127.0.0.1:3307` — jangan tertukar.)

Importer berhenti tanpa menulis bila: path/checksum/jumlah baris tidak cocok dengan manifest, atau target sudah berisi data. Exit non-zero = jangan lanjut; perbaiki dulu. Catat log: baris sumber, baris tersalin, RSVP dikecualikan.

## 6. Verifikasi data

```bash
set -a; . ./db-admin.env; set +a   # ekspor MARIADB_ROOT_PASSWORD utk MYSQL_PWD
# 6a. Jumlah baris per tabel vs manifest (bandingkan dengan row_counts JSON;
#     reservations = row_counts.reservations - jumlah excluded_rsvp):
docker compose exec -e MYSQL_PWD="$MARIADB_ROOT_PASSWORD" seasons-db mariadb -uroot seasons -e "
SELECT 'site_settings' t, COUNT(*) n FROM site_settings
UNION ALL SELECT 'menu_categories', COUNT(*) FROM menu_categories
UNION ALL SELECT 'menu_items', COUNT(*) FROM menu_items
UNION ALL SELECT 'galleries', COUNT(*) FROM galleries
UNION ALL SELECT 'reviews', COUNT(*) FROM reviews
UNION ALL SELECT 'admin_users', COUNT(*) FROM admin_users
UNION ALL SELECT 'reservations', COUNT(*) FROM reservations;"

# 6b. FK/orphan check — hasil wajib 0. category_id NOT NULL, jadi varian
#     "bad_ref" identik dengan orphan_items; cukup satu query:
docker compose exec -e MYSQL_PWD="$MARIADB_ROOT_PASSWORD" seasons-db mariadb -uroot seasons -e "
SELECT COUNT(*) AS orphan_items FROM menu_items mi
  LEFT JOIN menu_categories mc ON mc.id = mi.category_id WHERE mc.id IS NULL;"

# 6c. Akun admin ada (hash tidak boleh kosong):
docker compose exec -e MYSQL_PWD="$MARIADB_ROOT_PASSWORD" seasons-db mariadb -uroot seasons -e "
SELECT id, username, LENGTH(password_hash) AS hash_len FROM admin_users;"

# 6d. Sample konten situs:
docker compose exec -e MYSQL_PWD="$MARIADB_ROOT_PASSWORD" seasons-db mariadb -uroot seasons -e "
SELECT `key`, LEFT(`value`,60) FROM site_settings LIMIT 5;
SELECT id, name, category_id FROM menu_items ORDER BY id LIMIT 5;
SELECT COUNT(*) FROM schema_migrations;"

# 6e. Sample reservasi (sesuai eksklusi manifest):
docker compose exec -e MYSQL_PWD="$MARIADB_ROOT_PASSWORD" seasons-db mariadb -uroot seasons -e "
SELECT id, name, phone, area, reserved_date, reserved_time FROM reservations ORDER BY id LIMIT 10;"
```

Login admin + konten via API (setelah API hidup, langkah 7). Lewat rewrite Next.js
`/api/:path*` → `seasons-api:8080`, jadi dari host pakai port 3000 (port 8080
tidak dipublish). Varian dari dalam container API:
`docker compose exec seasons-api wget -qO- http://127.0.0.1:8080/api/v1/health`:

```bash
curl -s -X POST localhost:3000/api/v1/auth/login -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"<ADMIN_PASSWORD>"}' | jq -r .token   # harus terbit token
curl -s localhost:3000/api/v1/site | jq .                                   # site_settings terisi
curl -s localhost:3000/api/v1/menu | jq '.categories | length'              # > 0
```

## 7. Arahkan API ke MariaDB + smoke test

`.env` (dibaca `seasons-api` via `env_file`):

```bash
DB_HOST=seasons-db     # dikunci compose; host hanya untuk dev luar Compose
DB_PORT=3306
DB_USER=<akun DML>     # BUKAN root
DB_PASSWORD=***
DB_NAME=seasons
JWT_SECRET=***         # wajib bukan default
ADMIN_PASSWORD=***
```

Compose sudah menyetel `SEED_ON_START=false` (konten dari import, bukan seed) dan `depends_on` db healthy + migrate selesai.

```bash
docker compose up -d
docker compose ps                     # seasons-api Running, db healthy, migrate exited 0

# Smoke test (AC-003 + AC-004):
# 1) Submit RSVP dari landing page lewat browser:
#    buka http://127.0.0.1:3000, isi form reservasi, catat area/telepon/tanggal/waktu.
# 2) RSVP yang sama muncul di daftar kasir dengan field identik:
curl -s localhost:3000/api/v1/admin/reservations -H "Authorization: Bearer $TOKEN" | jq .
#    Cocokkan area, phone, reserved_date, reserved_time — harus persis sama.
# 3) Login admin dari UI kasir berhasil.
# 4) Konten situs tampil: menu, jam buka, brand (bukan nilai seed contoh).
```

Bila salah satu gagal → jangan write baru; perbaiki dulu. Setelah RSVP baru tersimpan di MariaDB, **point of no return**: rollback SQLite dilarang (lihat aturan mutlak).

## 8. Backup SQLite asli (immutable)

```bash
# Simpan file asli tanpa perubahan sebagai bukti/bekal audit:
chmod a-w "$SNAPSHOT_SRC"* /backup/seasons-snapshot-*.db*
ls -l "$SNAPSHOT_SRC"*            # pastikan permission read-only
sha256sum -c "$DEST.sha256"       # snapshot backup tetap utuh
```

Jangan hapus, jangan tulis ulang. MariaDB kini sumber data aktif.

## 9. Drill pemulihan (AC-006)

```bash
set -a; . ./db-admin.env; set +a   # ekspor MARIADB_ROOT_PASSWORD utk MYSQL_PWD
# 9a. Restart API — data MariaDB tetap ada, tanpa fallback SQLite:
docker compose restart seasons-api
docker compose ps                   # seasons-api Running
curl -s localhost:3000/api/v1/health
# Ulangi cek reservasi terbaru (6e/7) — baris yang sama muncul.

# 9b. Migrasi gagal di tengah → rerun aman (forward-only, idempoten):
docker compose run --rm seasons-migrate   # ulang sampai exit 0
docker compose exec -e MYSQL_PWD="$MARIADB_ROOT_PASSWORD" seasons-db mariadb -uroot seasons -e "
SELECT version FROM schema_migrations ORDER BY version;"   # tanpa duplikat

# 9c. Volume utuh setelah container dibuat ulang (JANGAN pakai down -v):
docker compose down
docker compose up -d
docker compose exec -e MYSQL_PWD="$MARIADB_ROOT_PASSWORD" seasons-db mariadb -uroot seasons -e "
SELECT COUNT(*) FROM reservations;"              # jumlah sama seperti 6a
```

Bila API tak bisa start: periksa log (`docker compose logs seasons-api`) dan koneksi DB; API harus gagal keras, bukan diam-diam pindah ke SQLite.

---

**Catatan eksekusi:** langkah yang menyentuh Docker (4, 5, 6 via compose, 7, 9) **belum dieksekusi di mesin implementasi** — binary Docker tidak tersedia di sana. Jalankan runbook ini di lingkungan ber-Docker; langkah 1–3 (freeze, snapshot, manifest) juga butuh `sqlite3`/akses volume yang terpasang di mesin target. Verifikasi Go otomatis (migrasi, import, seed-guard, pemulihan) berjalan lewat `go test ./...` terhadap MariaDB tes terisolasi.
