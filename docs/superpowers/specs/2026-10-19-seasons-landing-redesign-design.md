# Seasons Coffee Malang — Redesign Landing Page (cahaya sebagai sumbu)

Tanggal: 2026-10-19
Status: final untuk eksekusi

## 1. Masalah

Landing page Seasons Coffee Malang sudah dua kali direstyle dan dua-duanya ditolak pemilik karena terasa "flop" dan generik.

| Percobaan | Arah | Sebab ditolak |
|---|---|---|
| 1 | Handmade ala Kopi Tuku: doodle garis tangan, washi tape, stiker, polaroid, font Caveat | Meniru karakter brand lain. Doodle + tape + stiker sudah jadi default kafe indie, jadi justru terasa paling umum |
| 2 | Editorial monokrom ala referensi Dribbble: font pixel, hairline 1px, sprite glitch | Bertabrakan dengan janji brand "homey". Dingin, teknologi, dan tidak ada manusia di dalamnya |

Diagnosis bersama: dua arah itu mengambil gaya dari luar sebagai kostum, bukan menurunkannya dari karakter Seasons. Riset pendukung menyimpulkan hal serupa — animasi, busur suasana, atau filter apa pun hanya membingkai; yang membuat halaman melekat adalah foto milik sendiri, dokumen nyata, dan detail operasional yang spesifik.

## 2. Tujuan & kriteria sukses

- Rasa: hangat, akrab, terasa ada orang di belakangnya. Nyaman untuk nugas, nongkrong, dan ngedate.
- Anti-generik: bahan berasal dari Seasons sendiri (cahaya, dokumen, tempat), bukan dari tren desain.
- Utilitas tidak dikorbankan: jam buka, menu, harga, alamat, dan CTA selalu terlihat di setiap fase halaman.
- Kontras terukur, bukan dikira-kira.
- Tidak ada jank saat scroll, dan aman untuk `prefers-reduced-motion`.
- Fakta tidak berubah: Jl. Srikaya No. 5 Bareng/Klojen, jam 10.00–01.00 WIB, 47 item menu, `@seasonsmalang`, tautan GrabFood & Maps.

## 3. Arah yang dipilih

**Cahaya sebagai sumbu halaman.** Scroll dipetakan ke jam operasional nyata 10.00 → 01.00, dan halaman benar-benar bergeser dari terang ke gelap-hangat.

Tiga lapisan tambahan yang dipakai secukupnya:

1. **Ephemera asli ("buku tamu")** — struk, nota, papan tulis shift. Maksimal 2–3 titik. Benda nyata dari kafe ini, bukan ornamen tempelan.
2. **Cerita tempat** — satu blok tentang Bareng/Klojen dan asal nama Seasons.
3. **Busur waktu sebagai penanda mode** — nugas (cahaya siang), ngedate (senja), nongkrong (malam).

Yang sengaja ditolak dan tidak boleh muncul: doodle/blob/beige + Playfair + Inter, font pixel dan monospace sebagai display, glassmorphism, blob gradient ungu, grain sebagai filter tempelan, riso sebagai effect pack, ornamen budaya generik (batik/wayang, "cita rasa Nusantara"), mockup struk hasil template, tape/stempel tanpa fungsi, kursor kustom, dan audio autoplay.

## 4. Struktur halaman

| # | Seksi | Jam | Fase cahaya | Isi |
|---|---|---|---|---|
| 1 | Pintu | 10.00 | Paling terang | Nama brand, "buka tiap hari 10.00–01.00", foto interior siang bercahaya jendela |
| 2 | Rumah ini | siang | Terang | Tentang tempat: nugas, WFC, indoor smoking area, Kosu. Blok cerita Bareng/Klojen |
| 3 | Menu | siang–sore | Tetap terang | 47 item seperti halaman buku pesanan: nomor item, garis tabel, harga rata kanan |
| 4 | Lampu dinyalakan | 17.30–18.30 | Senja | Satu seksi yang di-*pin*. Lampu menyala bertahap, latar menghangat. Titik masuk "ngedate" |
| 5 | Malam | 19.00–23.00 | Gelap-hangat | Foto malam, meja ramai. Packshot yang tampil di sini ditaruh di panel terang |
| 6 | Suara tamu | 23.00–00.30 | Gelap-hangat | Ulasan + 2–3 detail jujur (struk, nota, papan shift) |
| 7 | Lokasi & jam | 00.30–01.00 | Gelap | Peta, alamat, eksterior dari jalan, "buka sampai 01.00" |
| 8 | Mampir | 01.00 | Gelap, lampu masih nyala | CTA + footer: Instagram, GrabFood, Maps |

