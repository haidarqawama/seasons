// Package handler berisi HTTP handler per resource. Handler hanya berbicara
// dengan repository dan tidak menyentuh SQL langsung.
package handler

import (
	"log/slog"

	"seasonscoffee/backend/internal/config"
	"seasonscoffee/backend/internal/repository"
)

// Deps adalah dependensi yang dibutuhkan handler.
type Deps struct {
	Config  *config.Config
	Logger  *slog.Logger
	Site    *repository.SiteRepository
	Menu    *repository.MenuRepository
	Gallery *repository.GalleryRepository
	Reviews *repository.ReviewRepository
	Admins  *repository.AdminRepository
}

// Handler menyimpan dependensi bersama untuk semua endpoint.
type Handler struct {
	cfg     *config.Config
	log     *slog.Logger
	site    *repository.SiteRepository
	menu    *repository.MenuRepository
	gallery *repository.GalleryRepository
	reviews *repository.ReviewRepository
	admins  *repository.AdminRepository
}

// New membuat Handler dari dependensi.
func New(d Deps) *Handler {
	return &Handler{
		cfg:     d.Config,
		log:     d.Logger,
		site:    d.Site,
		menu:    d.Menu,
		gallery: d.Gallery,
		reviews: d.Reviews,
		admins:  d.Admins,
	}
}
