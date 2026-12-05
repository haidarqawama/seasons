package handler

import (
	"context"
	"fmt"
	"net"
	"net/http"
	"strconv"
	"strings"
	"time"

	"seasonscoffee/backend/internal/model"
)

// reservationRequest adalah body masuk POST /api/v1/reservations.
type reservationRequest struct {
	Name         *string `json:"name"`
	Phone        *string `json:"phone"`
	PartySize    *int    `json:"party_size"`
	ReservedDate *string `json:"reserved_date"`
	ReservedTime *string `json:"reserved_time"`
	Area         *string `json:"area"`
	Note         *string `json:"note"`
}

// reservationRateLimit adalah kuota request per IP dalam satu menit.
const reservationRateLimit = 5

// allowReservation mencatat waktu request ip dan mengembalikan false bila
// kuota 5 request/menit sudah terlampaui. Sekaligus menyapu key IP yang sudah
// kedaluwarsa agar map tidak tumbuh tanpa batas.
func (h *Handler) allowReservation(ip string) bool {
	h.rateMu.Lock()
	defer h.rateMu.Unlock()

	now := time.Now()
	cutoff := now.Add(-time.Minute)

	// Sapu berkala: buang IP yang tidak punya hit aktif lagi.
	if now.Sub(h.rateLastSweep) > time.Minute {
		h.rateLastSweep = now
		for key, hits := range h.rateHits {
			active := false
			for _, at := range hits {
				if at.After(cutoff) {
					active = true
					break
				}
			}
			if !active {
				delete(h.rateHits, key)
			}
		}
	}

	kept := h.rateHits[ip][:0]
	for _, at := range h.rateHits[ip] {
		if at.After(cutoff) {
			kept = append(kept, at)
		}
	}
	if len(kept) >= reservationRateLimit {
		h.rateHits[ip] = kept
		return false
	}
	h.rateHits[ip] = append(kept, now)
	return true
}

// reservationIP mengambil IP klien: bagian pertama X-Forwarded-For bila ada,
// selain itu host dari RemoteAddr.
func reservationIP(r *http.Request) string {
	if xff := r.Header.Get("X-Forwarded-For"); xff != "" {
		return trim(strings.Split(xff, ",")[0])
	}
	if host, _, err := net.SplitHostPort(r.RemoteAddr); err == nil {
		return host
	}
	return r.RemoteAddr
}

// CreateReservation membuat reservasi baru (publik, tanpa JWT).
// POST /api/v1/reservations
func (h *Handler) CreateReservation(w http.ResponseWriter, r *http.Request) {
	var req reservationRequest
	if !decodeJSON(w, r, &req) {
		return
	}

	var res model.Reservation
	if req.Name != nil {
		res.Name = trim(*req.Name)
	}
	if req.Phone != nil {
		res.Phone = trim(*req.Phone)
	}
	if req.PartySize != nil {
		res.PartySize = *req.PartySize
	}
	if req.ReservedDate != nil {
		res.ReservedDate = trim(*req.ReservedDate)
	}
	if req.ReservedTime != nil {
		res.ReservedTime = trim(*req.ReservedTime)
	}
	if req.Area != nil {
		res.Area = trim(*req.Area)
	}
	if req.Note != nil {
		res.Note = trim(*req.Note)
	}

	if res.Name == "" {
		writeError(w, http.StatusBadRequest, "name is required")
		return
	}
	if res.Phone == "" {
		writeError(w, http.StatusBadRequest, "phone is required")
		return
	}
	if res.PartySize < 1 || res.PartySize > 50 {
		writeError(w, http.StatusBadRequest, "party size must be between 1 and 50")
		return
	}
	if _, err := time.Parse("2006-01-02", res.ReservedDate); err != nil {
		writeError(w, http.StatusBadRequest, "invalid date")
		return
	}
	if res.ReservedDate < time.Now().Format("2006-01-02") {
		writeError(w, http.StatusBadRequest, "date cannot be in the past")
		return
	}
	parsedTime, err := time.Parse("15:04", res.ReservedTime)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid time")
		return
	}
	// Reservasi hanya dalam rentang 10.00–23.00 (maksimal sampai jam 23.00).
	minutes := parsedTime.Hour()*60 + parsedTime.Minute()
	if minutes < 10*60 || minutes > 23*60 {
		writeError(w, http.StatusBadRequest, "reservation time must be between 10:00 and 23:00")
		return
	}
	// Reservasi minimal 1 jam ke depan. Jam reservasi adalah WIB, jadi
	// dibandingkan sebagai waktu absolut terhadap waktu sekarang server.
	wib := time.FixedZone("WIB", 7*3600)
	resAt, err := time.ParseInLocation("2006-01-02 15:04", res.ReservedDate+" "+res.ReservedTime, wib)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid time")
		return
	}
	if resAt.Before(time.Now().Add(time.Hour)) {
		writeError(w, http.StatusBadRequest, "reservation must be at least 1 hour from now")
		return
	}
	if res.Area == "" {
		writeError(w, http.StatusBadRequest, "area is required")
		return
	}
	switch res.Area {
	case "Indoor", "Outdoor", "Indoor Smoking", "Co-working Space":
	default:
		writeError(w, http.StatusBadRequest, "invalid area")
		return
	}

	if !h.allowReservation(reservationIP(r)) {
		writeError(w, http.StatusTooManyRequests, "too many requests, try again later")
		return
	}

	res.Status = "new"
	if err := h.reservations.Create(r.Context(), &res); err != nil {
		h.serverError(w, "failed to save reservation", err)
		return
	}
	// Push fire-and-forget: respons guest tidak menunggu notifikasi.
	if h.notifier != nil {
		go h.notifier.notifyReservation(res)
	}
	writeJSON(w, http.StatusCreated, res)
}

