package handler

import (
	"errors"
	"net/http"
	"time"

	"golang.org/x/crypto/bcrypt"

	"seasonscoffee/backend/internal/middleware"
	"seasonscoffee/backend/internal/repository"
)

// dummyHash dipakai agar pemeriksaan password tetap makan waktu serupa ketika
// username tidak ditemukan (mengurangi kebocoran informasi lewat timing).
var dummyHash, _ = bcrypt.GenerateFromPassword([]byte("seasons-dummy-password"), bcrypt.DefaultCost)

type loginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

type loginResponse struct {
	Token     string    `json:"token"`
	TokenType string    `json:"token_type"`
	Username  string    `json:"username"`
	ExpiresAt time.Time `json:"expires_at"`
}

// Login memverifikasi kredensial admin dan mengembalikan JWT.
// POST /api/v1/auth/login
func (h *Handler) Login(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if !decodeJSON(w, r, &req) {
		return
	}
	username := trim(req.Username)
	if username == "" || req.Password == "" {
		writeError(w, http.StatusBadRequest, "username dan password wajib diisi")
		return
	}

	user, err := h.admins.FindByUsername(r.Context(), username)
	switch {
	case errors.Is(err, repository.ErrNotFound):
		_ = bcrypt.CompareHashAndPassword(dummyHash, []byte(req.Password))
		writeError(w, http.StatusUnauthorized, "username atau password salah")
		return
	case err != nil:
		h.serverError(w, "gagal memuat admin", err)
		return
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)); err != nil {
		h.log.Warn("login gagal", "username", username, "remote", r.RemoteAddr)
		writeError(w, http.StatusUnauthorized, "username atau password salah")
		return
	}

	token, expiresAt, err := middleware.GenerateToken(h.cfg.JWTSecret, user.Username, h.cfg.JWTTTL)
	if err != nil {
		h.serverError(w, "gagal membuat token", err)
		return
	}

	h.log.Info("login berhasil", "username", user.Username, "remote", r.RemoteAddr)
	writeJSON(w, http.StatusOK, loginResponse{
		Token:     token,
		TokenType: "Bearer",
		Username:  user.Username,
		ExpiresAt: expiresAt,
	})
}

// AdminMe mengembalikan identitas admin dari token yang dipakai.
// GET /api/v1/admin/me
func (h *Handler) AdminMe(w http.ResponseWriter, r *http.Request) {
	username, ok := middleware.UsernameFromContext(r.Context())
	if !ok {
		writeError(w, http.StatusUnauthorized, "token tidak memuat identitas admin")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"username": username,
		"scopes":   []string{"admin"},
	})
}
