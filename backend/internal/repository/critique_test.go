package repository_test

import (
	"context"
	"testing"

	"seasonscoffee/backend/internal/repository"
)

// TestCritiqueCreateAndList memastikan Create mengembalikan id dan List
// mengurutkan kritik terbaru di atas (id menurun).
func TestCritiqueCreateAndList(t *testing.T) {
	conn := migratedTestMariaDB(t)
	ctx := context.Background()
	repo := repository.NewCritiqueRepository(conn)

	for i, name := range []string{"Satu", "Dua", "Tiga"} {
		id, err := repo.Create(ctx, &repository.Critique{
			Name:        name,
			VisitedDate: "2026-11-20",
			VisitedTime: "18:30",
			MenuName:    "Latte",
			Content:     "kritik " + name,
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

// TestCritiqueMenuStats memastikan ranking per menu: A (2 kritik) di atas
// B (1 kritik).
func TestCritiqueMenuStats(t *testing.T) {
	conn := migratedTestMariaDB(t)
	ctx := context.Background()
	repo := repository.NewCritiqueRepository(conn)

	seed := []struct{ menu, content string }{
		{"Menu A", "kurang panas"},
		{"Menu B", "terlalu manis"},
		{"Menu A", "porsinya kecil"},
	}
	for i, s := range seed {
		if _, err := repo.Create(ctx, &repository.Critique{
			Name:        "Tamu",
			VisitedDate: "2026-11-20",
			VisitedTime: "12:00",
			MenuName:    s.menu,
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
		{MenuName: "Menu A", Count: 2},
		{MenuName: "Menu B", Count: 1},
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
