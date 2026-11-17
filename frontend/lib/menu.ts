export type MenuItem = {
  name: string;
  price: number;
  note?: string;
  best?: boolean;
};

export type MenuGroup = {
  label: string;
  items: MenuItem[];
};

export type MenuTab = {
  id: string;
  label: string;
  groups: MenuGroup[];
};

export const rupiah = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;

export const cafe = {
  name: "Seasons Coffee Malang",
  instagram: "https://www.instagram.com/seasonsmalang",
  instagramHandle: "@seasonsmalang",
  grabfood:
    "https://food.grab.com/id/id/restaurant/restaurant/6-C8C2JUATCXEDGN",
  maps: "https://www.google.com/maps/search/Seasons+Malang",
  addressLines: [
    "Jl. Srikaya No. 5, RT.01/RW.06",
    "Bareng, Klojen, Kota Malang",
    "Jawa Timur 65116",
  ],
  landmark: "Patokan: Kepundung",
  hours: "Setiap hari, 10.00 – 01.00 WIB",
  tagline: "Whatever the seasons, we create a reason",
};

const blackSeries: MenuGroup = {
  label: "Black Series",
  items: [
    { name: "Gepecano", price: 25000, note: "Americano + green apple", best: true },
    { name: "Berrycano", price: 25000, note: "Strawberry puree", best: true },
    { name: "Mont Blanc", price: 25000, note: "Orange + cloud foam", best: true },
    { name: "Americano Classic", price: 20000 },
    { name: "Americano Coconut", price: 24000 },
  ],
};

const whiteSeries: MenuGroup = {
  label: "White",
  items: [
    { name: "Ice Latte", price: 24000 },
    { name: "Ice Cappuccino", price: 24000 },
    { name: "Dirty Latte", price: 25000, note: "Oat, tanpa es" },
  ],
};

const chocolateSeries: MenuGroup = {
  label: "Chocolate",
  items: [
    { name: "Chocolate", price: 25000, note: "Oreo crumble" },
    { name: "Chocolate Hazelnut", price: 25000, note: "Pistachio", best: true },
    { name: "Chocolate Banana Mint", price: 25000 },
  ],
};

const kosuSeries: MenuGroup = {
  label: "Signature Kosu",
  items: [
    { name: "Kosu OG", price: 24000, note: "Es kopi susu, base aren", best: true },
    { name: "Kosu Awan Keju", price: 25000, note: "Foam keju", best: true },
    { name: "Kosu Plant Based", price: 26000, note: "Oat" },
    { name: "Earl Grey Milk Tea", price: 24000 },
  ],
};

const matchaSeries: MenuGroup = {
  label: "Matcha",
  items: [
    { name: "Matcha Cloud Berry", price: 27000 },
    { name: "Earthy Matcha", price: 28000, note: "Bunga telang", best: true },
    { name: "Matcha Coconut", price: 27000, best: true },
  ],
};

const hotSeries: MenuGroup = {
  label: "Hot",
  items: [
    { name: "Hot Americano", price: 20000 },
    { name: "Hot Magic", price: 24000 },
    { name: "Hot Cappuccino", price: 24000 },
    { name: "Hot Chocolate", price: 25000 },
  ],
};

const hotMatchaGroup: MenuGroup = {
  label: "Hot",
  items: [{ name: "Earthy Hot Matcha", price: 28000, note: "Bunga telang" }],
};

const mocktailSeries: MenuGroup = {
  label: "Mocktail",
  items: [
    { name: "Rona Muda", price: 28000, note: "Yoghurt berry", best: true },
    { name: "Jam 5 Sore", price: 27000, note: "Rempah", best: true },
    { name: "Usai Hujan", price: 27000, note: "Black tea floral" },
    { name: "Mawar Gugur", price: 28000, note: "Rose" },
  ],
};

const snacksSeries: MenuGroup = {
  label: "Snacks",
  items: [
    { name: "French Fries Cheese", price: 27000 },
    { name: "Mushroom Crispy", price: 24000 },
    { name: "Onion Ring", price: 24000 },
    { name: "Mix Platter", price: 34000 },
    { name: "Tahu Cabe Garam", price: 24000 },
    { name: "Cookies n Cream Lava Toast", price: 29000 },
  ],
};

const pizzaSeries: MenuGroup = {
  label: "Pizza",
  items: [
    { name: "Cheesy", price: 47000 },
    { name: "Beef Supreme", price: 50000 },
    { name: "Corn & Mushroom", price: 47000 },
  ],
};

const mainSeries: MenuGroup = {
  label: "Main",
  items: [
    { name: "Chicken Pop Sambal Matah", price: 28000 },
    { name: "Chicken Katsudon", price: 31000 },
    { name: "Beef Gyudon", price: 33000 },
    { name: "Japanese Katsu Curry", price: 35000 },
    { name: "Salted Egg Chicken Rice", price: 35000, best: true },
    { name: "Nasi Goreng Jawa", price: 28000 },
    { name: "Mie Goreng Jawa", price: 30000, best: true },
  ],
};

const pastaSeries: MenuGroup = {
  label: "Pasta",
  items: [
    { name: "Spaghetti Carbonara", price: 30000, note: "Rich and creamy" },
    { name: "Bolognese", price: 30000 },
    { name: "Aglio Olio", price: 30000 },
  ],
};

