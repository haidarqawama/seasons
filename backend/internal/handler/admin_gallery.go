package handler

import (
	"errors"
	"net/http"

	"seasonscoffee/backend/internal/model"
	"seasonscoffee/backend/internal/repository"
)

type galleryRequest struct {
	ImagePath *string `json:"image_path"`
	Label     *string `json:"label"`
	SortOrder *int    `json:"sort_order"`
}

// AdminListGallery mengembalikan semua foto galeri.
// GET /api/v1/admin/gallery
func (h *Handler) AdminListGallery(w http.ResponseWriter, r *http.Request) {
	items, err := h.gallery.List(r.Context())
	if err != nil {
		h.serverError(w, "gagal memuat galeri", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

// AdminCreateGallery menambah foto galeri.
// POST /api/v1/admin/gallery
func (h *Handler) AdminCreateGallery(w http.ResponseWriter, r *http.Request) {
	var req galleryRequest
	if !decodeJSON(w, r, &req) {
		return
	}

	item := model.Gallery{}
	if req.ImagePath != nil {
		item.ImagePath = trim(*req.ImagePath)
	}
	if item.ImagePath == "" {
		writeError(w, http.StatusBadRequest, "image_path wajib diisi")
		return
	}
	if req.Label != nil {
		item.Label = trim(*req.Label)
	}
	if req.SortOrder != nil {
		item.SortOrder = *req.SortOrder
	}

	if err := h.gallery.Create(r.Context(), &item); err != nil {
		h.serverError(w, "gagal menyimpan galeri", err)
		return
	}
	writeJSON(w, http.StatusCreated, item)
}

// AdminUpdateGallery mengubah foto galeri (partial).
// PUT /api/v1/admin/gallery/{id}
func (h *Handler) AdminUpdateGallery(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r)
	if !ok {
		return
	}
	var req galleryRequest
	if !decodeJSON(w, r, &req) {
		return
	}

	item, err := h.gallery.ByID(r.Context(), id)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "foto galeri tidak ditemukan")
		return
	}
	if err != nil {
		h.serverError(w, "gagal memuat galeri", err)
		return
	}

	if req.ImagePath != nil {
		item.ImagePath = trim(*req.ImagePath)
		if item.ImagePath == "" {
			writeError(w, http.StatusBadRequest, "image_path tidak boleh kosong")
			return
		}
	}
	if req.Label != nil {
		item.Label = trim(*req.Label)
	}
	if req.SortOrder != nil {
		item.SortOrder = *req.SortOrder
	}

	if err := h.gallery.Update(r.Context(), &item); err != nil {
		h.serverError(w, "gagal mengubah galeri", err)
		return
	}
	writeJSON(w, http.StatusOK, item)
}

// AdminDeleteGallery menghapus foto galeri.
// DELETE /api/v1/admin/gallery/{id}
func (h *Handler) AdminDeleteGallery(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r)
	if !ok {
		return
	}
	err := h.gallery.Delete(r.Context(), id)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "foto galeri tidak ditemukan")
		return
	}
	if err != nil {
		h.serverError(w, "gagal menghapus galeri", err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
