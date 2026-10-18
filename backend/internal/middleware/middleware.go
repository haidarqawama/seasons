// Package middleware berisi middleware HTTP buatan sendiri: logging, CORS,
// dan autentikasi JWT. Semuanya berbentuk func(http.Handler) http.Handler.
package middleware

import (
	"log/slog"
	"net/http"
	"runtime/debug"
)

// Chain membungkus handler dengan middleware. Middleware pertama adalah yang
// paling luar (dipanggil paling awal).
func Chain(h http.Handler, mws ...func(http.Handler) http.Handler) http.Handler {
	for i := len(mws) - 1; i >= 0; i-- {
		h = mws[i](h)
	}
	return h
}

// Recover menangkap panic di handler, mencatatnya, dan mengembalikan 500 JSON
// agar server tidak mati karena satu request bermasalah.
func Recover(logger *slog.Logger) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			defer func() {
				if rec := recover(); rec != nil {
					logger.Error("panic tertangkap",
						slog.Any("error", rec),
						slog.String("method", r.Method),
						slog.String("path", r.URL.Path),
						slog.String("stack", string(debug.Stack())),
					)
					writeError(w, http.StatusInternalServerError, "terjadi kesalahan internal")
				}
			}()
			next.ServeHTTP(w, r)
		})
	}
}
