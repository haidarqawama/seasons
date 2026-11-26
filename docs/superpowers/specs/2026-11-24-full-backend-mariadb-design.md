# Design: Pindahkan Seluruh Backend ke MariaDB

**Status:** Draft — menunggu persetujuan pengguna  
**Tanggal:** 2026-11-24  
**Terkait:** `docs/superpowers/specs/2026-11-18-rsvp-reservasi-design.md`

Setelah disetujui, dokumen ini mengganti keputusan penyimpanan SQLite pada
spesifikasi RSVP yang lebih lama. Penggantian hanya berlaku untuk storage;
kontrak API dan alur halaman web → API → aplikasi kasir tetap sama. Dokumen
RSVP lama belum disetujui dan tetap menjadi catatan konteks, bukan izin
migrasi atau deployment.

## Tujuan

Gunakan satu database MariaDB untuk seluruh penyimpanan backend Seasons agar
reservasi dari landing page dan seluruh data situs tersimpan pada sumber data
yang sama. Aplikasi kasir membaca reservasi dari database tersebut melalui API.

## Keputusan dan Batasan

- Database bernama `seasons`; seluruh tabel backend, termasuk `reservations`,
  berada di sana.
- Seluruh konten SQLite non-test dipertahankan saat dipindahkan. Tujuh RSVP uji
  lokal yang sudah diidentifikasi tidak dipindahkan.
- File SQLite asli tetap disimpan sebagai backup dan tidak dihapus atau ditulis
  setelah cutover.
- Pengembangan lokal memakai MariaDB 10.4.32 melalui LAMPP di
  `127.0.0.1:3306`. Versi ini sudah EOL dan hanya digunakan untuk uji lokal.
- Produksi memakai MariaDB 10.11+ di Docker Compose. API dan database berkomunikasi
  melalui jaringan Compose privat. Akses admin database hanya melalui port host
  yang diikat ke `127.0.0.1`, dengan port host `3307` sebagai default agar tidak
  berbenturan dengan MariaDB lokal pada port `3306`.
- Entrypoint server dipindahkan dari `backend/cmd/server/main.go` ke
  `backend/main.go`. Modul Go tetap berada di `backend/go.mod`.
- Kredensial database berasal dari environment lokal atau `.env` yang tidak
  dikomit. Jangan gunakan akun `root` untuk aplikasi dan jangan menaruh rahasia
  di dokumentasi, log, atau chat.
- Endpoint dan bentuk API tidak berubah: `POST /api/v1/reservations` dan
  `GET /api/v1/admin/reservations`. Rewrite Next.js ke `seasons-api:8080` tetap.
- Aset gambar di luar database tidak disalin; kolom path konten dipertahankan.
  File yang dirujuk harus tetap tersedia pada lokasi yang dapat diakses frontend.

## Pendekatan yang Dipertimbangkan

1. **MariaDB sebagai layanan Docker Compose — dipilih.** Produksi memakai
    MariaDB 10.11+ dengan volume persisten. API mengakses service DB lewat
    jaringan privat. Port admin hanya tersedia di localhost. Lokal tetap dapat
    memakai MariaDB 10.4.32 melalui LAMPP. Pendekatan ini sesuai dengan
    deployment Compose dan tidak bergantung pada database eksternal.
2. **Server MariaDB eksternal.** API mengakses host database terpisah. Tidak
   dipilih karena menambah ketergantungan jaringan dan pengelolaan host.
3. **Hanya tabel reservasi dipindahkan.** Tidak dipilih karena seluruh backend
   harus menggunakan MySQL-compatible database.

## Rancangan

### Alur dan koneksi

```text
Lokal:
landing/API di host → MariaDB LAMPP 127.0.0.1:3306 → database seasons

Produksi:
reverse proxy → seasons-web → seasons-api ── jaringan privat ── seasons-db
                                                     │
                                           volume persisten
```

