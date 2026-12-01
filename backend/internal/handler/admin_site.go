package handler

import (
	"net/http"
	"strings"
)

// AdminGetSite mengembalikan seluruh site settings, termasuk area_status
// dengan default bila belum pernah diisi.
// GET /api/v1/admin/site
func (h *Handler) AdminGetSite(w http.ResponseWriter, r *http.Request) {
	settings, err := h.site.All(r.Context())
	if err != nil {
		h.serverError(w, "gagal memuat site settings", err)
		return
	}
	if _, ok := settings[areaStatusKey]; !ok {
		areas, err := marshalAreaStatus(defaultAreaStatus())
		if err != nil {
			h.serverError(w, "gagal menyiapkan status area", err)
			return
		}
		settings[areaStatusKey] = areas
	}
	writeJSON(w, http.StatusOK, settings)
}

// AdminUpdateSite menyimpan site settings. Body berupa objek key-value berisi
// key yang ingin diubah; key yang tidak dikirim dibiarkan apa adanya.
// PUT /api/v1/admin/site
func (h *Handler) AdminUpdateSite(w http.ResponseWriter, r *http.Request) {
	var payload map[string]string
	if !decodeJSON(w, r, &payload) {
		return
	}
	if len(payload) == 0 {
		writeError(w, http.StatusBadRequest, "tidak ada setting yang dikirim")
		return
	}
	if len(payload) > 200 {
		writeError(w, http.StatusBadRequest, "terlalu banyak key pada payload")
		return
	}

	keys := make([]string, 0, len(payload))
	values := make([]string, 0, len(payload))
	for key, value := range payload {
		key = trim(key)
		if key == "" {
			writeError(w, http.StatusBadRequest, "key tidak boleh kosong")
			return
		}
		if len(key) > 64 {
			writeError(w, http.StatusBadRequest, "key terlalu panjang (maks 64 karakter): "+key)
			return
		}
		value = strings.TrimSpace(value)
		if key == areaStatusKey {
			// Status area divalidasi ketat: nama area dan state harus sah,
			// keterangan wajib saat hampir penuh.
			normalized, err := parseAreaPayload(value)
			if err != nil {
				writeError(w, http.StatusBadRequest, err.Error())
				return
			}
			value = normalized
		}
		if len(value) > 10000 {
			writeError(w, http.StatusBadRequest, `nilai untuk key "`+key+`" terlalu panjang (maks 10000 karakter)`)
			return
		}
		keys = append(keys, key)
		values = append(values, value)
	}

	for i, key := range keys {
		if err := h.site.Upsert(r.Context(), key, values[i]); err != nil {
			h.serverError(w, "gagal menyimpan setting "+key, err)
			return
		}
	}

	settings, err := h.site.All(r.Context())
	if err != nil {
		h.serverError(w, "gagal memuat site settings", err)
		return
	}
	writeJSON(w, http.StatusOK, settings)
}
