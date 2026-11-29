package handler

import (
	"net/http"
	"time"

	"seasonscoffee/backend/internal/repository"
)

// critiqueRequest adalah body masuk POST /api/v1/critiques.
type critiqueRequest struct {
	Name        *string  `json:"name"`
	VisitedDate *string  `json:"visited_date"`
	VisitedTime *string  `json:"visited_time"`
	MenuNames   []string `json:"menu_names"`
	Content     *string  `json:"content"`
}

// critiqueRateLimit adalah kuota request kritik per IP dalam satu menit.
const critiqueRateLimit = 5

// allowCritique mencatat waktu request ip dan mengembalikan false bila kuota
// 5 request/menit sudah terlampaui. Key terpisah dari reservasi agar kuota
// kedua endpoint publik tidak saling menggerus.
// ponytail: duplikasi pola allowReservation; gabung jadi allowRate(key) bila
// endpoint publik berikutnya butuh limiter serupa.
func (h *Handler) allowCritique(ip string) bool {
	h.rateMu.Lock()
	defer h.rateMu.Unlock()

	key := "critique:" + ip
	now := time.Now()
	cutoff := now.Add(-time.Minute)

	if now.Sub(h.rateLastSweep) > time.Minute {
		h.rateLastSweep = now
		for k, hits := range h.rateHits {
			active := false
			for _, at := range hits {
				if at.After(cutoff) {
					active = true
					break
				}
			}
			if !active {
				delete(h.rateHits, k)
			}
		}
	}

	kept := h.rateHits[key][:0]
	for _, at := range h.rateHits[key] {
		if at.After(cutoff) {
			kept = append(kept, at)
		}
	}
	if len(kept) >= critiqueRateLimit {
		h.rateHits[key] = kept
		return false
	}
	h.rateHits[key] = append(kept, now)
	return true
}

// CreateCritique menyimpan kritik & saran tamu (publik, tanpa JWT).
// POST /api/v1/critiques
func (h *Handler) CreateCritique(w http.ResponseWriter, r *http.Request) {
	var req critiqueRequest
	if !decodeJSON(w, r, &req) {
		return
	}

	var c repository.Critique
	if req.Name != nil {
		c.Name = trim(*req.Name)
	}
	if req.VisitedDate != nil {
		c.VisitedDate = trim(*req.VisitedDate)
	}
	if req.VisitedTime != nil {
		c.VisitedTime = trim(*req.VisitedTime)
	}
	if req.Content != nil {
		c.Content = trim(*req.Content)
	}

	var menuNames []string
	seen := make(map[string]bool)
	for _, name := range req.MenuNames {
		trimmed := trim(name)
		if trimmed != "" && !seen[trimmed] {
			seen[trimmed] = true
			menuNames = append(menuNames, trimmed)
		}
	}
	c.MenuNames = menuNames

	if c.Name == "" {
		writeError(w, http.StatusBadRequest, "name is required")
		return
	}
	if c.VisitedDate == "" {
		writeError(w, http.StatusBadRequest, "visited date is required")
		return
	}
	if _, err := time.Parse("2006-01-02", c.VisitedDate); err != nil {
		writeError(w, http.StatusBadRequest, "invalid date")
		return
	}
	if c.VisitedTime == "" {
		writeError(w, http.StatusBadRequest, "visited time is required")
		return
	}
	if _, err := time.Parse("15:04", c.VisitedTime); err != nil {
		writeError(w, http.StatusBadRequest, "invalid time")
		return
	}
	if len(c.MenuNames) == 0 {
		writeError(w, http.StatusBadRequest, "menu names are required")
		return
	}
	if c.Content == "" {
		writeError(w, http.StatusBadRequest, "content is required")
		return
	}

	if !h.allowCritique(reservationIP(r)) {
		writeError(w, http.StatusTooManyRequests, "too many requests, try again later")
		return
	}

	id, err := h.critiques.Create(r.Context(), &c)
	if err != nil {
		h.serverError(w, "failed to save critique", err)
		return
	}
	c.ID = id
	// Push fire-and-forget: respons guest tidak menunggu notifikasi.
	if h.notifier != nil {
		go h.notifier.notifyCritique(c)
	}
	writeJSON(w, http.StatusCreated, map[string]string{
		"message": "critique saved successfully",
	})
}

// AdminListCritiques mengembalikan semua kritik, terbaru di atas.
// GET /api/v1/admin/critiques
func (h *Handler) AdminListCritiques(w http.ResponseWriter, r *http.Request) {
	items, err := h.critiques.List(r.Context())
	if err != nil {
		h.serverError(w, "failed to load critiques", err)
		return
	}
	writeJSON(w, http.StatusOK, items)
}

// AdminCritiqueMenuStats mengembalikan jumlah kritik per menu (terbanyak dulu).
// GET /api/v1/admin/critiques/menu-stats
func (h *Handler) AdminCritiqueMenuStats(w http.ResponseWriter, r *http.Request) {
	stats, err := h.critiques.MenuStats(r.Context())
	if err != nil {
		h.serverError(w, "failed to load critique menu stats", err)
		return
	}
	writeJSON(w, http.StatusOK, stats)
}