export const menuTabs: MenuTab[] = [
  {
    id: "kopi",
    label: "Coffee",
    groups: [blackSeries, whiteSeries, kosuSeries, hotSeries],
  },
  {
    id: "matcha-cokelat",
    label: "Matcha & Chocolate",
    groups: [matchaSeries, chocolateSeries, hotMatchaGroup],
  },
  {
    id: "mocktail",
    label: "Mocktail",
    groups: [mocktailSeries],
  },
  {
    id: "makanan",
    label: "Foods",
    groups: [snacksSeries, pizzaSeries, mainSeries, pastaSeries],
  },
];

export const priceRange = {
  drinks: "Minuman Rp 20.000 – 28.000",
  food: "Makanan Rp 24.000 – 50.000",
  breakfast: "Paket breakfast Rp 25.000 – 35.000",
};

export type SignatureCard = {
  name: string;
  priceLabel: string;
  note: string;
  image: string;
  alt: string;
  best?: boolean;
};

export const signatureCards: SignatureCard[] = [
  {
    name: "Kosu OG",
    priceLabel: rupiah(24000),
    note: "Es kopi susu base aren — andalan rumah yang paling sering dipesan.",
    image: "/menu/kosu-og.jpg",
    alt: "Segelas Kosu OG, es kopi susu dengan lapisan aren di gelas kaca",
    best: true,
  },
  {
    name: "Gepecano",
    priceLabel: rupiah(25000),
    note: "Americano dingin, ada sentuhan green apple yang segar.",
    image: "/menu/gepecano.jpg",
    alt: "Segelas Gepecano, es kopi hitam dengan es batu di gelas kaca",
    best: true,
  },
  {
    name: "Rona Muda",
    priceLabel: rupiah(28000),
    note: "Mocktail yoghurt berry. Merah muda, asam manis, ringan.",
    image: "/menu/rona-muda.jpg",
    alt: "Segelas Rona Muda, mocktail yoghurt berwarna merah muda",
    best: true,
  },
  {
    name: "Chocolate Series",
    priceLabel: `Mulai ${rupiah(25000)}`,
    note: "Mau yang klasik pakai oreo crumble, atau hazelnut pistachio.",
    image: "/menu/chocolate-series.jpg",
    alt: "Segelas minuman cokelat dengan taburan di atasnya",
  },
  {
    name: "Pasta Series",
    priceLabel: `Mulai ${rupiah(30000)}`,
    note: "Carbonara rich and creamy, ada bolognese dan aglio olio.",
    image: "/menu/pasta-series.jpg",
    alt: "Sepiring spaghetti dengan saus dan keju parut",
  },
  {
    name: "Pizza Series",
    priceLabel: `Mulai ${rupiah(47000)}`,
    note: "Tipis, tepi renyah. Dari cheesy sampai beef supreme.",
    image: "/menu/pizza-series.jpg",
    alt: "Satu loyang pizza bulat di atas papan kayu",
  },
];

export type GalleryShot = {
  image: string;
  alt: string;
  badge: string;
  tall?: boolean;
};

export const galleryShots: GalleryShot[] = [
  {
    image: "/gallery/coffee-trio.jpg",
    alt: "Tiga gelas kopi susu berdampingan di atas meja studio",
    badge: "Coffee",
  },
  {
    image: "/gallery/rice-bowls.jpg",
    alt: "Lima mangkuk nasi dengan berbagai lauk tersusun rapi",
    badge: "Food",
    tall: true,
  },
  {
    image: "/gallery/croissants.jpg",
    alt: "Tumpukan tiga croissant dengan warna kulit berbeda",
    badge: "Pastry",
  },
  {
    image: "/gallery/chocolate-trio.jpg",
    alt: "Tiga gelas minuman cokelat dengan topping berbeda",
    badge: "Chocolate",
    tall: true,
  },
  {
    image: "/gallery/coffee-flatlay.jpg",
    alt: "Beberapa cangkir kopi dari sudut atas dengan latte art",
    badge: "Coffee",
  },
  {
    image: "/gallery/mix-platter.jpg",
    alt: "Platter gorengan dengan kentang dan saus tomat",
    badge: "Food",
  },
  {
    image: "/gallery/breakfast-set.jpg",
    alt: "Set sarapan: minuman, toast, dan semangkuk nasi",
    badge: "Breakfast",
  },
  {
    image: "/gallery/cloud-foam.jpg",
    alt: "Es kopi dengan foam tebal dan irisan jeruk di atasnya",
    badge: "Coffee",
    tall: true,
  },
  {
    image: "/gallery/lava-toast.jpg",
    alt: "Sepotong toast dengan lelehan cokelat di atas piring",
    badge: "Food",
  },
];

export const reviews = [
  {
    quote:
      "Gepecano enak, tempatnya nyaman dan friendly. Balik lagi kalau ke Malang.",
    meta: "Ulasan pelanggan · Kopi",
  },
  {
    quote:
      "Spaghetti carbonara rich and creamy, harga normal untuk cafe Malang.",
    meta: "Ulasan pelanggan · Makanan",
  },
  {
    quote: "Hidden gem dengan indoor smoking area. Jarang ada di Malang.",
    meta: "Ulasan pelanggan · Suasana",
  },
];
