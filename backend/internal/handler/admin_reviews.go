package handler

import (
	"errors"
	"net/http"

	"seasonscoffee/backend/internal/model"
	"seasonscoffee/backend/internal/repository"
)

type reviewRequest struct {
	Author      *string `json:"author"`
	Body        *string `json:"body"`
	Rating      *int    `json:"rating"`
	Source      *string `json:"source"`
	IsPublished *bool   `json:"is_published"`
	SortOrder   *int    `json:"sort_order"`
}

// AdminListReviews mengembalikan semua review (termasuk yang belum publish).
// GET /api/v1/admin/reviews
func (h *Handler) AdminListReviews(w http.ResponseWriter, r *http.Request) {
	items, err := h.reviews.List(r.Context(), false)
	if err != nil {
		h.serverError(w, "gagal memuat review", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

// AdminCreateReview menambah review.
// POST /api/v1/admin/reviews
func (h *Handler) AdminCreateReview(w http.ResponseWriter, r *http.Request) {
	var req reviewRequest
	if !decodeJSON(w, r, &req) {
		return
	}

	review := model.Review{Rating: 5, IsPublished: true}
	if req.Author != nil {
		review.Author = trim(*req.Author)
	}
	if req.Body != nil {
		review.Body = trim(*req.Body)
	}
	if req.Source != nil {
		review.Source = trim(*req.Source)
	}
	if req.Rating != nil {
		review.Rating = *req.Rating
	}
	if review.Author == "" {
		writeError(w, http.StatusBadRequest, "author wajib diisi")
		return
	}
	if review.Body == "" {
		writeError(w, http.StatusBadRequest, "body wajib diisi")
		return
	}
	if review.Rating < 1 || review.Rating > 5 {
		writeError(w, http.StatusBadRequest, "rating harus antara 1 sampai 5")
		return
	}
	if req.IsPublished != nil {
		review.IsPublished = *req.IsPublished
	}
	if req.SortOrder != nil {
		review.SortOrder = *req.SortOrder
	}

	if err := h.reviews.Create(r.Context(), &review); err != nil {
		h.serverError(w, "gagal menyimpan review", err)
		return
	}
	writeJSON(w, http.StatusCreated, review)
}

// AdminUpdateReview mengubah review (partial).
// PUT /api/v1/admin/reviews/{id}
func (h *Handler) AdminUpdateReview(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r)
	if !ok {
		return
	}
	var req reviewRequest
	if !decodeJSON(w, r, &req) {
		return
	}

	review, err := h.reviews.ByID(r.Context(), id)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "review tidak ditemukan")
		return
	}
	if err != nil {
		h.serverError(w, "gagal memuat review", err)
		return
	}

	if req.Author != nil {
		review.Author = trim(*req.Author)
		if review.Author == "" {
			writeError(w, http.StatusBadRequest, "author tidak boleh kosong")
			return
		}
	}
	if req.Body != nil {
		review.Body = trim(*req.Body)
		if review.Body == "" {
			writeError(w, http.StatusBadRequest, "body tidak boleh kosong")
			return
		}
	}
	if req.Rating != nil {
		if *req.Rating < 1 || *req.Rating > 5 {
			writeError(w, http.StatusBadRequest, "rating harus antara 1 sampai 5")
			return
		}
		review.Rating = *req.Rating
	}
	if req.Source != nil {
		review.Source = trim(*req.Source)
	}
	if req.IsPublished != nil {
		review.IsPublished = *req.IsPublished
	}
	if req.SortOrder != nil {
		review.SortOrder = *req.SortOrder
	}

	if err := h.reviews.Update(r.Context(), &review); err != nil {
		h.serverError(w, "gagal mengubah review", err)
		return
	}
	writeJSON(w, http.StatusOK, review)
}

// AdminDeleteReview menghapus review.
// DELETE /api/v1/admin/reviews/{id}
func (h *Handler) AdminDeleteReview(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r)
	if !ok {
		return
	}
	err := h.reviews.Delete(r.Context(), id)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "review tidak ditemukan")
		return
	}
	if err != nil {
		h.serverError(w, "gagal menghapus review", err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
