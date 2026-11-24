# Seasons Coffee Malang — Backend API

API konten untuk landing page dan dashboard admin Seasons Coffee Malang. Dibangun
dengan Go stdlib (`net/http`, `http.ServeMux` pola Go 1.22) dan MariaDB
(`go-sql-driver/mysql`), jadi bisa di-build tanpa cgo dan dideploy sebagai satu
binary yang menempel pada database MariaDB eksternal. SQLite tetap dipakai hanya
sebagai sumber import dan backup (driver `modernc.org/sqlite`).

Status: backend disiapkan (API, skema, seed). Landing page masih statis dan belum
mengonsumsi API ini.

## Struktur

```
backend/
├── main.go                         entrypoint: config → db → seed → HTTP server
├── internal/
│   ├── config/                     baca env (+ .env) dan default
│   ├── db/                         koneksi MariaDB + runner migrasi
│   ├── model/                      entity (site, menu, gallery, review, admin)
│   ├── repository/                 akses DB per entity (titik tukar ke Postgres)
│   ├── handler/                    HTTP handler per resource
│   ├── middleware/                 logging, CORS, JWT, recover panic
│   └── router/                     peta route + tes integrasi
├── migrations/                     migrasi MariaDB (di-embed ke binary)
├── seed/                           data awal menu, site settings, review, admin
├── Makefile                        run, build, test, check, docker
├── Dockerfile                      multi-stage, image alpine, jalan sebagai non-root
└── .env.example                    template konfigurasi
```

## Menjalankan

Prasyarat: Go 1.26 atau lebih baru, plus server MariaDB yang bisa dijangkau
(dev lokal: LAMPP MariaDB 10.4.32 di `127.0.0.1:3306`). Dependency
`modernc.org/sqlite` dipakai untuk fixture importer/backup; pola route yang
dipakai (`GET /path`) sendiri baru tersedia sejak Go 1.22.

```bash
cd backend
cp .env.example .env          # opsional; semua punya default pengembangan
go mod download
go run . migrate              # sekali: terapkan skema MariaDB (akun DDL)
go run .                      # server API
```

Server default di `http://localhost:8080`. Skema diisi oleh `go run . migrate`
(akun DDL) ke database `seasons` sesuai `DB_HOST`, `DB_PORT`, `DB_USER`,
`DB_PASSWORD`, dan `DB_NAME` — tidak ada file SQLite yang ditulis. Urutan
cutover: `migrate` → `import-sqlite` (pindahkan konten snapshot) → API dengan
`SEED_ON_START=false` di Compose. Seed konten contoh hanya berjalan di dev
lokal luar Compose (`SEED_ON_START=true`, default) saat tabel masih kosong.

Perintah lain:

```bash
make build      # binary statis ke bin/server
make test       # semua test
make check      # gofmt + go vet + test
make docker-build && make docker-run

# Import konten snapshot SQLite sekali jalan (source read-only + manifest wajib)
go run . import-sqlite --source data/seasons.db --manifest data/manifest.json
```

## Konfigurasi

| Variabel | Default | Keterangan |
| --- | --- | --- |
| `PORT` | `8080` | Port HTTP |
| `DB_HOST` | `127.0.0.1` | Host MariaDB; `seasons-db` di dalam Compose |
| `DB_PORT` | `3306` | Port MariaDB (`3307` di host Compose) |
| `DB_USER` | `seasons` | Akun runtime API (hak DML saja) |
| `DB_PASSWORD` | *(kosong)* | Password akun runtime |
| `DB_NAME` | `seasons` | Database target |
| `JWT_SECRET` | `dev-secret-change-me` | Kunci tanda tangan JWT, **wajib diganti saat deploy** |
| `JWT_TTL` | `24h` | Masa berlaku token admin |
| `CORS_ORIGINS` | `http://localhost:3000` | Origin frontend, dipisah koma; `*` untuk semua |
| `SEED_ON_START` | `true` | Isi data awal bila tabel masih kosong; di Compose diset `false` (konten dari importer) |
| `ADMIN_USERNAME` | `admin` | Admin default saat seeding pertama |
| `ADMIN_PASSWORD` | `admin123` | Password admin default, **wajib diganti saat deploy** |

`JWT_TTL` memakai format durasi Go: `30m`, `12h`, `24h`. Satuan `d` (hari) tidak dikenal.

## Endpoint

Semua response JSON. Error berbentuk `{"error": "pesan"}`. Route atau method yang
tidak terdaftar mengembalikan JSON `404`.

### Publik

| Method | Path | Keterangan |
| --- | --- | --- |
| GET | `/api/v1/health` | Status service |
| GET | `/api/v1/site` | Semua `site_settings` sebagai objek key-value |
| GET | `/api/v1/menu` | `{"categories": [...]}` — kategori beserta itemnya (nested) |
| GET | `/api/v1/gallery` | `{"items": [...]}` |
| GET | `/api/v1/reviews` | `{"items": [...]}` — hanya yang `is_published = 1` |
| POST | `/api/v1/auth/login` | `{"username","password"}` → `{token, token_type, username, expires_at}` |

`/api/v1/menu` hanya menampilkan item dengan `is_available = 1`, supaya item yang
sedang habis tidak ikut tampil di landing page.

### Admin (butuh `Authorization: Bearer <token>`)

