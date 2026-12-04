// Package router menyusun seluruh route HTTP: publik, auth, dan admin.
package router

import (
	"log/slog"
	"net/http"

	"seasonscoffee/backend/internal/config"
	"seasonscoffee/backend/internal/handler"
	"seasonscoffee/backend/internal/middleware"
)

// Options adalah dependensi untuk membangun router.
type Options struct {
	Config  *config.Config
	Logger  *slog.Logger
	Handler *handler.Handler
}

// New mengembalikan http.Handler lengkap dengan middleware global.
func New(opts Options) http.Handler {
	h := opts.Handler

	admin := http.NewServeMux()
	admin.HandleFunc("GET /api/v1/admin/me", h.AdminMe)

	admin.HandleFunc("GET /api/v1/admin/site", h.AdminGetSite)
	admin.HandleFunc("PUT /api/v1/admin/site", h.AdminUpdateSite)

	admin.HandleFunc("GET /api/v1/admin/menu/categories", h.AdminListCategories)
	admin.HandleFunc("POST /api/v1/admin/menu/categories", h.AdminCreateCategory)
	admin.HandleFunc("PUT /api/v1/admin/menu/categories/{id}", h.AdminUpdateCategory)
	admin.HandleFunc("DELETE /api/v1/admin/menu/categories/{id}", h.AdminDeleteCategory)

	admin.HandleFunc("GET /api/v1/admin/menu/items", h.AdminListItems)
	admin.HandleFunc("POST /api/v1/admin/menu/items", h.AdminCreateItem)
	admin.HandleFunc("PUT /api/v1/admin/menu/items/{id}", h.AdminUpdateItem)
	admin.HandleFunc("DELETE /api/v1/admin/menu/items/{id}", h.AdminDeleteItem)

	admin.HandleFunc("GET /api/v1/admin/gallery", h.AdminListGallery)
	admin.HandleFunc("POST /api/v1/admin/gallery", h.AdminCreateGallery)
	admin.HandleFunc("PUT /api/v1/admin/gallery/{id}", h.AdminUpdateGallery)
	admin.HandleFunc("DELETE /api/v1/admin/gallery/{id}", h.AdminDeleteGallery)

	admin.HandleFunc("GET /api/v1/admin/reviews", h.AdminListReviews)
	admin.HandleFunc("POST /api/v1/admin/reviews", h.AdminCreateReview)
	admin.HandleFunc("PUT /api/v1/admin/reviews/{id}", h.AdminUpdateReview)
	admin.HandleFunc("DELETE /api/v1/admin/reviews/{id}", h.AdminDeleteReview)

	admin.HandleFunc("GET /api/v1/admin/reservations", h.AdminListReservations)
	admin.HandleFunc("PATCH /api/v1/admin/reservations/{id}", h.AdminUpdateReservationStatus)

	admin.HandleFunc("GET /api/v1/admin/critiques", h.AdminListCritiques)
	admin.HandleFunc("GET /api/v1/admin/critiques/menu-stats", h.AdminCritiqueMenuStats)

	admin.HandleFunc("POST /api/v1/admin/devices", h.AdminRegisterDevice)

	admin.HandleFunc("GET /api/v1/admin/wa/status", h.AdminWAStatus)
	admin.HandleFunc("POST /api/v1/admin/wa/logout", h.AdminWALogout)
	admin.HandleFunc("GET /api/v1/admin/wa/chats", h.AdminWAListChats)
	admin.HandleFunc("GET /api/v1/admin/wa/chats/{jid}/messages", h.AdminWAListMessages)
	admin.HandleFunc("POST /api/v1/admin/wa/chats/{jid}/send", h.AdminWASendMessage)

	mux := http.NewServeMux()

	// Publik
	mux.HandleFunc("GET /api/v1/health", h.Health)
	mux.HandleFunc("GET /api/v1/site", h.PublicSite)
	mux.HandleFunc("GET /api/v1/menu", h.PublicMenu)
	mux.HandleFunc("GET /api/v1/gallery", h.PublicGallery)
	mux.HandleFunc("GET /api/v1/reviews", h.PublicReviews)
	mux.HandleFunc("POST /api/v1/reservations", h.CreateReservation)
	mux.HandleFunc("POST /api/v1/critiques", h.CreateCritique)

	// Auth
	mux.HandleFunc("POST /api/v1/auth/login", h.Login)

	// Admin: seluruh subtree dilindungi JWT.
	mux.Handle("/api/v1/admin/",
		middleware.RequireAuth(opts.Config.JWTSecret, opts.Logger)(admin))

	// Fallback
	mux.HandleFunc("/", h.NotFound)

	return middleware.Chain(mux,
		middleware.Recover(opts.Logger),
		middleware.Logging(opts.Logger),
		middleware.CORS(opts.Config.CORSOrigins),
	)
}