## 5. Sistem visual

Basis palette Seasons dipertahankan, perannya mengikuti cahaya. Semua nilai di bawah sudah diukur (rasio kontras dihitung, bukan diperkirakan).

**Fase 1 · PINTU (siang)**

| Peran | Hex | OKLCH | Kontras |
|---|---|---|---|
| permukaan | `#FBF7F0` | `oklch(97.7% 0.010 82)` | — |
| kartu / cream | `#F1E7DA` | `oklch(93.2% 0.020 75)` | — |
| garis | `#DCD0BE` | `oklch(86.2% 0.028 78)` | 1.4:1 (grafis saja) |
| teks utama | `#023232` | `oklch(28.8% 0.048 195)` | 13.1:1 · 11.4:1 di kartu |
| teks kecil | `#4A6560` | `oklch(48.4% 0.033 182)` | 5.9:1 · 5.2:1 di kartu |
| aksen | `#94472A` | `oklch(49.0% 0.112 41)` | 6.2:1 |

Terra `#C58D7D` apa adanya hanya 2.1:1 di atas paper — boleh untuk bidang dan garis, **tidak boleh untuk teks**. Versi teksnya `#94472A`.

**Fase 2 · SENJA (17.30–18.30)**

| Peran | Hex | OKLCH | Kontras |
|---|---|---|---|
| permukaan | `#F3DFC4` | `oklch(91.3% 0.042 75)` | — |
| permukaan-2 | `#E8CDA6` | `oklch(86.1% 0.060 77)` | — |
| garis | `#D3B58E` | `oklch(79.0% 0.063 74)` | — |
| teks utama | `#0E2A25` | `oklch(26.2% 0.035 180)` | 11.7:1 · 10.0:1 di permukaan-2 |
| teks kecil | `#5C4A38` | `oklch(42.3% 0.037 67)` | 6.5:1 · 5.5:1 di permukaan-2 |
| aksen | `#9C421D` | `oklch(49.3% 0.130 41)` | 5.0:1 |
| kertas panel | `#FFF6E8` | `oklch(97.6% 0.021 79)` | teks kecil `#4A6560` 5.9:1 |

**Fase 3 · MALAM (23.00–01.00)**

| Peran | Hex | OKLCH | Kontras |
|---|---|---|---|
| permukaan | `#07211F` | `oklch(22.7% 0.032 188)` | — |
| permukaan-2 | `#0D2B28` | `oklch(26.5% 0.036 186)` | — |
| garis | `#23423C` | `oklch(35.3% 0.039 180)` | 1.5:1 (grafis) |
| teks utama | `#ECE4DB` | `oklch(92.3% 0.015 71)` | 13.4:1 · 12.0:1 di permukaan-2 |
| teks kecil | `#B3ADA1` | `oklch(74.9% 0.018 85)` | 7.5:1 · 6.8:1 |
| aksen lampu | `#E9B378` | `oklch(80.3% 0.098 68)` | 9.0:1 |
| kertas panel menu | `#FBF7F0` + ink `#023232` | — | 13.1:1 · teks kecil 5.9:1 |

Inti pergeserannya: cream `#ECE4DB` dan ink `#023232` bertukar peran sebagai teks antara fase siang dan malam. Panel kertas (`#FBF7F0` + `#023232`) menjaga menu stabil 12–13:1 di ketiga fase.

**Tipografi**

- **Newsreader** — judul, nama brand, kutipan buku tamu. Serif humanis dengan optical size; italic-nya sanggup membawa suara pemilik tanpa jatuh ke font script.
- **Hanken Grotesk** — teks isi dan label. Grotesk tenang, sedikit hangat, tidak sekeras Inter.
- **IBM Plex Mono** — hanya nomor item, harga, jam, kode nota, dan label uppercase kecil. Bukan display.

Ukuran: brand `clamp(30px, 3.1vw, 43px)`; judul seksi `clamp(25px, 2.3vw, 33px)`; nama item 17px Newsreader; catatan item 11.6px; teks isi 13.6px; mono 9.5–11px dengan tracking 0.1–0.16em.

**Medium:** fotografi asli sebagai bahan utama. Ephemera asli di 2–3 titik. Tanpa filter grain/riso/halftone sebagai lapisan dekoratif.

## 6. Arsitektur teknis