// AdminListReservations mengembalikan daftar reservasi.
// Query date opsional (YYYY-MM-DD); kosong = semua.
// GET /api/v1/admin/reservations
func (h *Handler) AdminListReservations(w http.ResponseWriter, r *http.Request) {
	date := strings.TrimSpace(r.URL.Query().Get("date"))
	if date != "" {
		if _, err := time.Parse("2006-01-02", date); err != nil {
			writeError(w, http.StatusBadRequest, "format tanggal tidak valid")
			return
		}
	}

	items, err := h.reservations.List(r.Context(), date)
	if err != nil {
		h.serverError(w, "gagal memuat reservasi", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

// AdminUpdateReservationStatus mengubah status reservasi (misal new -> confirmed).
// PATCH /api/v1/admin/reservations/{id}
func (h *Handler) AdminUpdateReservationStatus(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil || id <= 0 {
		writeError(w, http.StatusBadRequest, "id tidak valid")
		return
	}

	var body struct {
		Status string `json:"status"`
	}
	if !decodeJSON(w, r, &body) {
		return
	}
	status := strings.TrimSpace(body.Status)
	switch status {
	case "new", "confirmed", "done", "cancelled":
	default:
		writeError(w, http.StatusBadRequest, "status tidak valid")
		return
	}

	found, err := h.reservations.UpdateStatus(r.Context(), id, status)
	if err != nil {
		h.serverError(w, "gagal memperbarui status reservasi", err)
		return
	}
	if !found {
		writeError(w, http.StatusNotFound, "reservasi tidak ditemukan")
		return
	}

	waSent, waErr := h.sendReservationWA(r.Context(), id, status)
	writeJSON(w, http.StatusOK, map[string]any{
		"id":       id,
		"status":   status,
		"wa_sent":  waSent,
		"wa_error": waErr,
	})
}

// formatTanggalDMY mengubah tanggal `YYYY-MM-DD` menjadi `DD-MM-YYYY`.
// Mengembalikan input apa adanya bila tidak bisa di-parse.
func formatTanggalDMY(iso string) string {
	t, err := time.Parse("2006-01-02", strings.TrimSpace(iso))
	if err != nil {
		return iso
	}
	return t.Format("02-01-2006")
}

func (h *Handler) sendReservationWA(ctx context.Context, id int64, status string) (bool, string) {
	if status != "confirmed" && status != "cancelled" {
		return false, ""
	}
	if h.wa == nil {
		return false, "WhatsApp belum terhubung"
	}
	rv, ok, err := h.reservations.FindByID(ctx, id)
	if err != nil {
		return false, fmt.Sprintf("gagal membaca data reservasi: %v", err)
	}
	if !ok {
		return false, "data reservasi tidak ditemukan"
	}
	var msg string
	if status == "confirmed" {
		msg = fmt.Sprintf(
			"Halo Kak %s, reservasi kamu di Seasons Coffee\n\nNama: %s\nTanggal & Jam: %s %s\nArea: %s\nJumlah tamu: %d orang\n\nSudah dikonfirmasi dan tempat sudah disiapkan. Untuk kedatangan paling telat 30 menit ya kak. Jika lewat dari waktu tersebut reservasi kami anggap dibatalkan. Kami tunggu kedatangannya! Terima Kasih",
			rv.Name, rv.Name, formatTanggalDMY(rv.ReservedDate), rv.ReservedTime, rv.Area, rv.PartySize,
		)
	} else {
		msg = fmt.Sprintf(
			"Halo Kak %s, mohon maaf reservasi Anda di Seasons Coffee (%s, %s %s) belum dapat kami penuhi karena kondisi kapasitas. Silakan balas pesan ini jika ingin menjadwalkan ulang. Terima Kasih",
			rv.Name, rv.Area, formatTanggalDMY(rv.ReservedDate), rv.ReservedTime,
		)
	}
	waCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	if err := h.wa.SendText(waCtx, rv.Phone, msg); err != nil {
		h.log.Warn("gagal kirim notif WA reservasi", "id", id, "err", err)
		return false, err.Error()
	}
	return true, ""
}
