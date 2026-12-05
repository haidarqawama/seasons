package handler

import (
	"context"
	"net/http"
	"strings"
	"time"

	"seasonscoffee/backend/internal/model"
	"seasonscoffee/backend/internal/wa"
)

// AdminWAStatus melaporkan status koneksi WhatsApp cafe (terhubung atau QR login).
// GET /api/v1/admin/wa/status
func (h *Handler) AdminWAStatus(w http.ResponseWriter, r *http.Request) {
	if h.wa == nil {
		writeJSON(w, http.StatusOK, wa.Status{Connected: false})
		return
	}
	writeJSON(w, http.StatusOK, h.wa.Status())
}

// AdminWALogout memutus tautan sesi WhatsApp agar admin dapat scan QR ulang.
// POST /api/v1/admin/wa/logout
func (h *Handler) AdminWALogout(w http.ResponseWriter, r *http.Request) {
	if h.wa == nil {
		writeError(w, http.StatusServiceUnavailable, "layanan WhatsApp belum diaktifkan")
		return
	}
	if err := h.wa.Logout(r.Context()); err != nil {
		h.serverError(w, "gagal logout WhatsApp", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

// AdminWAListChats mengembalikan daftar thread chat WhatsApp terbaru.
// GET /api/v1/admin/wa/chats
func (h *Handler) AdminWAListChats(w http.ResponseWriter, r *http.Request) {
	if h.waMessages == nil {
		writeJSON(w, http.StatusOK, map[string]any{"items": []model.WAChatThread{}})
		return
	}
	items, err := h.waMessages.ListThreads(r.Context(), 50)
	if err != nil {
		h.serverError(w, "gagal memuat daftar chat WhatsApp", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

// AdminWAListMessages mengembalikan riwayat pesan untuk satu JID chat.
// GET /api/v1/admin/wa/chats/{jid}/messages
func (h *Handler) AdminWAListMessages(w http.ResponseWriter, r *http.Request) {
	jid := strings.TrimSpace(r.PathValue("jid"))
	if jid == "" {
		writeError(w, http.StatusBadRequest, "jid chat wajib diisi")
		return
	}
	if h.waMessages == nil {
		writeJSON(w, http.StatusOK, map[string]any{"items": []model.WAMessage{}})
		return
	}
	items, err := h.waMessages.ListMessages(r.Context(), jid, 100)
	if err != nil {
		h.serverError(w, "gagal memuat pesan WhatsApp", err)
		return
	}
	lastReadID, err := h.waMessages.LastReadID(r.Context(), jid)
	if err != nil && h.log != nil {
		h.log.Warn("gagal ambil last_read_msg_id", "err", err, "jid", jid)
	}
	if err := h.waMessages.MarkRead(r.Context(), jid); err != nil && h.log != nil {
		h.log.Warn("gagal tandai chat sudah dibaca", "err", err, "jid", jid)
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"items":            items,
		"last_read_msg_id": lastReadID,
	})
}

// AdminWASendMessage mengirim balasan teks ke satu JID chat WhatsApp.
// POST /api/v1/admin/wa/chats/{jid}/send
func (h *Handler) AdminWASendMessage(w http.ResponseWriter, r *http.Request) {
	jid := strings.TrimSpace(r.PathValue("jid"))
	if jid == "" {
		writeError(w, http.StatusBadRequest, "jid chat wajib diisi")
		return
	}
	var req struct {
		Text string `json:"text"`
	}
	if !decodeJSON(w, r, &req) {
		return
	}
	text := strings.TrimSpace(req.Text)
	if text == "" {
		writeError(w, http.StatusBadRequest, "pesan tidak boleh kosong")
		return
	}
	if h.wa == nil {
		writeError(w, http.StatusServiceUnavailable, "layanan WhatsApp belum diaktifkan")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	if err := h.wa.SendText(ctx, jid, text); err != nil {
		writeError(w, http.StatusBadGateway, "gagal mengirim pesan WhatsApp: "+err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}
