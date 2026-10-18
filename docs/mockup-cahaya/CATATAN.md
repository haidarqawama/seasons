# Arah Seasons — catatan mockup

Mockup arah visual (bukan halaman produksi). Tiga fase cahaya dari jam buka nyata
10.00 → 01.00, plus satu blok cerita tempat dan daftar slot foto.

## Cara membuka

```bash
cd /tmp/opencode/arah-seasons
python3 -m http.server 8088
# lalu buka http://localhost:8088/
```

Tekan Ctrl+C untuk mematikan server. Font diambil dari Google Fonts, jadi butuh internet.

## Struktur

| Berkas | Isi |
| --- | --- |
| `index.html` | tiga frame + jalur cahaya + blok cerita + daftar slot foto |
| `mockup.css` | palet tiga fase, tipografi, komposisi |
| `mockup.js` | jalur cahaya (slider jam), lerp warna OKLab, penghitung kontras live |
| `photos/` | salinan foto produk dari `frontend/public/` |
| `_cek/` | bukti hitungan kontras (`contrast.py`), uji logika (`_test.js`), screenshot |

## Palet final

Basis klien tetap dipakai: ink `#023232`, cream `#ECE4DB`, terra `#C58D7D`, sage `#CAC0A1`, paper `#FBF7F0`.
Fase senja dan malam diturunkan/digeser dari basis ini.

### Fase 1 · PINTU (siang)

| Peran | Hex | OKLCH | Kontras |
| --- | --- | --- | --- |
| permukaan | `#FBF7F0` | `oklch(97.7% 0.010 82)` | — |
| kartu / cream | `#F1E7DA` | `oklch(93.2% 0.020 75)` | — |
| garis | `#DCD0BE` | `oklch(86.2% 0.028 78)` | 1.4:1 (grafis) |
| teks utama | `#023232` | `oklch(28.8% 0.048 195)` | 13.1:1 di permukaan · 11.4:1 di kartu |
| teks kecil | `#4A6560` | `oklch(48.4% 0.033 182)` | 5.9:1 di permukaan · 5.2:1 di kartu |
| aksen | `#94472A` | `oklch(49.0% 0.112 41)` | 6.2:1 (terra `#C58D7D` digelapkan; terra aslinya hanya 2.1:1 → jangan untuk teks) |

### Fase 2 · SENJA (17.30–18.30)

| Peran | Hex | OKLCH | Kontras |
| --- | --- | --- | --- |
| permukaan | `#F3DFC4` | `oklch(91.3% 0.042 75)` | — |
| permukaan-2 | `#E8CDA6` | `oklch(86.1% 0.060 77)` | — |
| garis | `#D3B58E` | `oklch(79.0% 0.063 74)` | — |
| teks utama | `#0E2A25` | `oklch(26.2% 0.035 180)` | 11.7:1 di permukaan · 10.0:1 di permukaan-2 |
| teks kecil | `#5C4A38` | `oklch(42.3% 0.037 67)` | 6.5:1 di permukaan · 5.5:1 di permukaan-2 |
| aksen | `#9C421D` | `oklch(49.3% 0.130 41)` | 5.0:1 di permukaan · 4.7:1 di kotak slot |
| kertas panel | `#FFF6E8` | `oklch(97.6% 0.021 79)` | teks `#4A6560` 5.9:1 |

### Fase 3 · MALAM (23.00–01.00)

| Peran | Hex | OKLCH | Kontras |
| --- | --- | --- | --- |
| permukaan | `#07211F` | `oklch(22.7% 0.032 188)` | — |
| permukaan-2 | `#0D2B28` | `oklch(26.5% 0.036 186)` | — |
| garis | `#23423C` | `oklch(35.3% 0.039 180)` | 1.5:1 (grafis saja) |
| teks utama | `#ECE4DB` | `oklch(92.3% 0.015 71)` | 13.4:1 di permukaan · 12.0:1 di permukaan-2 |
| teks kecil | `#B3ADA1` | `oklch(74.9% 0.018 85)` | 7.5:1 di permukaan · 6.8:1 di permukaan-2 |
| aksen lampu | `#E9B378` | `oklch(80.3% 0.098 68)` | 9.0:1 di permukaan |
| kertas panel menu | `#FBF7F0` + ink `#023232` | — | 13.1:1 · teks kecil `#4A6560` 5.9:1 |

Catatan: `#ECE4DB` (cream basis) dan `#023232` (ink basis) bertukar peran sebagai teks di fase malam — itu inti pergeseran cahaya.

## Tipografi

- **Newsreader** (300–600, termasuk italic) — judul, nama brand, kutipan buku tamu. Serif humanis dengan optical size; italic-nya menyimpan jejak tulisan tangan, jadi bisa jadi suara pemilik tanpa font script.
- **Hanken Grotesk** (300–600) — teks isi, catatan, label antarmuka. Grotesk tenang, tidak sekeras Inter.
- **IBM Plex Mono** (400–500) — hanya nomor item, harga, jam, kode nota, label kecil uppercase. Tidak dipakai sebagai display.

Ukuran: judul brand `clamp(30px, 3.1vw, 43px)`; judul frame `clamp(25px, 2.3vw, 33px)`; nama item menu 17px (Newsreader); catatan item 11.6px; teks isi 13.6px; mono label 9.5–11px dengan tracking `.1em`–`.16em`.

## Keputusan visual

1. **Keterbacaan di malam** — teks tidak pernah menempel pada permukaan yang bergerak. Menu, harga, dan CTA selalu duduk di kartu kertas (`#FBF7F0` + ink) dengan kontras 13.1:1. Permukaan malam hanya menjadi latar dan pendar.
2. **Pergeseran cahaya** — satu variabel `t` menggerakkan permukaan, pendar, aksen, dan warna teks; interpolasi di OKLab (bukan sRGB) supaya tidak keruh. Tidak ada ganti foto, tidak ada preloader, tidak ada kedipan opacity. Slider jam memakai transisi 180ms per langkah.
3. **Ephemera buku tamu, tiga titik** — (a) halaman pesanan dengan nomor item dan leader dots di frame siang, (b) contoh format nota di frame senja (nomor item dan harga diambil apa adanya dari `lib/menu.ts`: Gepecano 25.000 + French Fries Cheese 27.000 = 52.000), (c) kutipan ulasan pelanggan apa adanya di frame malam, plus slot untuk scan halaman buku tamu bertulisan tangan. Tidak ada selotip, stempel, atau rotasi.
4. **Papan mockup tetap terang** sementara isi frame bergerak ke malam. Papan berperan sebagai meja pamer kertas; cahaya berada di dalam isi, bukan di bingkai.

## Yang perlu difoto

Sembilan slot, lihat bagian "Yang masih perlu difoto" di halaman mockup. Ringkasnya: pintu+papan nama (09.30–10.30, cahaya timur), interior siang jendela (11.00–13.00), bar espresso (15.00), senja jendela+lampu pertama (17.45, WB 4300K), detail lampu (18.15), interior malam lampu meja saja (23.00), meja kerja malam (23.30), ephemera asli (scan nota, papan tulis), patokan Kepundung + jalan Srikaya (16.30).

## Keraguan

Lihat laporan; yang paling perlu diawasi: tiga frame bertumpuk berdampingan bisa terasa seperti katalog template kalau foto suasana tidak segera masuk, dan slider cahaya bisa jadi gimmick kalau tidak dipakai di halaman produksi.
