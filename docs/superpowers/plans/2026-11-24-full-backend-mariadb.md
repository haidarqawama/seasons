# Migrasi Full Backend ke MariaDB — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ganti penyimpanan backend Seasons dari SQLite ke MariaDB (`seasons`) untuk seluruh tabel, pindahkan entrypoint ke `backend/main.go`, dan sediakan migrasi + importer sekali jalan yang aman untuk cutover.

**Architecture:** Driver runtime beralih ke `go-sql-driver/mysql` tanpa fallback SQLite. Skema MariaDB hidup di `fs.FS` terpisah dan dijalankan oleh mode `migrate` terpisah sebelum API menyala (runtime DML-only). Konten SQLite dipindahkan lewat mode `import-sqlite` yang memverifikasi path + manifest sebelum menulis, sementara SQLite asli tetap utuh sebagai backup.

**Tech Stack:** Go 1.26, `go-sql-driver/mysql`, MariaDB 10.4.32 (LAMPP, dev) dan MariaDB 10.11+ (Compose, produksi), Docker Compose, `modernc.org/sqlite` (hanya untuk fixture importer/backup).

**Spec:** `docs/superpowers/specs/2026-11-24-full-backend-mariadb-design.md` (disetujui user 2026-11-24).

## Global Constraints

- Database bernama `seasons`; seluruh tabel backend termasuk `reservations` berada di sana.
- Endpoint tidak berubah: `POST /api/v1/reservations`, `GET /api/v1/admin/reservations`; Next.js rewrite ke `seasons-api:8080` tetap.
- Entrypoint pindah ke `backend/main.go`; `backend/go.mod` tetap; `go run .`, `go build -o server .`, `go test ./...` semua tetap berfungsi.
- Tidak ada fallback SQLite pada driver/database aktif. SQLite hanya sumber import dan backup.
- Akun runtime API: `SELECT, INSERT, UPDATE, DELETE` pada `seasons` saja. DDL hanya akun task `seasons-migrate`. Tidak pakai `root`.
- Kredensial lewat env/`.env` yang tidak dikomit; jangan taruh rahasia di dokumen, log, atau chat.
- Lokal: MariaDB LAMPP 10.4.32 di `127.0.0.1:3306` (dev-only, EOL). Produksi: MariaDB 10.11+ Compose `seasons-db`, jaringan privat, named volume, admin host `127.0.0.1:3307`.
- Reservasi: `reserved_date VARCHAR(10)`, `reserved_time VARCHAR(5)`, `created_at DATETIME` UTC.
- `schema_migrations.version VARCHAR(191)` (bukan `TEXT PRIMARY KEY`).
- MariaDB tidak mendukung `ANY_VALUE()` (MySQL-only) — jangan pakai di query.
- DDL MariaDB implicit commit; migrasi maju saja (forward-only), langkah kecil dan rerunnable.
- SQLite asli tidak dihapus/ditulis setelah cutover.

## Review Focus

- **Checksum/row count manifest tidak cocok** → importer harus berhenti sebelum menulis apa pun. Uji di Task 5 (`TestImportRejectsMismatchedSnapshot`).
- **Target MariaDB sudah berisi data saat import** → importer berhenti tanpa menimpa/menggabungkan. Uji di Task 5 (`TestImportRejectsNonEmptyTarget`).
- **Migrasi DDL gagal di tengah lalu diulang** → rerun tidak menggandakan/menghambat skema (implicit commit). Uji di Task 3 (`TestMigrateMariaDBIsIdempotent`).
- **Koneksi DB hilang saat submit RSVP** → API tidak boleh melaporkan submit sukses. Uji di Task 4 (`TestCreateReservationReportsDBFailure`).
- **Seed berjalan setelah import** → tidak menggandakan atau menimpa konten terimpor. Uji di Task 5 (`TestSeedAfterImportDoesNotDuplicate`).

---

### Task 1: Pindahkan Entrypoint ke `backend/main.go`

**Files:**
- Create: `backend/main.go` (pindah isi `backend/cmd/server/main.go`)
- Delete: `backend/cmd/server/main.go` (dan direktori `cmd/` bila kosong)
- Modify: `backend/Dockerfile:12` (`./cmd/server` → `.`)
- Modify: `backend/Makefile:30,34` (`./cmd/server` → `.`)
- Modify: `backend/README.md:15,41` (path dan perintah `go run`)
- Modify: `docs/superpowers/plans/2026-11-18-rsvp-reservasi.md:45,130,239,487`

