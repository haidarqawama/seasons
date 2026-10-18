package middleware

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

// issuer menandai token yang diterbitkan backend ini.
const issuer = "seasons-coffee-backend"

type contextKey string

const claimsContextKey contextKey = "auth.claims"

// Claims adalah payload JWT admin.
type Claims struct {
	Username string `json:"username"`
	jwt.RegisteredClaims
}

// GenerateToken membuat JWT HS256 untuk username tertentu.
func GenerateToken(secret, username string, ttl time.Duration) (string, time.Time, error) {
	now := time.Now()
	expiresAt := now.Add(ttl)

	claims := Claims{
		Username: username,
		RegisteredClaims: jwt.RegisteredClaims{
			Subject:   username,
			Issuer:    issuer,
			IssuedAt:  jwt.NewNumericDate(now),
			NotBefore: jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(expiresAt),
		},
	}

	signed, err := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString([]byte(secret))
	if err != nil {
		return "", time.Time{}, fmt.Errorf("tanda tangani token: %w", err)
	}
	return signed, expiresAt, nil
}

// RequireAuth memvalidasi header Authorization: Bearer <token> dan menyimpan
// claims ke context request.
func RequireAuth(secret string, logger *slog.Logger) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			raw := bearerToken(r)
			if raw == "" {
				writeError(w, http.StatusUnauthorized, "header Authorization Bearer tidak ditemukan")
				return
			}

			claims := &Claims{}
			token, err := jwt.ParseWithClaims(raw, claims,
				func(t *jwt.Token) (any, error) {
					if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
						return nil, fmt.Errorf("algoritma tanda tangan tidak didukung: %v", t.Header["alg"])
					}
					return []byte(secret), nil
				},
				jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}),
				jwt.WithIssuer(issuer),
				jwt.WithLeeway(30*time.Second),
			)
			if err != nil || !token.Valid {
				logger.Warn("token ditolak", slog.Any("error", err), slog.String("path", r.URL.Path))
				writeError(w, http.StatusUnauthorized, "token tidak valid atau kedaluwarsa")
				return
			}

			ctx := context.WithValue(r.Context(), claimsContextKey, claims)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// UsernameFromContext mengambil username admin dari context request.
func UsernameFromContext(ctx context.Context) (string, bool) {
	claims, ok := ctx.Value(claimsContextKey).(*Claims)
	if !ok || claims == nil || claims.Username == "" {
		return "", false
	}
	return claims.Username, true
}

func bearerToken(r *http.Request) string {
	header := r.Header.Get("Authorization")
	if header == "" {
		return ""
	}
	parts := strings.SplitN(header, " ", 2)
	if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
		return ""
	}
	return strings.TrimSpace(parts[1])
}
