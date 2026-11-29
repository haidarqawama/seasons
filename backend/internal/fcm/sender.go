// Package fcm mengirim push notification lewat Firebase Cloud Messaging
// HTTP v1 tanpa SDK: exchange JWT service account → access token, lalu
// POST messages:send.
package fcm

import (
	"bytes"
	"context"
	"crypto/rsa"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

// ErrUnregistered menandai token device sudah mati (FCM 404 / UNREGISTERED /
// INVALID_ARGUMENT "token dead"). Caller sebaiknya menghapus token dari DB.
var ErrUnregistered = errors.New("fcm: token device tidak terdaftar")

const (
	// fcmScope adalah OAuth scope untuk kirim pesan FCM.
	fcmScope = "https://www.googleapis.com/auth/firebase.messaging"
	// tokenTTL masa berlaku JWT grant (±50 menit, sesuai batas Google).
	tokenTTL = 50 * time.Minute
	// tokenRefreshSkew mulai refresh access token sebelum benar-benar habis.
	tokenRefreshSkew = 5 * time.Minute
	// maxResponseBytes membatasi respons HTTP yang dibaca (1 MiB).
	maxResponseBytes = 1 << 20
)

// serviceAccount adalah isi file JSON service account Firebase.
type serviceAccount struct {
	Type        string `json:"type"`
	ProjectID   string `json:"project_id"`
	PrivateKey  string `json:"private_key"`
	ClientEmail string `json:"client_email"`
	TokenURI    string `json:"token_uri"`
}

// grantClaims adalah payload JWT untuk exchange token OAuth Google.
type grantClaims struct {
	Scope string `json:"scope,omitempty"`
	// Aud harus string polos: jwt.ClaimStrings marshal ke array JSON dan
	// Google token endpoint menolaknya dengan "Failed audience check".
	Aud string `json:"aud"`
	jwt.RegisteredClaims
}

// Sender mengirim pesan FCM per project, dengan access token di-cache.
type Sender struct {
	projectID   string
	clientEmail string
	tokenURI    string
	key         *rsa.PrivateKey
	httpClient  *http.Client
	// messagingURL bisa di-override lewat field unexported saat tes.
	messagingURL string

	mu          sync.Mutex
	accessToken string
	tokenExpiry time.Time
}

// NewSender memuat file service account lalu menyusun FCM v1 client.
// Path kosong atau isi tidak valid → error; tidak ada HTTP di langkah ini.
func NewSender(serviceAccountPath string) (*Sender, error) {
	raw, err := os.ReadFile(serviceAccountPath)
	if err != nil {
		return nil, fmt.Errorf("baca service account: %w", err)
	}
	var sa serviceAccount
	if err := json.Unmarshal(raw, &sa); err != nil {
		return nil, fmt.Errorf("parse service account: %w", err)
	}
	if sa.Type != "service_account" {
		return nil, fmt.Errorf("type service account = %q, ingin service_account", sa.Type)
	}
	if sa.ProjectID == "" || sa.ClientEmail == "" || sa.TokenURI == "" || sa.PrivateKey == "" {
		return nil, errors.New("service account tidak lengkap (project_id/client_email/token_uri/private_key)")
	}
	key, err := jwt.ParseRSAPrivateKeyFromPEM([]byte(sa.PrivateKey))
	if err != nil {
		return nil, fmt.Errorf("parse private key: %w", err)
	}

	return &Sender{
		projectID:    sa.ProjectID,
		clientEmail:  sa.ClientEmail,
		tokenURI:     sa.TokenURI,
		key:          key,
		httpClient:   &http.Client{Timeout: 15 * time.Second},
		messagingURL: fmt.Sprintf("https://fcm.googleapis.com/v1/projects/%s/messages:send", sa.ProjectID),
	}, nil
}

// token mengembalikan access token OAuth, exchange JWT bila cache kosong
// atau sudah mendekati kedaluwarsa.
func (s *Sender) token(ctx context.Context) (string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if s.accessToken != "" && time.Now().Before(s.tokenExpiry.Add(-tokenRefreshSkew)) {
		return s.accessToken, nil
	}

	now := time.Now()
	claims := grantClaims{
		Scope: fcmScope,
		Aud:   s.tokenURI,
		RegisteredClaims: jwt.RegisteredClaims{
			Issuer:    s.clientEmail,
			Subject:   s.clientEmail,
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(now.Add(tokenTTL)),
		},
	}
	assertion, err := jwt.NewWithClaims(jwt.SigningMethodRS256, claims).SignedString(s.key)
	if err != nil {
		return "", fmt.Errorf("tanda tangani JWT grant: %w", err)
	}

	form := url.Values{
		"grant_type": {"urn:ietf:params:oauth:grant-type:jwt-bearer"},
		"assertion":  {assertion},
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, s.tokenURI,
		strings.NewReader(form.Encode()))
	if err != nil {
		return "", fmt.Errorf("buat request token: %w", err)
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return "", fmt.Errorf("exchange token: %w", err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(io.LimitReader(resp.Body, maxResponseBytes))
	if err != nil {
		return "", fmt.Errorf("baca respons token: %w", err)
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return "", fmt.Errorf("exchange token HTTP %d: %s", resp.StatusCode, strings.TrimSpace(string(body)))
	}

	var tr struct {
		AccessToken string `json:"access_token"`
		ExpiresIn   int    `json:"expires_in"`
	}
	if err := json.Unmarshal(body, &tr); err != nil {
		return "", fmt.Errorf("parse respons token: %w", err)
	}
	if tr.AccessToken == "" {
		return "", errors.New("respons token tidak memuat access_token")
	}
	if tr.ExpiresIn <= 0 {
		tr.ExpiresIn = 3600
	}

	s.accessToken = tr.AccessToken
	s.tokenExpiry = now.Add(time.Duration(tr.ExpiresIn) * time.Second)
	return s.accessToken, nil
}

// Send mengirim pesan notification (plus data opsional) ke satu device token.
// Token device mati dipetakan ke ErrUnregistered; error lain membawa body
// respons FCM untuk di-log.
func (s *Sender) Send(ctx context.Context, deviceToken, title, body string, data map[string]string) error {
	if strings.TrimSpace(deviceToken) == "" {
		return errors.New("fcm: device token kosong")
	}
	accessToken, err := s.token(ctx)
	if err != nil {
		return err
	}

	payload, err := json.Marshal(map[string]any{
		"message": map[string]any{
			"token":        deviceToken,
			"notification": map[string]string{"title": title, "body": body},
			// Small icon monochrome (drawable ic_notification di APK kasir);
			// default icon launcher tampak kotak putih di status bar.
			"android": map[string]any{
				"priority": "HIGH",
				"notification": map[string]string{
					"icon":       "ic_notification",
					"channel_id": "reservations",
				},
			},
			"data": data,
		},
	})
	if err != nil {
		return fmt.Errorf("encode pesan FCM: %w", err)
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, s.messagingURL, bytes.NewReader(payload))
	if err != nil {
		return fmt.Errorf("buat request FCM: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+accessToken)

	resp, err := s.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("kirim FCM: %w", err)
	}
	defer resp.Body.Close()

	respBody, err := io.ReadAll(io.LimitReader(resp.Body, maxResponseBytes))
	if err != nil {
		return fmt.Errorf("baca respons FCM: %w", err)
	}
	if resp.StatusCode >= 200 && resp.StatusCode < 300 {
		return nil
	}
	if isUnregistered(resp.StatusCode, respBody) {
		return fmt.Errorf("%w (HTTP %d): %s", ErrUnregistered, resp.StatusCode,
			strings.TrimSpace(string(respBody)))
	}
	return fmt.Errorf("kirim FCM HTTP %d: %s", resp.StatusCode, strings.TrimSpace(string(respBody)))
}

// isUnregistered memeriksa apakah respons error FCM berarti token device
// sudah mati: 404, kode UNREGISTERED, atau INVALID_ARGUMENT yang menolak
// registration token.
func isUnregistered(status int, body []byte) bool {
	if status == http.StatusNotFound {
		return true
	}
	var payload struct {
		Error struct {
			Code    int    `json:"code"`
			Status  string `json:"status"`
			Message string `json:"message"`
			Details []struct {
				ErrorCode string `json:"errorCode"`
			} `json:"details"`
		} `json:"error"`
	}
	if err := json.Unmarshal(body, &payload); err != nil {
		return false
	}
	if payload.Error.Code == http.StatusNotFound || payload.Error.Status == "NOT_FOUND" {
		return true
	}
	for _, d := range payload.Error.Details {
		if d.ErrorCode == "UNREGISTERED" {
			return true
		}
	}
	if payload.Error.Status == "INVALID_ARGUMENT" {
		msg := strings.ToLower(payload.Error.Message)
		if strings.Contains(msg, "registration token") ||
			strings.Contains(msg, "unregistered") ||
			strings.Contains(msg, "not a valid fcm") {
			return true
		}
	}
	return false
}
