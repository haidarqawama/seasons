/**
 * Sembilan slot foto dari spec bagian 8.
 *
 * Halaman ini tidak boleh diisi foto stok. Selama foto asli belum ada, tiap
 * slot berdiri sebagai `PhotoSlot`: rangka jujur berisi apa yang perlu difoto,
 * kapan, dan dari arah mana cahayanya. Menu dan produk tetap memakai packshot
 * krem yang sudah ada — itu memang pas di fase terang.
 */

export type PhotoSlotId =
  | "pintu"
  | "interior-siang"
  | "bar-espresso"
  | "senja-jendela"
  | "lampu-detail"
  | "interior-malam"
  | "meja-malam"
  | "ephemera"
  | "patokan";

export type PhotoSlotSpec = {
  id: PhotoSlotId;
  /** nomor slot 1–9 sesuai spec */
  no: number;
  title: string;
  /** arah cahaya singkat, dipakai sebagai label di dalam rangka */
  direction: string;
  /** waktu pengambilan */
  when: string;
  /** dari mana cahaya datang */
  light: string;
  /** rasio yang diminta spec */
  ratio: "4:5" | "3:2";
  /** alat yang dipakai */
  tool: "kamera" | "scan atau HP";
  note: string;
};

export const photoSlots: PhotoSlotSpec[] = [
  {
    id: "pintu",
    no: 1,
    title: "Pintu depan + papan nama",
    direction: "matahari dari timur",
    when: "09.30 – 10.30",
    light: "dari timur, jangan taruh matahari tepat di belakang papan",
    ratio: "4:5",
    tool: "kamera",
    note: "Diambil dari seberang jalan, vertikal. Sekaligus jadi wajah pertama halaman.",
  },
  {
    id: "interior-siang",
    no: 2,
    title: "Interior siang bercahaya jendela",
    direction: "jendela, sumber utama",
    when: "11.00 – 13.00",
    light: "jendela sebagai sumber utama, langit-langit dibiarkan agak gelap supaya arah cahaya terbaca",
    ratio: "4:5",
    tool: "kamera",
    note: "Kamera duduk di barisan meja, bukan berdiri di tengah ruangan.",
  },
  {
    id: "bar-espresso",
    no: 3,
    title: "Bar espresso, orang bekerja",
    direction: "samping, dari jendela",
    when: "15.00 – 16.00",
    light: "cahaya samping dari jendela",
    ratio: "4:5",
    tool: "kamera",
    note: "Tangan barista boleh masuk frame. Wajah tidak wajib.",
  },
  {
    id: "senja-jendela",
    no: 4,
    title: "Senja: jendela + lampu pertama dalam satu bingkai",
    direction: "campuran matahari + lampu",
    when: "±17.45",
    light: "campuran matahari rendah dan lampu dalam; white balance 4300K",
    ratio: "4:5",
    tool: "kamera",
    note: "Jangan dihangatkan lagi saat editing — campurannya yang jadi bahan cerita.",
  },
  {
    id: "lampu-detail",
    no: 5,
    title: "Detail lampu menyala",
    direction: "lampu jadi sumber, latar gelap",
    when: "18.00 – 18.30",
    light: "lampu sebagai sumber utama, latar dibiarkan gelap",
    ratio: "4:5",
    tool: "kamera",
    note: "Satu lampu gantung atau lampu meja. Foto pendek, tanpa orang.",
  },
  {
    id: "interior-malam",
    no: 6,
    title: "Interior malam, hanya lampu meja",
    direction: "lampu meja saja",
    when: "23.00 – 00.00",
    light: "lampu langit-langit mati, hanya lampu meja yang menyala",
    ratio: "3:2",
    tool: "kamera",
    note: "Foto lebar untuk blok cerita malam. Tripod atau ISO tinggi; keramaian justru bagus di frame ini.",
  },
  {
    id: "meja-malam",
    no: 7,
    title: "Meja kerja malam",
    direction: "lampu meja dari samping",
    when: "±23.30",
    light: "satu lampu meja dari samping, sisanya jatuh ke gelap",
    ratio: "4:5",
    tool: "kamera",
    note: "Laptop, gelas, kabel. Foto yang menjawab “nugas sampai jam berapa”.",
  },
  {
    id: "ephemera",
    no: 8,
    title: "Ephemera asli",
    direction: "difoto tegak lurus, tanpa bayangan keras",
    when: "kapan saja, di dalam ruangan",
    light: "difoto tegak lurus, tanpa properti tambahan",
    ratio: "3:2",
    tool: "scan atau HP",
    note: "Scan nota pelanggan sungguhan, papan tulis menu, atau tiket pesanan. Minta izin dulu.",
  },
  {
    id: "patokan",
    no: 9,
    title: "Patokan Kepundung & jalan Srikaya",
    direction: "sore, dari arah pertigaan",
    when: "16.30",
    light: "cahaya sore menjelang turun",
    ratio: "3:2",
    tool: "kamera",
    note: "Sudut mata pejalan kaki, dari pertigaan menuju pintu. Berguna sebagai petunjuk arah.",
  },
];

export const photoSlotById = (id: PhotoSlotId): PhotoSlotSpec => {
  const found = photoSlots.find((slot) => slot.id === id);
  if (!found) throw new Error(`Slot foto tidak dikenal: ${id}`);
  return found;
};
