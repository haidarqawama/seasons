package repository_test

import (
	"context"
	"testing"

	"seasonscoffee/backend/internal/repository"
)

// TestCritiqueCreateAndList memastikan Create mengembalikan id dan List
// mengurutkan kritik terbaru di atas (id menurun) serta menyertakan menu_names.
func TestCritiqueCreateAndList(t *testing.T) {
	conn := migratedTestMariaDB(t)
	ctx := context.Background()
	repo := repository.NewCritiqueRepository(conn)

	// Masukkan kritik dengan variasi menu tunggal dan multi-menu.
	data := []struct {
		name  string
		menus []string
	}{
		{"Satu", []string{"Latte"}},
		{"Dua", []string{"Americano", "Croissant"}},
		{"Tiga", []string{"Matcha", "Waffle", "Latte"}},
	}
	for i, d := range data {
		id, err := repo.Create(ctx, &repository.Critique{
			Name:        d.name,
			VisitedDate: "2026-11-20",
			VisitedTime: "18:30",
			MenuNames:   d.menus,
			Content:     "kritik " + d.name,
		})
		if err != nil {
			t.Fatalf("create #%d: %v", i+1, err)
		}
		if id <= 0 {
			t.Errorf("id #%d = %d, ingin > 0", i+1, id)
		}
	}

	items, err := repo.List(ctx)
	if err != nil {
		t.Fatalf("list: %v", err)
	}
	if len(items) != 3 {
		t.Fatalf("jumlah kritik = %d, ingin 3", len(items))
	}
	// Terbaru dulu: insert terakhir ("Tiga") ada di posisi pertama.
	if items[0].Name != "Tiga" {
		t.Errorf("items[0].Name = %q, ingin Tiga (terbaru di atas)", items[0].Name)
	}
	if len(items[0].MenuNames) != 3 {
		t.Errorf("items[0].MenuNames = %+v, ingin 3 menu", items[0].MenuNames)
	}
	if items[1].Name != "Dua" || len(items[1].MenuNames) != 2 {
		t.Errorf("items[1] = %+v, ingin Dua dengan 2 menu", items[1])
	}
	if items[2].Name != "Satu" || len(items[2].MenuNames) != 1 || items[2].MenuNames[0] != "Latte" {
		t.Errorf("items[2] = %+v, ingin Satu dengan 1 menu (Latte)", items[2])
	}

	for i := 1; i < len(items); i++ {
		if items[i].ID >= items[i-1].ID {
			t.Errorf("urutan tidak menurun: id[%d]=%d >= id[%d]=%d",
				i, items[i].ID, i-1, items[i-1].ID)
		}
	}
	if items[0].CreatedAt.IsZero() {
		t.Error("created_at harus terisi")
	}
}

// TestCritiqueMenuStats memastikan ranking per menu: Menu A (3 kritik) di atas
// Menu B (2 kritik) di atas Menu C (1 kritik), dihitung dari baris pivot critique_menus.
func TestCritiqueMenuStats(t *testing.T) {
	conn := migratedTestMariaDB(t)
	ctx := context.Background()
	repo := repository.NewCritiqueRepository(conn)

	seed := []struct {
		menus   []string
		content string
	}{
		{[]string{"Menu A", "Menu B"}, "kurang panas"},
		{[]string{"Menu A"}, "porsinya kecil"},
		{[]string{"Menu B", "Menu C", "Menu A"}, "pelayanan lama"},
	}
	for i, s := range seed {
		if _, err := repo.Create(ctx, &repository.Critique{
			Name:        "Tamu",
			VisitedDate: "2026-11-20",
			VisitedTime: "12:00",
			MenuNames:   s.menus,
			Content:     s.content,
		}); err != nil {
			t.Fatalf("create #%d: %v", i+1, err)
		}
	}

	stats, err := repo.MenuStats(ctx)
	if err != nil {
		t.Fatalf("menu stats: %v", err)
	}
	want := []repository.MenuStat{
		{MenuName: "Menu A", Count: 3},
		{MenuName: "Menu B", Count: 2},
		{MenuName: "Menu C", Count: 1},
	}
	if len(stats) != len(want) {
		t.Fatalf("jumlah menu = %d, ingin %d: %+v", len(stats), len(want), stats)
	}
	for i, w := range want {
		if stats[i].MenuName != w.MenuName || stats[i].Count != w.Count {
			t.Errorf("stats[%d] = %+v, ingin %+v", i, stats[i], w)
		}
	}
}
