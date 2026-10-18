package handler

import (
	"errors"
	"net/http"

	"seasonscoffee/backend/internal/model"
	"seasonscoffee/backend/internal/repository"
)

type categoryRequest struct {
	Name      *string `json:"name"`
	Slug      *string `json:"slug"`
	SortOrder *int    `json:"sort_order"`
}

type itemRequest struct {
	CategoryID    *int64  `json:"category_id"`
	Name          *string `json:"name"`
	Description   *string `json:"description"`
	Price         *int    `json:"price"`
	ImagePath     *string `json:"image_path"`
	IsRecommended *bool   `json:"is_recommended"`
	IsAvailable   *bool   `json:"is_available"`
	SortOrder     *int    `json:"sort_order"`
}

// AdminListCategories mengembalikan semua kategori menu.
// GET /api/v1/admin/menu/categories
func (h *Handler) AdminListCategories(w http.ResponseWriter, r *http.Request) {
	categories, err := h.menu.Categories(r.Context())
	if err != nil {
		h.serverError(w, "gagal memuat kategori menu", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"categories": categories})
}

// AdminCreateCategory membuat kategori menu baru.
// POST /api/v1/admin/menu/categories
func (h *Handler) AdminCreateCategory(w http.ResponseWriter, r *http.Request) {
	var req categoryRequest
	if !decodeJSON(w, r, &req) {
		return
	}

	category := model.MenuCategory{}
	if req.Name != nil {
		category.Name = trim(*req.Name)
	}
	if category.Name == "" {
		writeError(w, http.StatusBadRequest, "name wajib diisi")
		return
	}
	if req.SortOrder != nil {
		category.SortOrder = *req.SortOrder
	}

	slug := ""
	if req.Slug != nil {
		slug = trim(*req.Slug)
	}
	if slug == "" {
		slug = slugify(category.Name)
	}
	if slug == "" {
		writeError(w, http.StatusBadRequest, "slug tidak valid, isi slug secara manual")
		return
	}
	category.Slug = slug

	if err := h.menu.CreateCategory(r.Context(), &category); err != nil {
		h.serverError(w, "gagal menyimpan kategori menu", err)
		return
	}
	writeJSON(w, http.StatusCreated, category)
}

// AdminUpdateCategory mengubah kategori menu (partial: hanya field yang dikirim).
// PUT /api/v1/admin/menu/categories/{id}
func (h *Handler) AdminUpdateCategory(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r)
	if !ok {
		return
	}
	var req categoryRequest
	if !decodeJSON(w, r, &req) {
		return
	}

	category, err := h.menu.CategoryByID(r.Context(), id)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "kategori menu tidak ditemukan")
		return
	}
	if err != nil {
		h.serverError(w, "gagal memuat kategori menu", err)
		return
	}

	if req.Name != nil {
		category.Name = trim(*req.Name)
		if category.Name == "" {
			writeError(w, http.StatusBadRequest, "name tidak boleh kosong")
			return
		}
	}
	if req.Slug != nil {
		category.Slug = slugify(trim(*req.Slug))
		if category.Slug == "" {
			writeError(w, http.StatusBadRequest, "slug tidak valid")
			return
		}
	}
	if req.SortOrder != nil {
		category.SortOrder = *req.SortOrder
	}

	if err := h.menu.UpdateCategory(r.Context(), &category); err != nil {
		h.serverError(w, "gagal mengubah kategori menu", err)
		return
	}
	writeJSON(w, http.StatusOK, category)
}

