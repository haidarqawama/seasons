package fcm

import (
	"crypto/rand"
	"crypto/rsa"
	"crypto/x509"
	"encoding/json"
	"encoding/pem"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"

	"github.com/golang-jwt/jwt/v5"
)

const (
	testClientEmail = "firebase-adminsdk-test@seasons-malang.iam.gserviceaccount.com"
	testProjectID   = "seasons-malang"
)

// mockFCM adalah mock token_uri + endpoint messages:send untuk tes.
type mockFCM struct {
	mu          sync.Mutex
	tokenCalls  int
	grantType   string
	assertion   string
	authHeader  string
	sendPayload []byte
	sendStatus  int
	sendBody    string
}

// newTestSender menulis service account RSA palsu ke file sementara lalu
// mengembalikan Sender yang menunjuk ke mock server, beserta public key-nya
// untuk verifikasi JWT grant.
func newTestSender(t *testing.T, mock *mockFCM) (*Sender, *rsa.PublicKey) {
	t.Helper()

	key, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatalf("generate RSA key: %v", err)
	}
	der, err := x509.MarshalPKCS8PrivateKey(key)
	if err != nil {
		t.Fatalf("marshal PKCS8: %v", err)
	}
	pemKey := pem.EncodeToMemory(&pem.Block{Type: "PRIVATE KEY", Bytes: der})

	mux := http.NewServeMux()
	mux.HandleFunc("/token", func(w http.ResponseWriter, r *http.Request) {
		if err := r.ParseForm(); err != nil {
			t.Errorf("parse form token: %v", err)
			http.Error(w, "bad form", http.StatusBadRequest)
			return
		}
		mock.mu.Lock()
		mock.tokenCalls++
		mock.grantType = r.Form.Get("grant_type")
		mock.assertion = r.Form.Get("assertion")
		mock.mu.Unlock()

		w.Header().Set("Content-Type", "application/json")
		_, _ = io.WriteString(w, `{"access_token":"test-access-token","expires_in":3600,"token_type":"Bearer"}`)
	})
	mux.HandleFunc("/send", func(w http.ResponseWriter, r *http.Request) {
		body, err := io.ReadAll(r.Body)
		if err != nil {
			t.Errorf("baca body send: %v", err)
		}
		mock.mu.Lock()
		mock.authHeader = r.Header.Get("Authorization")
		mock.sendPayload = body
		status, respBody := mock.sendStatus, mock.sendBody
		mock.mu.Unlock()

		if status == 0 {
			status = http.StatusOK
		}
		if respBody == "" {
			respBody = `{"name":"projects/seasons-malang/messages/0"}`
		}
		w.WriteHeader(status)
		_, _ = io.WriteString(w, respBody)
	})
	srv := httptest.NewServer(mux)
	t.Cleanup(srv.Close)

	path := filepath.Join(t.TempDir(), "service-account.json")
	sa := map[string]string{
		"type":         "service_account",
		"project_id":   testProjectID,
		"private_key":  string(pemKey),
		"client_email": testClientEmail,
		"token_uri":    srv.URL + "/token",
	}
	raw, err := json.Marshal(sa)
	if err != nil {
		t.Fatalf("encode service account: %v", err)
	}
	if err := os.WriteFile(path, raw, 0o600); err != nil {
		t.Fatalf("tulis service account: %v", err)
	}

	sender, err := NewSender(path)
	if err != nil {
		t.Fatalf("NewSender: %v", err)
	}
	sender.messagingURL = srv.URL + "/send"
	return sender, &key.PublicKey
}

// parseAssertion memverifikasi tanda tangan JWT grant lalu mengembalikan klaimnya.
func parseAssertion(t *testing.T, assertion string, pub *rsa.PublicKey) *grantClaims {
	t.Helper()
	claims := &grantClaims{}
	token, err := jwt.ParseWithClaims(assertion, claims, func(tok *jwt.Token) (any, error) {
		if _, ok := tok.Method.(*jwt.SigningMethodRSA); !ok {
			t.Errorf("alg assertion = %v, ingin RS256", tok.Header["alg"])
		}
		return pub, nil
	}, jwt.WithValidMethods([]string{"RS256"}))
	if err != nil {
		t.Fatalf("parse assertion: %v", err)
	}
	if !token.Valid {
		t.Fatal("assertion tidak valid")
	}
	return claims
}

