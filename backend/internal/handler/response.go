package handler

import (
	"encoding/json"
	"log/slog"
	"net/http"
	"strconv"
	"strings"
	"unicode"
)

const maxBodyBytes = 1 << 20 // 1 MiB

// ErrorResponse adalah bentuk baku response error.
type ErrorResponse struct {
	Error string `json:"error"`
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, ErrorResponse{Error: msg})
}

// serverError mencatat detail ke log dan mengembalikan pesan generik ke klien.
func (h *Handler) serverError(w http.ResponseWriter, msg string, err error) {
	h.log.Error(msg, slog.Any("error", err))
	writeError(w, http.StatusInternalServerError, msg)
}

// decodeJSON membaca body JSON dengan batas ukuran. Mengembalikan false bila
// body tidak valid (response error sudah ditulis).
func decodeJSON(w http.ResponseWriter, r *http.Request, dst any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, maxBodyBytes)
	if err := json.NewDecoder(r.Body).Decode(dst); err != nil {
		writeError(w, http.StatusBadRequest, "body JSON tidak valid: "+err.Error())
		return false
	}
	return true
}

// pathID membaca path parameter {id} sebagai int64 positif.
func pathID(w http.ResponseWriter, r *http.Request) (int64, bool) {
	raw := r.PathValue("id")
	id, err := strconv.ParseInt(raw, 10, 64)
	if err != nil || id <= 0 {
		writeError(w, http.StatusBadRequest, "id pada URL tidak valid")
		return 0, false
	}
	return id, true
}

func trim(value string) string {
	return strings.TrimSpace(value)
}

// slugify mengubah nama menjadi slug URL-friendly.
func slugify(s string) string {
	var b strings.Builder
	dash := false
	for _, r := range strings.ToLower(strings.TrimSpace(s)) {
		switch {
		case unicode.IsLetter(r) || unicode.IsDigit(r):
			b.WriteRune(r)
			dash = false
		case !dash:
			b.WriteByte('-')
			dash = true
		}
	}
	return strings.Trim(b.String(), "-")
}

// optionalQueryInt membaca query integer; 0 bila kosong/tidak valid.
func optionalQueryInt(r *http.Request, key string) int64 {
	raw := strings.TrimSpace(r.URL.Query().Get(key))
	if raw == "" {
		return 0
	}
	v, err := strconv.ParseInt(raw, 10, 64)
	if err != nil || v < 0 {
		return 0
	}
	return v
}