// AdminDeleteCategory menghapus kategori beserta item di dalamnya.
// DELETE /api/v1/admin/menu/categories/{id}
func (h *Handler) AdminDeleteCategory(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r)
	if !ok {
		return
	}
	err := h.menu.DeleteCategory(r.Context(), id)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "kategori menu tidak ditemukan")
		return
	}
	if err != nil {
		h.serverError(w, "gagal menghapus kategori menu", err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// AdminListItems mengembalikan item menu; filter opsional ?category_id=.
// GET /api/v1/admin/menu/items
func (h *Handler) AdminListItems(w http.ResponseWriter, r *http.Request) {
	items, err := h.menu.Items(r.Context(), optionalQueryInt(r, "category_id"))
	if err != nil {
		h.serverError(w, "gagal memuat item menu", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

// AdminCreateItem menyimpan item menu baru.
// POST /api/v1/admin/menu/items
func (h *Handler) AdminCreateItem(w http.ResponseWriter, r *http.Request) {
	var req itemRequest
	if !decodeJSON(w, r, &req) {
		return
	}

	item := model.MenuItem{IsAvailable: true}
	if req.CategoryID != nil {
		item.CategoryID = *req.CategoryID
	}
	if req.Name != nil {
		item.Name = trim(*req.Name)
	}
	if item.CategoryID <= 0 {
		writeError(w, http.StatusBadRequest, "category_id wajib diisi")
		return
	}
	if item.Name == "" {
		writeError(w, http.StatusBadRequest, "name wajib diisi")
		return
	}
	if _, err := h.menu.CategoryByID(r.Context(), item.CategoryID); errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusBadRequest, "category_id tidak ditemukan")
		return
	} else if err != nil {
		h.serverError(w, "gagal memeriksa kategori menu", err)
		return
	}
	if req.Description != nil {
		item.Description = trim(*req.Description)
	}
	if req.Price != nil {
		if *req.Price < 0 {
			writeError(w, http.StatusBadRequest, "price tidak boleh negatif")
			return
		}
		item.Price = *req.Price
	}
	if req.ImagePath != nil {
		item.ImagePath = trim(*req.ImagePath)
	}
	if req.IsRecommended != nil {
		item.IsRecommended = *req.IsRecommended
	}
	if req.IsAvailable != nil {
		item.IsAvailable = *req.IsAvailable
	}
	if req.SortOrder != nil {
		item.SortOrder = *req.SortOrder
	}

	if err := h.menu.CreateItem(r.Context(), &item); err != nil {
		h.serverError(w, "gagal menyimpan item menu", err)
		return
	}
	writeJSON(w, http.StatusCreated, item)
}

// AdminUpdateItem mengubah item menu (partial: hanya field yang dikirim).
// PUT /api/v1/admin/menu/items/{id}
func (h *Handler) AdminUpdateItem(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r)
	if !ok {
		return
	}
	var req itemRequest
	if !decodeJSON(w, r, &req) {
		return
	}

	item, err := h.menu.ItemByID(r.Context(), id)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "item menu tidak ditemukan")
		return
	}
	if err != nil {
		h.serverError(w, "gagal memuat item menu", err)
		return
	}

	if req.CategoryID != nil {
		if _, err := h.menu.CategoryByID(r.Context(), *req.CategoryID); errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusBadRequest, "category_id tidak ditemukan")
			return
		} else if err != nil {
			h.serverError(w, "gagal memeriksa kategori menu", err)
			return
		}
		item.CategoryID = *req.CategoryID
	}
	if req.Name != nil {
		item.Name = trim(*req.Name)
		if item.Name == "" {
			writeError(w, http.StatusBadRequest, "name tidak boleh kosong")
			return
		}
	}
	if req.Description != nil {
		item.Description = trim(*req.Description)
	}
	if req.Price != nil {
		if *req.Price < 0 {
			writeError(w, http.StatusBadRequest, "price tidak boleh negatif")
			return
		}
		item.Price = *req.Price
	}
	if req.ImagePath != nil {
		item.ImagePath = trim(*req.ImagePath)
	}
	if req.IsRecommended != nil {
		item.IsRecommended = *req.IsRecommended
	}
	if req.IsAvailable != nil {
		item.IsAvailable = *req.IsAvailable
	}
	if req.SortOrder != nil {
		item.SortOrder = *req.SortOrder
	}

	if err := h.menu.UpdateItem(r.Context(), &item); err != nil {
		h.serverError(w, "gagal mengubah item menu", err)
		return
	}
	writeJSON(w, http.StatusOK, item)
}

// AdminDeleteItem menghapus item menu.
// DELETE /api/v1/admin/menu/items/{id}
func (h *Handler) AdminDeleteItem(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r)
	if !ok {
		return
	}
	err := h.menu.DeleteItem(r.Context(), id)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "item menu tidak ditemukan")
		return
	}
	if err != nil {
		h.serverError(w, "gagal menghapus item menu", err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