- Tambahkan konfigurasi `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, dan
  `DB_NAME`. Nilai lokal mengarah ke MariaDB lokal; nilai Compose mengarah ke
  `seasons-db:3306`. Driver dan database aktif tidak memiliki fallback SQLite.
- Tambahkan service MariaDB versi produksi yang dipatok ke seri 10.11 atau
  lebih baru. Gunakan InnoDB, `utf8mb4`, health check, serta named volume.
  API menunggu database sehat sebelum mulai. Jangan menambahkan `down -v` atau
  perintah yang menghapus volume ke prosedur operasional.
- Pisahkan jaringan web/API dari jaringan API/database agar `seasons-web` tidak
  dapat terhubung langsung ke database. Jangan mempublikasikan port MariaDB ke
  antarmuka publik. Jika port admin dipakai, ikat hanya ke `127.0.0.1:3307`.
- Berikan akun runtime API hanya hak `SELECT`, `INSERT`, `UPDATE`, dan `DELETE`
  pada database `seasons`. Hak DDL hanya dimiliki akun task `seasons-migrate`,
  yang dijalankan terpisah sebelum API. Jangan berikan akses `root` ke API.
- Simpan konfigurasi contoh tanpa rahasia di `.env.example`; kredensial nyata
  hanya ada pada file environment lokal yang diabaikan Git atau secret store.

### Entrypoint server dan perintah operasi

- Pindahkan server entrypoint dari `backend/cmd/server/main.go` ke
  `backend/main.go`. Modul tetap di `backend/go.mod`; `go run .` menjalankan
  server dan Dockerfile membangun package root `.`.
- Perbarui `backend/Dockerfile`, target `run` dan `build` di `backend/Makefile`,
  contoh perintah di `backend/README.md`, serta referensi entrypoint pada
  `docs/superpowers/plans/2026-11-18-rsvp-reservasi.md`. Root Compose tetap
  memakai build context `./backend`; tes `go test ./...` tetap mencakup modul.
- Server tidak menjalankan DDL atau import saat startup. Sediakan mode operasi
  eksplisit `migrate` dan `import-sqlite` pada binary yang sama. Compose
  menjalankan `seasons-migrate` sebagai tugas satu kali dengan akun migrasi
  sebelum API menerima traffic; importer dijalankan eksplisit hanya saat
  cutover dengan snapshot SQLite read-only.
- Pisahkan akun database: API hanya mendapat hak DML pada database `seasons`;
  tugas `migrate`/`import-sqlite` memakai akun terpisah dengan hak skema dan
  DML yang diperlukan. Akun bootstrap/admin hanya dipakai saat provisioning,
  tidak diberikan kepada API.

### Skema dan migrasi

- Jangan mengubah migrasi SQLite yang sudah ada. Kumpulan tersebut hanya
  digunakan untuk membuat fixture importer dan membaca backup. Tes repository
  dan router harus berjalan terhadap MariaDB 10.11+.
- Tambahkan kumpulan migrasi MariaDB terpisah yang dapat diberikan sebagai
  `fs.FS` ke runner migrasi.
- Sesuaikan query repository `site_settings` untuk MariaDB: gunakan quoting
  identifier yang didukung dan `ON DUPLICATE KEY UPDATE`, bukan SQLite
  `ON CONFLICT ... excluded`. Tes `Upsert` dan `UpsertMany` pada MariaDB.
- Gunakan InnoDB dan `utf8mb4`. ID tabel menjadi `BIGINT AUTO_INCREMENT`;
  kolom string yang menjadi kunci/index unik memakai `VARCHAR` dengan panjang
  eksplisit. Pertahankan foreign key kategori menu dan perilaku cascade.
- `schema_migrations.version` harus memakai tipe berindeks seperti
  `VARCHAR(191)`, bukan `TEXT PRIMARY KEY`.
- Pertahankan kolom tanggal/waktu reservasi sebagai string berformat
  `YYYY-MM-DD` dan `HH:MM` (`VARCHAR(10)` dan `VARCHAR(5)`) agar model/API saat
  ini tetap konsisten. `created_at` memakai `DATETIME`; koneksi mengaktifkan
  parsing waktu dengan lokasi UTC.
- Pertahankan indeks kategori `(category_id, sort_order)` dan tambahkan indeks
  reservasi `(reserved_date, reserved_time, id)`. Pertahankan tipe nilai harga,
  rating, urutan, boolean, dan constraint yang sesuai dengan nilai lama.
- MariaDB melakukan implicit commit pada DDL. Jangan menganggap rollback
  transaksi membatalkan DDL. Pisahkan perubahan DDL menjadi langkah-langkah
  kecil yang dapat diulang. Catat versi setelah tiap langkah berhasil; bila
  gagal di tengah, pemeriksaan skema menentukan langkah aman untuk dijalankan
  ulang. Migrasi produksi maju saja.
- Migrasi skema dan import isi adalah dua tahap terpisah. Migrasi skema
  dijalankan sebagai perintah operasi pada database baru yang kosong. Runtime
  API tidak memiliki hak DDL. Import tidak mengedit SQLite.

### Pemindahan konten SQLite

- Sediakan langkah import satu kali yang membaca snapshot SQLite secara
  read-only dan menulis ke MariaDB.
- Importer wajib menerima path sumber dan manifest eksplisit. Manifest mencatat
  identitas sumber, checksum snapshot, jumlah baris tiap tabel, serta daftar
  reservasi yang dikecualikan beserta alasannya. Jika identitas, checksum,
  jumlah baris, atau manifest tidak cocok, importer berhenti sebelum menulis.
- Sumber lokal canonical adalah `backend/data/seasons.db`, sesuai `DB_PATH` saat
  backend dijalankan dari direktori `backend/`. Jangan gunakan
  `backend/cmd/server/data/seasons.db`; itu duplikat lama tanpa reservasi.
- Untuk produksi, operator harus memeriksa container dan mount yang sedang
  melayani API, lalu membuat snapshot konsisten eksplisit dari volume aktif
  `/app/data/seasons.db`. Sumber produksi belum diverifikasi. Cutover produksi
  tertahan sampai identitas volume, path snapshot, checksum, jumlah baris, dan
  daftar pengecualian diperiksa serta disetujui operator. Jangan memilih file
  lokal sebagai sumber produksi secara otomatis.
- Salin `site_settings`, `menu_categories`, `menu_items`, `galleries`,
  `reviews`, dan `admin_users`, termasuk ID dan relasi yang diperlukan.
- Jangan menyalin tabel metadata `schema_migrations` SQLite; migrasi MariaDB
  mencatat versinya sendiri.
- Salin seluruh reservasi kecuali baris yang tercantum dalam manifest sumber.
  Manifest lokal yang telah diverifikasi mengecualikan ID 1–7 karena merupakan
  RSVP uji. Jangan mengecualikan ID yang sama dari sumber lain tanpa memeriksa
  record tersebut; semua reservasi non-test harus tetap dipertahankan.
- Import hanya boleh berjalan jika tabel target kosong, selain metadata
  migrasi. Jika target sudah berisi data, berhenti tanpa menimpa atau
  menggabungkan secara diam-diam.
- Jalankan import dalam transaksi DML MariaDB. Laporkan jumlah baris sumber,
  baris yang disalin, dan RSVP yang dikecualikan. Verifikasi foreign key,
  hubungan item-kategori, dan jumlah data sebelum API menerima traffic.
- Buat snapshot SQLite yang konsisten sebelum cutover. Karena file dapat
  memakai WAL, jangan menyalin hanya `seasons.db` saat backend masih menulis.
  Simpan snapshot dan file asli sebagai backup terpisah.
- Pada database lokal canonical yang diperiksa, terdapat 10 `site_settings`,
  11 `menu_categories`, 47 `menu_items`, 0 `galleries`, 2 `reviews`, 1
  `admin_users`, dan 7 RSVP uji yang dikecualikan. Angka ini hanya baseline
  audit lokal; importer melaporkan dan memverifikasi jumlah snapshot yang
  dipilih saat cutover, bukan mengunci jumlah tersebut sebagai data tetap.
- Jalankan seed setelah import hanya untuk tabel yang memang kosong. Seed tidak
  boleh mengganti atau menggandakan konten yang berhasil diimpor.

### Cutover dan pemulihan

1. Jalankan tes integrasi otomatis pada database terisolasi di Compose MariaDB
   10.11+. Gunakan LAMPP MariaDB 10.4.32 hanya untuk smoke test kompatibilitas
   lokal. Uji importer pada database Compose kosong yang terisolasi.
2. Hentikan sementara penulisan ke SQLite dan buat snapshot yang konsisten.
3. Jalankan tugas migrasi MariaDB, lalu importer satu kali untuk konten
   non-test. Periksa jumlah baris,
   constraint, akun admin, dan query backend.
4. Arahkan API ke MariaDB, mulai service, lalu uji submit reservasi dari web dan
   baca reservasi yang sama melalui API kasir.
5. Simpan SQLite asli tanpa perubahan sebagai backup dan dokumentasikan bahwa
   MariaDB menjadi sumber data aktif.

Sebelum MariaDB menerima penulisan baru, cutover dapat dibatalkan dengan
mengaktifkan kembali konfigurasi lama. Setelah MariaDB menerima reservasi baru,
jangan sekadar mengarahkan aplikasi kembali ke SQLite karena data baru akan
tersembunyi. Hentikan penulisan, pertahankan MariaDB, lalu perbaiki dengan
migrasi maju atau prosedur pemulihan terencana. DDL produksi bersifat
forward-only.

## Pengujian dan Kriteria Penerimaan

### AC-001 — Seluruh tabel tersedia di MariaDB

- **Kondisi:** database `seasons` kosong dan service MariaDB sehat.
- **Aksi:** jalankan migrasi MariaDB dua kali.
- **Hasil:** semua tabel, indeks, foreign key, dan versi migrasi tersedia;
  rerun tidak menggandakan atau merusak schema.
- **Verifikasi:** tes integrasi otomatis memakai database tes terisolasi pada
  Compose MariaDB 10.11+. LAMPP MariaDB 10.4.32 hanya untuk smoke test
  kompatibilitas lokal dan tidak menggantikan tes versi target produksi.
- **Prioritas:** wajib.

### AC-002 — Konten non-test dipindahkan tanpa kehilangan relasi

- **Kondisi:** snapshot SQLite dan manifest sumber tersedia; database target
  kosong.
- **Aksi:** jalankan importer.
- **Hasil:** semua row non-test pada tabel konten tersalin dengan ID dan relasi
  yang sama; hanya reservasi dalam daftar pengecualian sumber yang tidak
  disalin; sumber SQLite tidak berubah.
- **Harus gagal:** jika tabel target sudah berisi data atau snapshot tidak
  cocok dengan path, checksum, jumlah baris, atau manifest sumber.
- **Verifikasi:** validasi identitas/path, checksum dan jumlah baris manifest;
  bandingkan row/relasi pada target serta checksum sumber sebelum dan sesudah
  import. Pastikan manifest lokal mengecualikan RSVP uji ID 1–7.
- **Prioritas:** wajib.

### AC-003 — API memakai MariaDB sebagai sumber aktif

- **Kondisi:** API dan MariaDB sehat.
- **Aksi:** kirim RSVP melalui landing page, lalu ambil daftar admin.
- **Hasil:** row tersimpan pada `seasons.reservations` dan muncul pada daftar
  kasir dengan area, nomor telepon, tanggal, dan waktu yang sama.
- **Harus gagal:** koneksi database hilang tidak boleh dilaporkan sebagai
  submit sukses.
- **Verifikasi:** tes integrasi API, repository, dan router pada MariaDB, lalu
  smoke test alur web/API/kasir.
- **Prioritas:** wajib.

### AC-004 — Konten dan autentikasi tetap bekerja

- **Kondisi:** data konten SQLite non-test telah diimpor.
- **Aksi:** baca situs, menu, galeri, ulasan, dan login admin melalui backend.
- **Hasil:** konten yang terlihat dan kredensial admin berfungsi tanpa seed
  duplikat atau kehilangan hash password.
- **Verifikasi:** tes repository/router dan smoke test setelah cutover.
- **Prioritas:** wajib.

### AC-005 — Database produksi tidak terbuka ke jaringan publik

- **Kondisi:** stack Compose produksi berjalan.
- **Aksi:** periksa port, jaringan, akun, dan volume DB.
- **Hasil:** API dapat mengakses DB di jaringan privat; host admin hanya dapat
  mengakses port localhost; data bertahan setelah container dibuat ulang.
- **Verifikasi:** inspeksi Compose, `docker compose ps`, health check, dan uji
  koneksi dari/luar host yang sesuai.
- **Harus gagal:** akun API bukan `root`; rahasia tidak berada di Git.
- **Prioritas:** wajib.

### AC-006 — Pemulihan mempertahankan data setelah cutover

- **Kondisi:** MariaDB sudah menerima satu atau lebih RSVP baru.
- **Aksi:** simulasi API restart atau migrasi gagal.
- **Hasil:** volume dan data MariaDB tetap ada; aplikasi tidak mengalihkan diri
  diam-diam ke SQLite.
- **Verifikasi:** tes konfigurasi dan uji pemulihan pada environment staging.
- **Prioritas:** wajib.

### AC-007 — Entrypoint server berada di root modul backend

- **Kondisi:** entrypoint server saat ini masih berada di
  `backend/cmd/server/main.go`.
- **Aksi:** bangun dan jalankan backend setelah entrypoint dipindahkan.
- **Hasil:** entrypoint server berada di `backend/main.go`; `go run .`,
  `go build -o server .`, tes Go, Docker build, dan health check API tetap
  berfungsi.
- **Verifikasi:** `go test ./...`, target Makefile `run`/`build`, dan build
  image backend; pastikan Dockerfile, README, dan plan RSVP memakai path baru.
- **Prioritas:** wajib.

## Risiko dan Pengendalian

| Risiko | Pengendalian |
| --- | --- |
| MariaDB lokal 10.4.32 sudah EOL | Hanya untuk uji LAMPP lokal; tidak dipakai produksi. Uji target produksi pada MariaDB 10.11+ di Compose. |
| DDL melakukan implicit commit | Migrasi kecil, dapat dilanjutkan, dan diuji setelah kegagalan parsial. Jangan klaim rollback transaksi DDL. |
| Snapshot SQLite tidak konsisten akibat WAL | Hentikan writer dan buat snapshot konsisten sebelum import. |
| Data lama tertimpa atau RSVP uji ikut masuk | Wajibkan path dan manifest sumber yang cocok; target harus kosong; kecualikan hanya baris terverifikasi dalam manifest sumber; simpan laporan hitungan dan backup. |
| API/database mulai sebelum siap | Health check DB dan urutan startup Compose; API berhenti dengan error jelas jika DB gagal. |
| Kebocoran kredensial / DB terbuka | File `.env` tidak dikomit, akun bukan root, port hanya localhost, DB hanya pada jaringan privat. |
| Rollback menyembunyikan RSVP baru | Setelah write pertama, MariaDB tetap sumber aktif; gunakan perbaikan maju atau pemulihan terencana. |

## Tidak Termasuk

- Menghapus atau mengubah SQLite asli.
- Memigrasikan tujuh RSVP uji ID 1–7 dari database lokal yang sudah
  diverifikasi; daftar pengecualian untuk sumber lain ditetapkan berdasarkan
  pemeriksaan snapshot sumber tersebut.
- Mengubah kontrak API, landing page, atau alur aplikasi kasir.
- Memindahkan file gambar/media yang berada di luar database.
- Menjalankan cutover atau migrasi pada database produksi tanpa persetujuan
  operasional terpisah.

## Keputusan Operasional

- Jalankan migrasi skema melalui tugas `seasons-migrate` dengan akun khusus
  sebelum API menerima traffic. Akun runtime API hanya memiliki hak DML.
- Jalankan `import-sqlite` satu kali setelah snapshot sumber tersedia dan
  database target kosong; importer gagal tertutup bila menemukan data konten
  selain metadata migrasi.
- Selama pengembangan, MariaDB LAMPP lokal memakai port `3306`; pada produksi,
  service Compose MariaDB 10.11+ memakai port admin host `127.0.0.1:3307`.
- Pindah entrypoint server ke `backend/main.go`; perbarui Dockerfile, Makefile,
  README backend, dan referensi pada plan RSVP lama dalam implementasi.

**Persetujuan yang diminta:** tinjau dokumen ini. Setelah disetujui, tahap
berikutnya adalah membuat implementation plan terpisah; belum ada kode,
dependency, migrasi schema, import data, atau deployment yang dilakukan.