**Interfaces:**
- Consumes: `config.Load()`, `db.Open`, `db.Migrate(ctx, conn, migrations.FS)`, `seed.Run`, `router.New` (signature tidak berubah di task ini).
- Produces: package `main` di root modul `backend/`; `go run .` menjalankan server; `go build -o server .` menghasilkan binary.

- [ ] **Step 1: Pindahkan isi `backend/cmd/server/main.go` ke `backend/main.go` tanpa mengubah logika.**

Pertahankan package `main` dan semua import persis. Hapus file lama dan direktori `cmd/` bila sudah kosong.

- [ ] **Step 2: Perbarui build path.**

`backend/Dockerfile:12`: ganti `go build ... ./cmd/server` menjadi `go build ... .`.
`backend/Makefile:30`: `go run ./cmd/server` → `go run .`.
`backend/Makefile:34`: `go build ... ./cmd/server` → `go build ... .`.
`backend/README.md` dan `docs/superpowers/plans/2026-11-18-rsvp-reservasi.md`: ganti referensi `cmd/server` dengan `.` / `backend/main.go`.

- [ ] **Step 3: Verifikasi build dan test.**

Run: `cd backend && go build -o /tmp/seasons-server . && go test ./... && go vet ./...`
Expected: build sukses, semua test PASS, vet bersih.

- [ ] **Step 4: Verifikasi Docker build dan health check.**

Run: `docker build -t seasons-backend:ac007 ./backend`
Expected: image terbangun. Jalankan container dan `wget -qO- http://127.0.0.1:8080/api/v1/health` → respons sehat.

- [ ] **Step 5: Commit**

```bash
git add backend/main.go backend/cmd backend/Dockerfile backend/Makefile backend/README.md docs/superpowers/plans/2026-11-18-rsvp-reservasi.md
git commit -m "refactor: pindahkan entrypoint server ke backend/main.go"
```

---

### Task 2: Konfigurasi Koneksi MariaDB

**Files:**
- Modify: `backend/internal/config/config.go` (tambah field DB, hapus `DBPath` dari runtime config)
- Create: `backend/internal/db/mariadb.go` (`DSN`, `OpenMariaDB`)
- Modify: `backend/main.go` (jalur default server: `db.Open(cfg.DBPath)` → `db.OpenMariaDB(...)`; tanpa ini build rusak setelah `DBPath` dihapus)
- Modify: `backend/go.mod` (tambah `github.com/go-sql-driver/mysql`)
- Modify: `.env.example`, `backend/.env.example`
- Test: `backend/internal/config/config_test.go`, `backend/internal/db/mariadb_test.go`

**Interfaces:**
- Consumes: `config.Load()` yang sudah ada.
- Produces:
  - `config.Config` fields baru: `DBHost, DBPort, DBUser, DBPassword, DBName string` (baca env `DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME`).
  - `db.DSN(host, port, user, password, name string) string`
  - `db.OpenMariaDB(host, port, user, password, name string) (*sql.DB, error)` — aktifkan `parseTime=true` dan `loc=UTC`.

- [ ] **Step 1: Tulis test yang gagal untuk parsing config DB dan bentuk DSN.**