- Satu nilai `--progress` global (0→1) menggerakkan fase atmosfer, dijalankan GSAP ScrollTrigger dengan `scrub: 1`.
- `pin` hanya di seksi 4 ("Lampu dinyalakan"). Tidak ada pin di tempat lain.
- Satu variabel menggerakkan permukaan, pendar, aksen, dan warna teks. Interpolasi di OKLab supaya warna tidak keruh. Tidak ada cross-fade antar foto, tidak ada preloader, tidak ada pergantian opacity antar fase.
- Arah pendar ikut bergerak: siang dari kiri-atas; senja dari kanan-bawah dan lebih pekat; malam mengumpul di tengah-atas seperti satu lampu.
- Reveal per seksi memakai CSS scroll-driven animation `view()` di dalam `@supports ((animation-timeline: scroll()) and (animation-range: 0% 100%))`. Browser tanpa dukungan (Firefox saat ini) melihat konten tampil biasa tanpa animasi.
- Tidak ada scroll hijacking dan tidak ada library smooth-scroll.
- Hanya `opacity` dan `transform` yang dianimasikan. Maksimal 3–4 elemen bergerak bersamaan di mobile; `will-change` hanya pada elemen yang memang bergerak.
- `prefers-reduced-motion: reduce` → animasi atmosfer mati, halaman dikunci di fase senja. Ditambah satu kontrol manual kecil di footer untuk mematikan efek suasana tanpa mengubah setelan OS.
- Perubahan luminance dibuat bertahap sepanjang halaman; busur tidak boleh ditempuh dalam satu-dua layar.
- Slider cahaya dari mockup **bukan** kontrol untuk pengunjung. Di produksi fase ditentukan oleh posisi scroll, dengan tiga momen tetap sebagai acuan.

Struktur berkas yang diusulkan (nama boleh disesuaikan saat eksekusi):

- `lib/lightPhases.ts` — definisi tiga fase: jam, permukaan, permukaan-2, garis, teks utama, teks kecil, aksen, pendar, plus rasio kontrasnya sebagai dokumentasi.
- `lib/photoSlots.ts` — daftar slot foto beserta spesifikasinya.
- `components/DayArc.tsx` — lapisan atmosfer fixed + penggerak `--progress` + pin seksi 4.
- `components/PhotoSlot.tsx` — penanda jujur untuk foto yang belum ada.
- `components/OrderSheet.tsx` — menu bergaya halaman buku pesanan.
- Komponen seksi: pintu, rumah ini, lampu dinyalakan, malam, suara tamu, lokasi, mampir.
- Dibuang: `components/Ornaments.tsx`, `components/PixelIcons.tsx`, dan sisa bahasa visual pixel/glitch.

Catatan teknis dari mockup yang wajib dijaga: jangan menetapkan atribut `height` pada `<img>` yang memakai `aspect-ratio` — pada mockup ini membuat foto melar jadi 393×1500 dan terlihat kosong. Pakai `height: auto`.

## 7. Aksesibilitas & guardrail

- Teks utama dan teks kecil ≥ 4.5:1 di tiap fase; elemen non-teks ≥ 3:1.
- **Aturan struktural: semua teks punya alas kertas.** Di zona transisi 17.43–19.04 tidak ada satu pun warna teks yang aman di atas permukaan telanjang. Label tanpa alas hanya boleh di fase siang.
- Focus state terlihat di latar terang maupun gelap.
- Jam buka, menu, harga, alamat, dan CTA selalu terlihat di setiap fase dan tidak pernah bergantung pada animasi.
- Animasi reveal bersifat dekoratif: tanpa JS atau dengan reduced motion, semua konten tetap tampil.
- Tidak ada konten yang hanya muncul pada fase tertentu.

## 8. Foto

Busur ini butuh bahan yang belum ada. Semua 64 foto yang tersedia adalah packshot studio latar krem tanpa suasana, tanpa manusia, dan tanpa nuansa malam; rentang kecerahan 164–205 dari 255.

Sembilan slot yang perlu diisi pemilik:

