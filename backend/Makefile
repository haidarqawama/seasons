SHELL   := /bin/sh
BINARY  := bin/server
PKG     := ./...
PORT    ?= 8080
IMAGE   ?= seasons-coffee-backend
TAG     ?= latest

.PHONY: help
help: ## Tampilkan daftar target
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'

.PHONY: tidy
tidy: ## Rapikan dependency (go mod tidy)
	go mod tidy

.PHONY: fmt
fmt: ## Format kode
	gofmt -l -w .

.PHONY: vet
vet: ## Analisis statis
	go vet $(PKG)

.PHONY: test
test: ## Jalankan semua test
	go test $(PKG)

.PHONY: run
run: ## Jalankan server mode pengembangan
	go run ./cmd/server

.PHONY: build
build: ## Build binary ke bin/server (tanpa cgo)
	CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o $(BINARY) ./cmd/server

.PHONY: check
check: fmt vet test ## Format, vet, dan test

.PHONY: docker-build
docker-build: ## Build image Docker
	docker build -t $(IMAGE):$(TAG) .

.PHONY: docker-run
docker-run: ## Jalankan image Docker dengan volume data
	docker run --rm -p $(PORT):8080 -v seasons-data:/app/data \
		-e JWT_SECRET=$${JWT_SECRET:-dev-secret-change-me} $(IMAGE):$(TAG)

.PHONY: clean
clean: ## Hapus binary dan database lokal
	rm -rf bin data