```go
func TestLoadReadsDBEnv(t *testing.T) {
    t.Setenv("DB_HOST", "127.0.0.1")
    t.Setenv("DB_PORT", "3306")
    t.Setenv("DB_USER", "seasons")
    t.Setenv("DB_PASSWORD", "secret")
    t.Setenv("DB_NAME", "seasons")
    cfg, err := config.Load()
    // assert cfg.DBHost == "127.0.0.1", DBPort "3306", DBUser "seasons",
    //        DBPassword "secret", DBName "seasons"
}

func TestDSN(t *testing.T) {
    // assert db.DSN("127.0.0.1", "3306", "seasons", "secret", "seasons") ==
    //        "seasons:secret@tcp(127.0.0.1:3306)/seasons?parseTime=true&loc=UTC"
}
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal.**

Run: `cd backend && go test ./internal/config/ -run TestLoadReadsDBEnv -v`
Expected: FAIL — field `DBHost` belum ada.

- [ ] **Step 3: Implement `db.DSN` dan `db.OpenMariaDB` di `backend/internal/db/mariadb.go`.**

`DSN` menghasilkan `user:password@tcp(host:port)/name?parseTime=true&loc=UTC`. `OpenMariaDB` membuka koneksi `mysql`, set `SetMaxOpenConns`, ping untuk memastikan siap, dan mengembalikan `*sql.DB`. Tambahkan import blank `_ "github.com/go-sql-driver/mysql"`. Jangan sentuh `db.Open` SQLite.

- [ ] **Step 4: Implement field config baru dan sambungkan `main.go`.**

Tambah `DBHost, DBPort, DBUser, DBPassword, DBName` di `backend/internal/config/config.go` dengan fallback `DB_PORT=3306`, `DB_NAME=seasons`. Hapus `DBPath` dari `Config` runtime (path SQLite hanya argumen importer, lihat Task 5). Lalu di `backend/main.go`, ganti pemanggilan `db.Open(cfg.DBPath)` dengan `db.OpenMariaDB(cfg.DBHost, cfg.DBPort, cfg.DBUser, cfg.DBPassword, cfg.DBName)` supaya build tetap hijau setelah `DBPath` dihapus.

- [ ] **Step 5: Jalankan test untuk memastikan lulus.**

Run: `cd backend && go test ./internal/config/ ./internal/db/ -v`
Expected: PASS.

- [ ] **Step 6: Perbarui `.env.example` dan `backend/.env.example` dengan variabel DB tanpa rahasia.**

- [ ] **Step 7: Commit**

```bash
git add backend/internal/config backend/internal/db backend/main.go backend/go.mod backend/go.sum .env.example backend/.env.example
git commit -m "feat: tambah konfigurasi dan koneksi MariaDB"
```

---

### Task 3: Skema MariaDB + Mode `migrate` (AC-001)

**Files:**
- Create: `backend/migrations/mariadb/*.sql` (kumpulan skema MariaDB sebagai `fs.FS`)
- Modify: `backend/internal/db/mariadb.go` (`MigrateMariaDB`, sharing loop dengan `applyMigrations`)
- Modify: `backend/main.go` (mode operasi `migrate`)
- Test: `backend/internal/db/migrate_mariadb_test.go`

**Interfaces:**
- Consumes: `db.OpenMariaDB` (Task 2), pattern `db.Migrate` yang ada.
- Produces:
  - `mariadb.FS` (embed `backend/migrations/mariadb/*.sql`).
  - `db.MigrateMariaDB(ctx context.Context, conn *sql.DB, fsys fs.FS) error` — membuat `schema_migrations (version VARCHAR(191) PRIMARY KEY, applied_at DATETIME)` lalu menerapkan file `.sql` berurutan.
  - Mode CLI `server migrate` yang menjalankan `MigrateMariaDB` lalu exit 0.

- [ ] **Step 1: Tulis test yang gagal untuk idempotensi migrasi.**

```go
func TestMigrateMariaDBIsIdempotent(t *testing.T) {
    conn := openTestMariaDB(t) // database terisolasi, kosong
    require.NoError(t, db.MigrateMariaDB(ctx, conn, mariadb.FS))
    require.NoError(t, db.MigrateMariaDB(ctx, conn, mariadb.FS)) // rerun
    // assert semua tabel ada: schema_migrations, site_settings,
    // menu_categories, menu_items, galleries, reviews, admin_users, reservations
    // assert versi tercatat tanpa duplikat
}
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal.**

Run: `cd backend && go test ./internal/db/ -run TestMigrateMariaDBIsIdempotent -v`
Expected: FAIL — `MigrateMariaDB` belum ada.

- [ ] **Step 3: Tulis skema MariaDB di `backend/migrations/mariadb/`.**

Ikuti persis nilai spec: InnoDB, `utf8mb4`; ID `BIGINT AUTO_INCREMENT`; kunci/index unik `VARCHAR` panjang eksplisit (`site_settings.key`, `menu_categories.slug`, `admin_users.username`, `schema_migrations.version VARCHAR(191)`); foreign key kategori menu dengan cascade; `reservations` memuat kolom `area`, `reserved_date VARCHAR(10)`, `reserved_time VARCHAR(5)`, `created_at DATETIME`; indeks kategori `(category_id, sort_order)` dan reservasi `(reserved_date, reserved_time, id)`. Tipe harga, rating, urutan, boolean mengikuti nilai lama.

- [ ] **Step 4: Implement `db.MigrateMariaDB` dan mode `server migrate`.**

Bagi loop penerapan migrasi yang sudah ada menjadi helper internal supaya SQLite dan MariaDB memakai satu logika; yang berbeda hanya DDL tabel `schema_migrations`. Catat versi setelah tiap langkah berhasil. `backend/main.go` membaca argumen `migrate` → jalankan `MigrateMariaDB` → exit.

- [ ] **Step 5: Jalankan test untuk memastikan lulus.**

Run: `cd backend && go test ./internal/db/ -run TestMigrateMariaDBIsIdempotent -v`
Expected: PASS.

- [ ] **Step 6: Verifikasi smoke pada LAMPP 10.4.32 (kompatibilitas lokal, bukan pengganti tes produksi).**

Run: `cd backend && go run . migrate` dengan env mengarah ke `127.0.0.1:3306`.
Expected: migrasi diterapkan; rerun tidak error.

- [ ] **Step 7: Commit**

```bash
git add backend/migrations/mariadb backend/internal/db backend/main.go
git commit -m "feat: tambah skema MariaDB dan mode migrate"
```

---

### Task 4: Port Repository ke MariaDB + Tes Integrasi (AC-003, AC-004)

**Files:**
- Modify: `backend/internal/repository/site.go` (ganti `ON CONFLICT ... excluded` dan quoting `"key"` ke sintaks MariaDB)
- Test: `backend/internal/repository/site_mariadb_test.go`, `backend/internal/router/router_mariadb_test.go`

**Interfaces:**
- Consumes: `db.OpenMariaDB`, `db.MigrateMariaDB`, `mariadb.FS` (Task 3).
- Produces: `SiteRepository.Upsert(ctx, key, value string) error` dan `UpsertMany(ctx, settings []model.SiteSettingSeed) error` dengan perilaku sama tetapi sintaks `ON DUPLICATE KEY UPDATE`. Repository lain tetap.

- [ ] **Step 1: Tulis test yang gagal untuk `Upsert`/`UpsertMany` di MariaDB.**

```go
func TestSiteUpsertOnMariaDB(t *testing.T) {
    conn := migratedTestMariaDB(t)
    repo := repository.NewSiteRepository(conn)
    require.NoError(t, repo.Upsert(ctx, "hero_title", "A"))
    require.NoError(t, repo.Upsert(ctx, "hero_title", "B")) // update, bukan error
    // assert All() mengembalikan map dengan hero_title == "B"
}
func TestSiteUpsertManyOnMariaDB(t *testing.T) { ... }
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal.**

Run: `cd backend && go test ./internal/repository/ -run 'TestSiteUpsert' -v`
Expected: FAIL — sintaks `ON CONFLICT` error di MariaDB.

- [ ] **Step 3: Implement upsert MariaDB di `backend/internal/repository/site.go`.**

Ganti `INSERT ... ON CONFLICT("key") DO UPDATE SET value = excluded.value` menjadi `INSERT INTO site_settings (key, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)`. Ganti quoting `"key"` menjadi quoting identifier yang didukung MariaDB (backtick) atau nama kolom polos. Pertahankan signature dan perilaku `Upsert`/`UpsertMany`.

- [ ] **Step 4: Tulis test integrasi untuk laporan DB failure.**

```go
func TestCreateReservationReportsDBFailure(t *testing.T) {
    // tutup koneksi DB lalu POST /api/v1/reservations
    // assert respons bukan sukses; error DB tidak dilaporkan sebagai submit sukses
}
```

- [ ] **Step 5: Implement penanganan error DB pada jalur create reservation.**

Pastikan kegagalan koneksi/insert menghasilkan status error, bukan 2xx.

- [ ] **Step 6: Jalankan test untuk memastikan lulus.**

Run: `cd backend && go test ./internal/repository/ ./internal/router/ -v`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add backend/internal/repository backend/internal/router
git commit -m "feat: port query repository ke MariaDB dengan tes integrasi"
```

---

### Task 5: Importer SQLite → MariaDB (AC-002)

**Files:**
- Create: `backend/internal/importer/importer.go`, `backend/internal/importer/manifest.go`
- Modify: `backend/main.go` (mode operasi `import-sqlite`)
- Test: `backend/internal/importer/importer_test.go`

**Interfaces:**
- Consumes: `db.OpenMariaDB` (Task 2), `db.MigrateMariaDB` (Task 3), driver SQLite `modernc.org/sqlite` untuk membaca sumber.
- Produces:
  - `importer.Manifest{SourceID, SourcePath, SnapshotSHA256, RowCounts map[string]int, ExcludedRSVP []ExcludedReservation}`
  - `importer.ExcludedReservation{ID int64, Reason string}`
  - `importer.LoadManifest(path string) (Manifest, error)`
  - `importer.VerifySource(srcPath string, m Manifest) error`
  - `importer.Import(ctx context.Context, src, dst *sql.DB, m Manifest) (Report, error)`
  - `importer.Report{Copied map[string]int, Excluded []int64}`
  - Mode CLI `server import-sqlite --source <path> --manifest <path>`.

- [ ] **Step 1: Tulis test yang gagal untuk import sukses dengan fixture kecil.**

```go
func TestImportCopiesNonTestContent(t *testing.T) {
    // fixture SQLite kecil + manifest dengan 1 RSVP dikecualikan
    // assert site_settings, menu_categories, menu_items, galleries,
    // reviews, admin_users terbawa dengan ID/relasi sama
    // assert hanya reservasi dalam manifest yang disalin
    // assert sumber SQLite tidak berubah (checksum sama sebelum/sesudah)
}
```

- [ ] **Step 2: Tulis test yang gagal untuk kasus fail-closed.**

```go
func TestImportRejectsMismatchedSnapshot(t *testing.T) // checksum/row count/manifest tidak cocok → berhenti sebelum menulis
func TestImportRejectsNonEmptyTarget(t *testing.T)     // target berisi data → berhenti tanpa menimpa
func TestSeedAfterImportDoesNotDuplicate(t *testing.T) // seed hanya mengisi tabel kosong, tidak menggandakan konten
```

- [ ] **Step 3: Jalankan test untuk memastikan gagal.**

Run: `cd backend && go test ./internal/importer/ -v`
Expected: FAIL — package `importer` belum ada.

- [ ] **Step 4: Implement `manifest.go`: `LoadManifest`, `VerifySource`.**

`VerifySource` menghitung checksum snapshot dan jumlah baris tiap tabel sumber, lalu membandingkan dengan manifest. Setiap ketidakcocokan mengembalikan error sebelum menulis apa pun. Manifest wajib mencatat identitas sumber, checksum, row counts, dan daftar pengecualian RSVP beserta alasannya.

- [ ] **Step 5: Implement `importer.go`: `Import`.**

Baca sumber SQLite read-only. Berhenti jika target MariaDB berisi data konten selain metadata migrasi. Salin `site_settings`, `menu_categories`, `menu_items`, `galleries`, `reviews`, `admin_users` dengan ID/relasi utuh; jangan salin `schema_migrations` SQLite. Salin reservasi selain baris di daftar pengecualian manifest — jangan menyaring ID tertentu di luar manifest. Jalankan dalam transaksi DML MariaDB, laporkan jumlah sumber/tersalin/dikecualikan, dan verifikasi foreign key + relasi item-kategori.

- [ ] **Step 6: Implement mode `server import-sqlite` di `backend/main.go`.**

`server import-sqlite --source <path> --manifest <path>` menjalankan `LoadManifest` → `VerifySource` → `Import`, lalu exit dengan kode non-zero bila verifikasi gagal.

- [ ] **Step 7: Tulis test untuk manifest lokal canonical dan pengecualian RSVP.**

```go
func TestManifestLocalExcludesTestRSVPIDs(t *testing.T) {
    // manifest lokal mengecualikan ID 1–7 sebagai RSVP uji terverifikasi
    // manifest untuk sumber lain tidak otomatis memakai pengecualian itu
}
```

- [ ] **Step 8: Jalankan test untuk memastikan lulus.**

Run: `cd backend && go test ./internal/importer/ -v`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add backend/internal/importer backend/main.go
git commit -m "feat: tambah importer SQLite ke MariaDB dengan verifikasi manifest"
```

---

### Task 6: Compose Produksi + Keamanan Jaringan (AC-005)

**Files:**
- Modify: `docker-compose.yml` (service `seasons-db`, `seasons-migrate`, jaringan, volume, port admin)
- Modify: `.env.example`
- Test: verifikasi konfigurasi Compose

**Interfaces:**
- Consumes: image MariaDB 10.11+, binary backend dengan mode `migrate` (Task 3).
- Produces: stack Compose dengan `seasons-db` (named volume, jaringan privat API-DB), `seasons-migrate` (tugas satu kali, akun migrasi), `seasons-api` (akun DML-only), admin port host `127.0.0.1:3307`.

- [ ] **Step 1: Tambah service `seasons-db` ke `docker-compose.yml`.**

MariaDB 10.11+, InnoDB/`utf8mb4`, health check, named volume persisten, port admin hanya `127.0.0.1:3307`. Jangan publish port DB ke antarmuka publik.

- [ ] **Step 2: Pisahkan jaringan web/API dari API/DB.**

`seasons-web` tidak boleh terhubung langsung ke `seasons-db`. `seasons-api` berada di jaringan yang mengizinkan akses ke `seasons-db:3306`.

- [ ] **Step 3: Tambah service `seasons-migrate` sebagai tugas satu kali.**

Menjalankan `server migrate` dengan akun migrasi (hak DDL) sebelum API menerima traffic. `seasons-api` memakai akun DML-only dan menunggu DB sehat.

- [ ] **Step 4: Verifikasi konfigurasi dan keamanan.**

Run: `docker compose config` (valid), lalu `docker compose up -d` dan periksa: `docker compose ps`, health check DB, port admin hanya localhost, API dapat akses DB di jaringan privat, `seasons-web` tidak dapat akses `seasons-db` langsung, volume persisten setelah container dibuat ulang. Pastikan akun API bukan `root` dan `.env` tidak dikomit.

- [ ] **Step 5: Commit**

```bash
git add docker-compose.yml .env.example
git commit -m "feat: tambah service MariaDB Compose dengan jaringan privat dan volume"
```

---

### Task 7: Cutover, Seed Guard, dan Pemulihan (AC-006)

**Files:**
- Modify: `backend/seed/seed.go` (hanya bila perlu guard tambahan)
- Create: `docs/superpowers/plans/2026-11-24-cutover-runbook.md` (prosedur operasional)

**Interfaces:**
- Consumes: seluruh Task 1–6.
- Produces: runbook cutover dan bukti pemulihan yang mempertahankan data MariaDB.

- [ ] **Step 1: Verifikasi seed tidak menggandakan konten terimpor.**

Jalankan importer (Task 5) lalu `seed.Run` pada tabel yang sudah berisi konten. Assert seed tidak menambah/mengganti baris terimpor (tercakup juga di `TestSeedAfterImportDoesNotDuplicate`).

- [ ] **Step 2: Tulis runbook cutover.**

Ikuti urutan spec: hentikan penulisan SQLite, buat snapshot konsisten (WAL-aware), jalankan `seasons-migrate`, jalankan `import-sqlite` dengan manifest, verifikasi jumlah baris/constraint/akun admin/query, arahkan API ke MariaDB, uji submit reservasi dari web dan baca dari API kasir, simpan SQLite asli sebagai backup. Catat bahwa setelah MariaDB menerima write baru, rollback ke SQLite dilarang.

- [ ] **Step 3: Uji pemulihan (AC-006).**

Setelah MariaDB menerima RSVP baru, simulasi API restart atau migrasi gagal. Assert volume dan data MariaDB tetap ada dan aplikasi tidak diam-diam beralih ke SQLite.

- [ ] **Step 4: Smoke test produksi.**

Run stack Compose, submit RSVP dari landing, verifikasi muncul di daftar kasir dengan area, nomor telepon, tanggal, dan waktu yang sama. Verifikasi login admin dan konten situs berfungsi.

- [ ] **Step 5: Commit**

```bash
git add backend/seed docs/superpowers/plans/2026-11-24-cutover-runbook.md
git commit -m "docs: tambah runbook cutover MariaDB dan verifikasi pemulihan"
```

---

## Catatan Sumber Import

- Sumber lokal canonical: `backend/data/seasons.db` (baseline audit: 10 `site_settings`, 11 `menu_categories`, 47 `menu_items`, 0 `galleries`, 2 `reviews`, 1 `admin_users`, 7 RSVP uji). Angka ini baseline audit, bukan jumlah tetap.
- Jangan pakai `backend/cmd/server/data/seasons.db` (duplikat lama tanpa reservasi).
- Sumber produksi harus snapshot eksplisit dari volume aktif `/app/data/seasons.db` yang diverifikasi operator; importer tidak memilih sumber lokal sebagai fallback produksi.
- Pengecualian RSVP ID 1–7 hanya berlaku untuk sumber lokal yang sudah diverifikasi. Sumber lain butuh verifikasi record per sumber.
