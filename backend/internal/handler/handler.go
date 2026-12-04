// Package handler berisi HTTP handler per resource. Handler hanya berbicara
// dengan repository dan tidak menyentuh SQL langsung.
package handler

import (
	"log/slog"
	"strings"
	"sync"
	"time"

	"seasonscoffee/backend/internal/config"
	"seasonscoffee/backend/internal/fcm"
	"seasonscoffee/backend/internal/repository"
	"seasonscoffee/backend/internal/wa"
)

// Deps adalah dependensi yang dibutuhkan handler.
type Deps struct {
	Config       *config.Config
	Logger       *slog.Logger
	Site         *repository.SiteRepository
	Menu         *repository.MenuRepository
	Gallery      *repository.GalleryRepository
	Reviews      *repository.ReviewRepository
	Admins       *repository.AdminRepository
	Reservations *repository.ReservationRepository
	Devices      *repository.DeviceRepository
	Critiques    *repository.CritiqueRepository
	WAMessages   *repository.WAMessageRepository
	WA           wa.Sender
}

// Handler menyimpan dependensi bersama untuk semua endpoint.
type Handler struct {
	cfg          *config.Config
	log          *slog.Logger
	site         *repository.SiteRepository
	menu         *repository.MenuRepository
	gallery      *repository.GalleryRepository
	reviews      *repository.ReviewRepository
	admins       *repository.AdminRepository
	reservations *repository.ReservationRepository
	devices      *repository.DeviceRepository
	critiques    *repository.CritiqueRepository
	waMessages   *repository.WAMessageRepository
	wa           wa.Sender
	// notifier push FCM; nil saat FCM_SERVICE_ACCOUNT_PATH kosong/tak valid.
	notifier *notifier

	// Kuota rate limit reservasi per IP (state per instance Handler).
	rateMu        sync.Mutex
	rateHits      map[string][]time.Time
	rateLastSweep time.Time
}

// New membuat Handler dari dependensi.
func New(d Deps) *Handler {
	h := &Handler{
		cfg:          d.Config,
		log:          d.Logger,
		site:         d.Site,
		menu:         d.Menu,
		gallery:      d.Gallery,
		reviews:      d.Reviews,
		admins:       d.Admins,
		reservations: d.Reservations,
		devices:      d.Devices,
		critiques:    d.Critiques,
		waMessages:   d.WAMessages,
		wa:           d.WA,
		rateHits:     map[string][]time.Time{},
	}
	h.notifier = newNotifier(d)
	return h
}

// newNotifier menyiapkan pengirim notifikasi reservasi. Path kosong →
// debug log lalu nonaktif; file tidak valid → error log lalu nonaktif
// (server tetap jalan, hanya push yang mati).
func newNotifier(d Deps) *notifier {
	path := strings.TrimSpace(d.Config.FCMServiceAccountPath)
	if path == "" {
		d.Logger.Debug("FCM_SERVICE_ACCOUNT_PATH kosong, notifikasi push dinonaktifkan")
		return nil
	}
	if d.Devices == nil {
		d.Logger.Warn("FCM dikonfigurasi tapi DeviceRepository kosong, notifikasi push dinonaktifkan")
		return nil
	}
	sender, err := fcm.NewSender(path)
	if err != nil {
		d.Logger.Error("notifikasi push dinonaktifkan: service account tidak valid",
			slog.Any("error", err))
		return nil
	}
	return &notifier{sender: sender, devices: d.Devices, log: d.Logger}
}
