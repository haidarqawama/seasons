package handler

import (
	"net/http"
)

// deviceRequest adalah body masuk POST /api/v1/admin/devices.
type deviceRequest struct {
	Token    string `json:"token"`
	Platform string `json:"platform"`
}

// AdminRegisterDevice mendaftarkan (atau memperbarui) token device untuk
// notifikasi push. Token sama → platform diperbarui, bukan baris baru.
// POST /api/v1/admin/devices
func (h *Handler) AdminRegisterDevice(w http.ResponseWriter, r *http.Request) {
	var req deviceRequest
	if !decodeJSON(w, r, &req) {
		return
	}

	token := trim(req.Token)
	if token == "" {
		writeError(w, http.StatusBadRequest, "token wajib diisi")
		return
	}
	if len(token) > 255 {
		writeError(w, http.StatusBadRequest, "token maksimal 255 karakter")
		return
	}
	platform := trim(req.Platform)
	if platform == "" {
		platform = "android"
	}
	if len(platform) > 32 {
		writeError(w, http.StatusBadRequest, "platform maksimal 32 karakter")
		return
	}

	if err := h.devices.Upsert(r.Context(), token, platform); err != nil {
		h.serverError(w, "gagal menyimpan token device", err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
