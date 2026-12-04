package handler

import (
	"net/http"
	"time"
)

// Health melaporkan status service.
// GET /api/v1/health
func (h *Handler) Health(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"status":  "ok",
		"service": "seasons-coffee-backend",
		"time":    time.Now().UTC().Format(time.RFC3339),
	})
}

// PublicSite mengembalikan seluruh site settings sebagai objek key-value.
// Key area_status selalu ikut dikirim (default tersedia semua bila belum pernah
// diatur) supaya klien tidak perlu menangani kondisi key hilang.
// GET /api/v1/site
func (h *Handler) PublicSite(w http.ResponseWriter, r *http.Request) {
	settings, err := h.site.All(r.Context())
	if err != nil {
		h.serverError(w, "gagal memuat site settings", err)
		return
	}
	if _, ok := settings[areaStatusKey]; !ok {
		areas, err := marshalAreaStatus(defaultAreaStatus())
		if err != nil {
			h.serverError(w, "gagal menyiapkan status area", err)
			return
		}
		settings[areaStatusKey] = areas
	}
	if _, ok := settings["wa_cafe_phone"]; !ok && h.cfg != nil && h.cfg.WACafePhone != "" {
		settings["wa_cafe_phone"] = h.cfg.WACafePhone
	}
	writeJSON(w, http.StatusOK, settings)
}

// PublicMenu mengembalikan kategori menu beserta item yang tersedia (nested).
// GET /api/v1/menu
func (h *Handler) PublicMenu(w http.ResponseWriter, r *http.Request) {
	groups, err := h.menu.Groups(r.Context(), true)
	if err != nil {
		h.serverError(w, "gagal memuat menu", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"categories": groups})
}

// PublicGallery mengembalikan daftar foto galeri.
// GET /api/v1/gallery
func (h *Handler) PublicGallery(w http.ResponseWriter, r *http.Request) {
	items, err := h.gallery.List(r.Context())
	if err != nil {
		h.serverError(w, "gagal memuat galeri", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

// PublicReviews mengembalikan review yang sudah dipublikasikan.
// GET /api/v1/reviews
func (h *Handler) PublicReviews(w http.ResponseWriter, r *http.Request) {
	items, err := h.reviews.List(r.Context(), true)
	if err != nil {
		h.serverError(w, "gagal memuat review", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

// NotFound adalah fallback untuk route yang tidak dikenal.
func (h *Handler) NotFound(w http.ResponseWriter, r *http.Request) {
	writeError(w, http.StatusNotFound, "endpoint tidak ditemukan: "+r.Method+" "+r.URL.Path)
}