1. **Pintu depan + papan nama** — dari seberang jalan, 09.30–10.30, cahaya dari timur, vertikal.
2. **Interior siang bercahaya jendela** — kamera di barisan meja, 11.00–13.00, jendela sebagai sumber utama, langit-langit dibiarkan agak gelap supaya arah cahaya terbaca.
3. **Bar espresso, orang bekerja** — 15.00–16.00, cahaya samping, tangan boleh masuk frame, wajah tidak wajib.
4. **Senja: jendela + lampu pertama dalam satu bingkai** — ±17.45, white balance 4300K, jangan dihangatkan lagi saat editing.
5. **Detail lampu menyala** — 18.00–18.30, latar gelap, tanpa orang.
6. **Interior malam, hanya lampu meja** — 23.00–00.00, lampu langit-langit mati, ISO tinggi atau tripod, keramaian justru bagus.
7. **Meja kerja malam** — ±23.30, laptop, gelas, kabel. Foto yang menjawab "nugas sampai jam berapa".
8. **Ephemera asli** — scan nota pelanggan sungguhan, papan tulis menu, tiket pesanan. Difoto tegak lurus, tanpa properti tambahan.
9. **Patokan Kepundung & jalan Srikaya** — 16.30, sudut mata pejalan kaki, dari pertigaan menuju pintu.

Rasio: 4:5 vertikal untuk foto di dalam frame, 3:2 untuk blok cerita. Slot 1–7 sebaiknya pakai kamera (tripod, ISO tinggi, hindari flash keras); slot 8 boleh scan atau HP.

Sebelum foto tersedia, slot diisi `PhotoSlot`: rangka dengan label slot dan arah cahaya yang diminta. Dilarang mengisi dengan foto stok. Menu dan produk tetap memakai packshot krem yang ada — itu memang pas di fase terang. Slot yang tidak punya foto boleh juga diisi komposisi tipografis (kutipan, jam, fakta tempat) supaya halaman tetap terbaca utuh.

**Keputusan 2026-10-19: generate gambar dengan AI ditolak.** Alasannya tiga. Satu, tidak ada tool image-gen yang terpasang di lingkungan ini. Dua, fal.ai berbayar per gambar. Tiga, jalur gratis yang tersedia (Pollinations) tidak bisa diandalkan — dari tujuh percobaan hanya dua yang lolos, sisanya ditolak karena pembatasan pemakaian anonim. Di luar soal biaya, foto AI bertabrakan dengan dasar arah ini: konsepnya bertumpu pada bukti milik Seasons sendiri, sementara menampilkan interior, orang, atau patokan jalan yang tidak nyata berisiko menyesatkan pengunjung. Karena itu slot tetap diisi `PhotoSlot` sampai foto asli ada.

## 9. Verifikasi

- `cd frontend && npm run build` sukses tanpa error.
- Tidak ada scroll horizontal di 375, 768, 1024, dan 1440.
- Rasio kontras tiap fase sesuai tabel di bagian 5.
- Reduced motion: halaman terkunci di fase senja, semua konten terlihat.
- Diuji di perangkat mobile nyata karena momentum scroll bisa melewati seluruh rentang animasi dalam satu gesture.
- Tanpa error console.
- Fakta kunci dicek ulang setelah perubahan: alamat, jam, 47 item, harga, handle Instagram.

## 10. Non-goals

- Landing page tetap statis; belum mengonsumsi API backend Go.
- Tidak menyentuh `backend/` maupun `assets/`.
- Tidak menambah nomor WhatsApp atau kanal kontak yang tidak ada sumbernya. CTA tetap Instagram DM, GrabFood, dan Google Maps.
- Tidak mengubah fakta atau harga menu.

## 11. Item terbuka

- **"Jam dapur terakhir"** — belum ada konfirmasi pemilik. Jangan diisi sampai dipastikan.
- **Blok cerita Bareng/Klojen** — bahan belum ada (sejak tahun berapa, siapa yang membuka, mengapa Bareng). Kalau tetap kosong saat produksi, lebih baik bloknya dihapus daripada diisi bahasa pemasaran.
- **Scan nota / halaman buku tamu** — belum ada. Fallback yang masih jujur: foto papan tulis menu yang ditulis tangan di lokasi. Ini juga menghindari kebutuhan izin pelanggan.
- **Verifikasi alamat** — **terjawab 2026-10-19.** Riset awal sempat ambigu (Srikaya vs Merapi); pemilik memastikan **Jl. Srikaya No. 5**, bukan Merapi. Nilai di `lib/menu.ts` tetap dipakai apa adanya.
- **Colokan listrik** — **terjawab 2026-10-19.** Pemilik memastikan colokan tersedia dan cukup untuk kerja. Karena itu kalimat "colokan yang cukup buat kerja" di hero dan "colokan tersedia untuk kerja" di seksi malam boleh dipertahankan: keduanya kini punya sumber, bukan asumsi.
- **Area merokok di dalam** — sudah bersumber sejak awal, dari kutipan review pelanggan di `lib/menu.ts:310` ("Hidden gem dengan indoor smoking area"). Tidak perlu konfirmasi tambahan.