| Method | Path | Keterangan |
| --- | --- | --- |
| GET | `/api/v1/admin/me` | Identitas admin dari token |
| GET | `/api/v1/admin/site` | Semua site settings |
| PUT | `/api/v1/admin/site` | Simpan sebagian setting: body objek key-value |
| GET | `/api/v1/admin/menu/categories` | Daftar kategori |
| POST | `/api/v1/admin/menu/categories` | Tambah kategori (`name`, `slug` opsional, `sort_order`) |
| PUT | `/api/v1/admin/menu/categories/{id}` | Ubah kategori |
| DELETE | `/api/v1/admin/menu/categories/{id}` | Hapus kategori beserta itemnya |
| GET | `/api/v1/admin/menu/items` | Daftar item, filter `?category_id=` |
| POST | `/api/v1/admin/menu/items` | Tambah item |
| PUT | `/api/v1/admin/menu/items/{id}` | Ubah item |
| DELETE | `/api/v1/admin/menu/items/{id}` | Hapus item |
| GET | `/api/v1/admin/gallery` | Daftar galeri |
| POST | `/api/v1/admin/gallery` | Tambah foto (`image_path` wajib) |
| PUT | `/api/v1/admin/gallery/{id}` | Ubah foto |
| DELETE | `/api/v1/admin/gallery/{id}` | Hapus foto |
| GET | `/api/v1/admin/reviews` | Daftar review termasuk yang belum publish |
| POST | `/api/v1/admin/reviews` | Tambah review (`rating` 1–5) |
| PUT | `/api/v1/admin/reviews/{id}` | Ubah review |
| DELETE | `/api/v1/admin/reviews/{id}` | Hapus review |

Catatan perilaku:

- **PUT bersifat partial.** Hanya field yang dikirim di body yang diubah; field lain
  tetap. Jadi frontend bisa mengirim satu field saja.
- `slug` kategori dibuat otomatis dari `name` bila tidak dikirim.
- `POST` item default `is_available = true`; kirim `is_available: false` untuk
  menyembunyikannya.
- Semua operasi tulis mengembalikan data terbaru (kecuali `DELETE` → `204`).

Contoh:

```bash
# login
TOKEN=$(curl -s -X POST localhost:8080/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"admin123"}' | jq -r .token)

# ubah satu setting
curl -X PUT localhost:8080/api/v1/admin/site \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"tagline":"Whatever the seasons, we create a reason"}'

# tambah item menu
curl -X POST localhost:8080/api/v1/admin/menu/items \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"category_id":1,"name":"Gepecano","price":25000,"is_recommended":true}'
```

## Skema dan seed

Tabel: `site_settings`, `menu_categories`, `menu_items`, `galleries`, `reviews`,
`admin_users`, plus `schema_migrations` untuk pelacakan migrasi. `menu_items.category_id`
memakai `ON DELETE CASCADE`.

Seed hanya berjalan saat tabel masih kosong, jadi perubahan lewat dashboard tidak
ditimpa saat server restart. Isi seed:

- 10 site settings dari data resmi kafe (brand, tagline, alamat, jam buka, Instagram,
  GrabFood, Maps, deskripsi).
- 11 kategori dan 47 item menu (harga Rupiah sebagai integer, 12 item ditandai
  recommended).
- 2 review tamu.
- 1 admin default `admin` / `admin123`.

Tiga hal yang disengaja:

- `hero_title`, `hero_subtitle`, dan `deskripsi` diisi nilai awal turunan dari data
  resmi, bukan hasil riset baru. Ubah lewat `PUT /api/v1/admin/site` bila redaksi
  finalnya berbeda.
- Foto menu (`image_path`) dan galeri dibiarkan kosong: path gambar final belum
  ditetapkan, jadi pengisiannya lewat dashboard admin.
- Deskripsi item hanya diisi untuk item yang catatan rasanya sudah diketahui.

## Deploy

Docker:

```bash
docker build -t seasons-coffee-backend:latest .
docker run -d --name seasons-api -p 8080:8080 \
  -v seasons-data:/app/data \
  -e JWT_SECRET="$(openssl rand -hex 32)" \
  -e ADMIN_PASSWORD='password-kuat' \
  -e CORS_ORIGINS='https://seasonscoffee.example' \
  seasons-coffee-backend:latest
```

Manual (systemd), binary statis tanpa cgo:

```bash
make build && scp bin/server server:/opt/seasons/server
```

```ini
# /etc/systemd/system/seasons-api.service
[Unit]
Description=Seasons Coffee API
After=network.target

[Service]
User=seasons
WorkingDirectory=/opt/seasons
EnvironmentFile=/opt/seasons/.env
ExecStart=/opt/seasons/server
Restart=on-failure
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
```

Checklist sebelum produksi:

1. Ganti `JWT_SECRET` (`openssl rand -hex 32`) dan `ADMIN_PASSWORD`.
2. Set `CORS_ORIGINS` ke domain frontend sebenarnya, bukan `*`.
3. Set `DB_HOST`/`DB_USER`/`DB_PASSWORD`/`DB_NAME` ke MariaDB produksi; akun
   runtime hanya hak DDL lewat `go run . migrate` (akun terpisah), bukan root.
   Backup lewat dump MariaDB, bukan file SQLite.
4. Taruh di belakang reverse proxy (Nginx/Caddy) untuk TLS.

## Catatan teknis

- Repository layer terpisah dari handler. Pindah ke Postgres berarti menulis ulang
  query di `internal/repository` dan mengganti driver di `internal/db`; handler,
  model, dan router tidak perlu disentuh.
- Skema MariaDB dimuat dari migrasi SQL yang di-embed ke binary
  (`migrations/mariadb`), dijalankan eksplisit lewat mode `migrate` sebelum API
  menerima traffic. Importer membaca snapshot SQLite read-only.
- Token JWT ditandatangani HS256 dan divalidasi ketat: algoritma dikunci ke HS256,
  issuer dicek, plus leeway 30 detik.
- Login memakai bcrypt dan tetap menjalankan hash dummy saat username tidak ditemukan,
  supaya waktu respons tidak membocorkan daftar user.
- Log terstruktur JSON (slog) dengan `X-Request-Id` per request.
