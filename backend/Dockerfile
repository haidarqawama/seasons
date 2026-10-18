# ---- build stage ----
FROM golang:1.26-alpine AS build

WORKDIR /src

COPY go.mod go.sum ./
RUN go mod download

COPY . .

# SQLite memakai driver pure-Go, jadi CGO tidak dibutuhkan.
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/server ./cmd/server

# ---- runtime stage ----
FROM alpine:3.21

RUN apk add --no-cache ca-certificates tzdata \
    && addgroup -S app \
    && adduser -S -G app app

WORKDIR /app

COPY --from=build /out/server /app/server

RUN mkdir -p /app/data && chown -R app:app /app

USER app

ENV PORT=8080 \
    DB_PATH=/app/data/seasons.db \
    SEED_ON_START=true

EXPOSE 8080
VOLUME ["/app/data"]

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -qO- "http://127.0.0.1:${PORT}/api/v1/health" || exit 1

ENTRYPOINT ["/app/server"]
