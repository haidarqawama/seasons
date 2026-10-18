package seed

import "seasonscoffee/backend/internal/model"

// Item adalah satu item menu pada data seed.
type Item struct {
	Name        string
	Description string
	Price       int // Rupiah
	Recommended bool
}

// Category adalah satu kategori menu beserta itemnya pada data seed.
type Category struct {
	Name  string
	Slug  string
	Items []Item
}

// GalleryItem adalah satu foto galeri pada data seed.
type GalleryItem struct {
	ImagePath string
	Label     string
}

// Review adalah satu ulasan tamu pada data seed.
type Review struct {
	Author string
	Body   string
	Rating int
	Source string
}

// SiteSettings mengembalikan konten landing page yang sudah terverifikasi.
// Nilai hero_title, hero_subtitle, dan deskripsi disiapkan sebagai awal dan
// boleh diubah lewat dashboard admin.
func SiteSettings() []model.SiteSettingSeed {
	return []model.SiteSettingSeed{
		{Key: "brand_name", Value: "Seasons Coffee Malang"},
		{Key: "tagline", Value: "Whatever the seasons, we create a reason"},
		{Key: "hero_title", Value: "Seasons Coffee Malang"},
		{Key: "hero_subtitle", Value: "Whatever the seasons, we create a reason"},
		{Key: "alamat", Value: "Jl. Srikaya No. 5, RT.01/RW.06, Bareng, Klojen, Kota Malang, Jawa Timur 65116"},
		{Key: "jam_buka", Value: "Setiap hari, 10.00 – 01.00 WIB"},
		{Key: "instagram", Value: "https://www.instagram.com/seasonsmalang"},
		{Key: "grabfood", Value: "https://food.grab.com/id/id/restaurant/restaurant/6-C8C2JUATCXEDGN"},
		{Key: "maps", Value: "https://www.google.com/maps/search/Seasons+Malang"},
		{Key: "deskripsi", Value: "Coffee shop di Bareng, Klojen, Kota Malang. Buka setiap hari 10.00 – 01.00 WIB, dengan menu black series, white series, signature kosu, matcha, mocktail, sampai main meals."},
	}
}

// Categories mengembalikan seluruh kategori menu beserta itemnya.
func Categories() []Category {
	return []Category{
		{
			Name: "Black Series",
			Slug: "black-series",
			Items: []Item{
				{Name: "Gepecano", Description: "Americano + green apple, fruity & segar", Price: 25000, Recommended: true},
				{Name: "Berrycano", Description: "Americano + strawberry puree", Price: 25000, Recommended: true},
				{Name: "Mont Blanc", Description: "Americano + orange + cloud foam", Price: 25000, Recommended: true},
				{Name: "Americano Classic", Price: 20000},
				{Name: "Americano Coconut", Price: 24000},
			},
		},
		{
			Name: "White Series",
			Slug: "white-series",
			Items: []Item{
				{Name: "Ice Latte", Price: 24000},
				{Name: "Ice Cappuccino", Price: 24000},
				{Name: "Dirty Latte", Description: "Oat based, tanpa es", Price: 25000},
			},
		},
		{
			Name: "Chocolate Series",
			Slug: "chocolate-series",
			Items: []Item{
				{Name: "Chocolate", Description: "Oreo crumble", Price: 25000},
				{Name: "Chocolate Hazelnut", Description: "Pistachio", Price: 25000, Recommended: true},
				{Name: "Chocolate Banana Mint", Price: 25000},
			},
		},
		{
			Name: "Signature (Kosu)",
			Slug: "signature",
			Items: []Item{
				{Name: "Kosu OG", Description: "Es kopi susu based aren", Price: 24000, Recommended: true},
				{Name: "Kosu Awan Keju", Description: "Foam keju", Price: 25000, Recommended: true},
				{Name: "Kosu Plant Based", Description: "Oat based", Price: 26000},
				{Name: "Earl Grey Milk Tea", Price: 24000},
			},
		},
		{
			Name: "Matcha Series",
			Slug: "matcha-series",
			Items: []Item{
				{Name: "Matcha Cloud Berry", Price: 27000},
				{Name: "Earthy Matcha", Description: "Bunga telang", Price: 28000, Recommended: true},
				{Name: "Matcha Coconut", Price: 27000, Recommended: true},
			},
		},
		{
			Name: "Hot Collection",
			Slug: "hot-collection",
			Items: []Item{
				{Name: "Hot Americano", Price: 20000},
				{Name: "Hot Magic", Price: 24000},
				{Name: "Hot Cappuccino", Price: 24000},
				{Name: "Hot Chocolate", Price: 25000},
				{Name: "Earthy Hot Matcha", Price: 28000},
			},
		},
		{
			Name: "Mocktail Series",
			Slug: "mocktail-series",
			Items: []Item{
				{Name: "Rona Muda", Description: "Yoghurt berry", Price: 28000, Recommended: true},
				{Name: "Jam 5 Sore", Description: "Rempah", Price: 27000, Recommended: true},
				{Name: "Usai Hujan", Description: "Black tea floral", Price: 27000},
				{Name: "Mawar Gugur", Description: "Rose", Price: 28000},
			},
		},
		{
			Name: "Snacks & Light Meals",
			Slug: "snacks-light-meals",
			Items: []Item{
				{Name: "French Fries Cheese Sauce", Price: 27000},
				{Name: "Mushroom Crispy", Price: 24000},
				{Name: "Onion Ring", Price: 24000},
				{Name: "Mix Platter", Price: 34000},
				{Name: "Tahu Cabe Garam", Price: 24000},
				{Name: "Cookies n Cream Lava Toast", Price: 29000},
			},
		},
		{
			Name: "Pizza Series",
			Slug: "pizza-series",
			Items: []Item{
				{Name: "Cheesy Pizza", Price: 47000},
				{Name: "Beef Supreme Pizza", Price: 50000},
				{Name: "Corn & Mushroom Pizza", Price: 47000},
			},
		},
		{
			Name: "Main Meals",
			Slug: "main-meals",
			Items: []Item{
				{Name: "Chicken Pop Sambal Matah", Price: 28000},
				{Name: "Chicken Katsudon", Price: 31000},
				{Name: "Chicken Teriyaki", Price: 29000},
				{Name: "Beef Gyudon", Price: 33000},
				{Name: "Japanese Katsu Curry", Price: 35000},
				{Name: "Salted Egg Chicken Rice", Price: 35000, Recommended: true},
				{Name: "Nasi Goreng Jawa", Price: 28000},
				{Name: "Mie Goreng Jawa", Price: 30000, Recommended: true},
			},
		},
		{
			Name: "Pasta Series",
			Slug: "pasta-series",
			Items: []Item{
				{Name: "Spaghetti Carbonara", Price: 30000},
				{Name: "Spaghetti Bolognese", Price: 30000},
				{Name: "Spaghetti Aglio Olio", Price: 30000},
			},
		},
	}
}

// Gallery mengembalikan foto galeri awal. Dibiarkan kosong karena path gambar
// final belum ditetapkan; foto ditambahkan lewat dashboard admin.
func Gallery() []GalleryItem {
	return nil
}

// Reviews mengembalikan ulasan tamu awal.
func Reviews() []Review {
	return []Review{
		{
			Author: "Tamu Google",
			Body:   "Gepecano-nya enak, tempatnya nyaman dan friendly. Playlist-nya bikin betah.",
			Rating: 5,
			Source: "Google",
		},
		{
			Author: "Tamu Google",
			Body:   "Spaghetti carbonara rich and creamy, harga normal untuk cafe di Malang.",
			Rating: 5,
			Source: "Google",
		},
	}
}
