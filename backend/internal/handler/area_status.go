package handler

import (
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"unicode/utf8"
)

// areaStatusKey adalah key di site_settings yang menyimpan status ketersediaan
// area. Nilainya string berisi JSON karena handler site bekerja dengan
// map[string]string, bukan objek nested.
const areaStatusKey = "area_status"

// AreaNames adalah daftar nama area resmi. Acuan tunggal untuk validasi
// reservasi maupun pengaturan area — jangan diduplikasi di tempat lain.
var AreaNames = []string{"Indoor", "Outdoor", "Indoor Smoking", "Co-working Space"}

// Status ketersediaan area.
const (
	AreaStateAvailable = "available"
	AreaStateLow       = "low"
	AreaStateFull      = "full"
)

// areaNoteMaxRunes membatasi panjang keterangan "hampir penuh". Cukup untuk
// teks bebas seperti "sisa 1 meja 2 kursi (tersedia 2 area)".
const areaNoteMaxRunes = 80

// AreaStatus adalah status satu area: tersedia, hampir penuh, atau penuh.
type AreaStatus struct {
	State string `json:"state"`
	Note  string `json:"note,omitempty"`
}

// ErrAreaNoteRequired dipakai saat state low tetapi keterangan kosong.
var ErrAreaNoteRequired = errors.New("keterangan wajib diisi saat status hampir penuh")

// validArea memastikan nama area dikenal oleh sistem reservasi.
func validArea(name string) bool {
	for _, a := range AreaNames {
		if a == name {
			return true
		}
	}
	return false
}

// defaultAreaStatus mengembalikan semua area berstatus tersedia.
func defaultAreaStatus() map[string]AreaStatus {
	out := make(map[string]AreaStatus, len(AreaNames))
	for _, name := range AreaNames {
		out[name] = AreaStatus{State: AreaStateAvailable}
	}
	return out
}

// cleanAreaStatus menyaring satu entri agar aman dibaca klien: nama dan state
// harus sah, keterangan hanya dipertahankan saat low. Mengembalikan false bila
// entri harus dibuang.
func cleanAreaStatus(name string, st AreaStatus) (AreaStatus, bool) {
	if !validArea(name) {
		return AreaStatus{}, false
	}
	st.State = strings.TrimSpace(st.State)
	st.Note = strings.TrimSpace(st.Note)
	switch st.State {
	case AreaStateAvailable, AreaStateFull:
		// Keterangan tidak relevan selain status hampir penuh.
		return AreaStatus{State: st.State}, true
	case AreaStateLow:
		return AreaStatus{State: AreaStateLow, Note: st.Note}, true
	default:
		return AreaStatus{State: AreaStateAvailable}, true
	}
}

// parseAreaStatus membaca nilai key area_status. Selalu mengembalikan 4 area
// resmi lengkap: entri rusak, hilang, atau tak dikenal diabaikan dan jatuh ke
// default tersedia, sehingga klien tidak pernah menerima objek parsial.
func parseAreaStatus(raw string) map[string]AreaStatus {
	out := defaultAreaStatus()
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return out
	}
	var in map[string]AreaStatus
	if err := json.Unmarshal([]byte(trimmed), &in); err != nil {
		return out
	}
	for name, st := range in {
		if cleaned, ok := cleanAreaStatus(name, st); ok {
			out[name] = cleaned
		}
	}
	return out
}

// validateAreaStatus memeriksa payload pengaturan area dari admin dan
// menormalkannya. Berbeda dengan parseAreaStatus yang permisif, fungsi ini
// menolak input salah supaya kesalahan ketik ketahuan, bukan hilang diam-diam.
func validateAreaStatus(in map[string]AreaStatus) (map[string]AreaStatus, error) {
	if len(in) != len(AreaNames) {
		return nil, fmt.Errorf("area harus lengkap (%d area)", len(AreaNames))
	}
	out := make(map[string]AreaStatus, len(AreaNames))
	for name, st := range in {
		if !validArea(name) {
			return nil, fmt.Errorf("area tidak dikenal: %s", name)
		}
		st.State = strings.TrimSpace(st.State)
		st.Note = strings.TrimSpace(st.Note)
		switch st.State {
		case AreaStateAvailable, AreaStateFull:
			out[name] = AreaStatus{State: st.State}
		case AreaStateLow:
			if st.Note == "" {
				return nil, fmt.Errorf("%s: %w", name, ErrAreaNoteRequired)
			}
			if utf8.RuneCountInString(st.Note) > areaNoteMaxRunes {
				return nil, fmt.Errorf("%s: keterangan maksimal %d karakter", name, areaNoteMaxRunes)
			}
			out[name] = AreaStatus{State: AreaStateLow, Note: st.Note}
		default:
			return nil, fmt.Errorf("%s: status tidak valid %q", name, st.State)
		}
	}
	return out, nil
}

// marshalAreaStatus mengubah hasil validasi menjadi string JSON untuk disimpan.
func marshalAreaStatus(in map[string]AreaStatus) (string, error) {
	b, err := json.Marshal(in)
	if err != nil {
		return "", fmt.Errorf("marshal area_status: %w", err)
	}
	return string(b), nil
}

// parseAreaPayload membaca payload area_status dari admin (string JSON),
// memvalidasinya, lalu mengembalikan string JSON ternormalisasi.
func parseAreaPayload(raw string) (string, error) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		// Kiriman kosong dianggap ingin mengembalikan semua area tersedia.
		return marshalAreaStatus(defaultAreaStatus())
	}
	var in map[string]AreaStatus
	if err := json.Unmarshal([]byte(trimmed), &in); err != nil {
		return "", fmt.Errorf("area_status bukan JSON valid: %w", err)
	}
	validated, err := validateAreaStatus(in)
	if err != nil {
		return "", err
	}
	return marshalAreaStatus(validated)
}