// TestSendShapesGrantAndMessage memastikan Send menukar JWT grant yang benar
// lalu mengirim pesan dengan Bearer token dan body sesuai spesifikasi FCM v1.
func TestSendShapesGrantAndMessage(t *testing.T) {
	mock := &mockFCM{}
	sender, pub := newTestSender(t, mock)

	err := sender.Send(t.Context(), "device-token-abc", "Reservasi baru",
		"Budi — 4 tamu · Indoor · 2026-11-25 18:00",
		map[string]string{"reservation_id": "42"})
	if err != nil {
		t.Fatalf("Send: %v", err)
	}

	mock.mu.Lock()
	grantType, assertion := mock.grantType, mock.assertion
	authHeader, payload := mock.authHeader, mock.sendPayload
	tokenCalls := mock.tokenCalls
	mock.mu.Unlock()

	// Bentuk permintaan grant.
	if grantType != "urn:ietf:params:oauth:grant-type:jwt-bearer" {
		t.Errorf("grant_type = %q", grantType)
	}
	claims := parseAssertion(t, assertion, pub)
	if claims.Issuer != testClientEmail || claims.Subject != testClientEmail {
		t.Errorf("iss/sub = %q/%q, ingin %q", claims.Issuer, claims.Subject, testClientEmail)
	}
	if len(claims.Audience) == 0 {
		t.Error("aud kosong")
	} else if !strings.HasSuffix(claims.Audience[0], "/token") {
		t.Errorf("aud = %q, ingin token_uri mock", claims.Audience[0])
	}
	if claims.Scope != fcmScope {
		t.Errorf("scope = %q, ingin %q", claims.Scope, fcmScope)
	}
	if claims.ExpiresAt == nil || claims.IssuedAt == nil {
		t.Fatal("exp/iat tidak ada")
	}
	if ttl := claims.ExpiresAt.Time.Sub(claims.IssuedAt.Time); ttl != tokenTTL {
		t.Errorf("JWT TTL = %v, ingin %v", ttl, tokenTTL)
	}

	// Bentuk permintaan messages:send.
	if authHeader != "Bearer test-access-token" {
		t.Errorf("Authorization = %q", authHeader)
	}
	var msg struct {
		Message struct {
			Token        string `json:"token"`
			Notification struct {
				Title string `json:"title"`
				Body  string `json:"body"`
			} `json:"notification"`
			Data map[string]string `json:"data"`
		} `json:"message"`
	}
	if err := json.Unmarshal(payload, &msg); err != nil {
		t.Fatalf("parse payload send: %v (%s)", err, payload)
	}
	if msg.Message.Token != "device-token-abc" {
		t.Errorf("message.token = %q", msg.Message.Token)
	}
	if msg.Message.Notification.Title != "Reservasi baru" {
		t.Errorf("title = %q", msg.Message.Notification.Title)
	}
	if !strings.Contains(msg.Message.Notification.Body, "4 tamu") {
		t.Errorf("body = %q", msg.Message.Notification.Body)
	}
	if msg.Message.Data["reservation_id"] != "42" {
		t.Errorf("data.reservation_id = %q", msg.Message.Data["reservation_id"])
	}

	// Panggilan berikutnya memakai cache token (hanya 1 exchange).
	if err := sender.Send(t.Context(), "device-token-abc", "t", "b", nil); err != nil {
		t.Fatalf("Send kedua: %v", err)
	}
	mock.mu.Lock()
	secondCalls := mock.tokenCalls
	mock.mu.Unlock()
	if tokenCalls != 1 || secondCalls != 1 {
		t.Errorf("token exchange = %d kali, ingin 1 (cache)", secondCalls)
	}
}

// TestSendMapsUnregistered memastikan respons 404 UNREGISTERED dipetakan ke
// ErrUnregistered agar caller bisa menghapus token dari DB.
func TestSendMapsUnregistered(t *testing.T) {
	mock := &mockFCM{
		sendStatus: http.StatusNotFound,
		sendBody: `{"error":{"code":404,"message":"Requested entity was not found.","status":"NOT_FOUND",
			"details":[{"errorCode":"UNREGISTERED","errorMessage":"The registration token is not a valid FCM registration token"}]}}`,
	}
	sender, _ := newTestSender(t, mock)

	err := sender.Send(t.Context(), "dead-token", "Judul", "Isi", nil)
	if !errors.Is(err, ErrUnregistered) {
		t.Fatalf("error = %v, ingin ErrUnregistered", err)
	}
	if !strings.Contains(err.Error(), "404") {
		t.Errorf("error tidak memuat status HTTP: %v", err)
	}
}

// TestSendNon2xxMembawaBody memastikan error non-2xx (selain token mati)
// menyertakan body respons untuk keperluan log.
func TestSendNon2xxMembawaBody(t *testing.T) {
	mock := &mockFCM{
		sendStatus: http.StatusInternalServerError,
		sendBody:   `{"error":{"code":500,"message":"internal error","status":"INTERNAL"}}`,
	}
	sender, _ := newTestSender(t, mock)

	err := sender.Send(t.Context(), "tok", "t", "b", nil)
	if err == nil {
		t.Fatal("error = nil, ingin error non-2xx")
	}
	if errors.Is(err, ErrUnregistered) {
		t.Error("500 tidak boleh dipetakan ke ErrUnregistered")
	}
	if !strings.Contains(err.Error(), "internal error") {
		t.Errorf("error tidak memuat body respons: %v", err)
	}
}

// TestNewSenderValidasi memastikan file service account rusak/tidak valid
// langsung ditolak tanpa panggilan HTTP.
func TestNewSenderValidasi(t *testing.T) {
	if _, err := NewSender(filepath.Join(t.TempDir(), "tidak-ada.json")); err == nil {
		t.Error("file hilang seharusnya error")
	}

	path := filepath.Join(t.TempDir(), "rusak.json")
	if err := os.WriteFile(path, []byte(`{"type":"authorized_user"}`), 0o600); err != nil {
		t.Fatalf("tulis: %v", err)
	}
	if _, err := NewSender(path); err == nil {
		t.Error("type bukan service_account seharusnya error")
	}
}
