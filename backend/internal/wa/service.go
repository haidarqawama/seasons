// Package wa membungkus client WhatsApp (whatsmeow) untuk login QR,
// menerima pesan teks masuk, dan mengirim balasan atau notifikasi reservasi.
package wa

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"unicode"

	"go.mau.fi/whatsmeow"
	"go.mau.fi/whatsmeow/proto/waE2E"
	"go.mau.fi/whatsmeow/store/sqlstore"
	"go.mau.fi/whatsmeow/types"
	"go.mau.fi/whatsmeow/types/events"
	waLog "go.mau.fi/whatsmeow/util/log"
	"google.golang.org/protobuf/proto"
	_ "modernc.org/sqlite"

	"seasonscoffee/backend/internal/model"
	"seasonscoffee/backend/internal/repository"
)

// Status merangkum kondisi koneksi WhatsApp cafe.
type Status struct {
	Connected bool   `json:"connected"`
	Phone     string `json:"phone,omitempty"`
	QRCode    string `json:"qr_code,omitempty"`
}

// Sender mendefinisikan kontrak layanan WhatsApp untuk handler & test.
type Sender interface {
	SendText(ctx context.Context, phoneOrJID, text string) error
	Status() Status
	Logout(ctx context.Context) error
}

// Service mengelola lifecycle koneksi whatsmeow dan penyimpanan riwayat chat.
type Service struct {
	client *whatsmeow.Client
	repo   *repository.WAMessageRepository
	log    *slog.Logger

	mu        sync.RWMutex
	connected bool
	phone     string
	qrCode    string
	onMessage func(model.WAMessage)
}

// SetOnMessage memasang callback yang dipanggil saat pesan teks masuk tersimpan.
func (s *Service) SetOnMessage(fn func(model.WAMessage)) {
	s.mu.Lock()
	s.onMessage = fn
	s.mu.Unlock()
}

// NormalizePhoneToJID mengubah nomor HP Indonesia atau JID menjadi format
// `<digits>@s.whatsapp.net`.
func NormalizePhoneToJID(raw string) (string, error) {
	s := strings.TrimSpace(raw)
	if s == "" {
		return "", errors.New("nomor WhatsApp kosong")
	}
	if strings.Contains(s, "@") {
		if !IsPersonalJID(s) {
			return "", fmt.Errorf("JID bukan chat personal: %s", s)
		}
		user, _, _ := strings.Cut(s, "@")
		if idx := strings.Index(user, ":"); idx >= 0 {
			user = user[:idx]
		}
		if len(user) < 8 || len(user) > 15 {
			return "", errors.New("nomor JID tidak valid")
		}
		for _, r := range user {
			if r < '0' || r > '9' {
				return "", errors.New("nomor JID harus berisi digit")
			}
		}
		return user + "@" + types.DefaultUserServer, nil
	}

	var b strings.Builder
	for _, r := range s {
		if unicode.IsDigit(r) {
			b.WriteRune(r)
		}
	}
	digits := b.String()
	if strings.HasPrefix(digits, "0") {
		digits = "62" + digits[1:]
	} else if strings.HasPrefix(digits, "8") {
		digits = "62" + digits
	}
	if len(digits) < 9 || len(digits) > 15 {
		return "", fmt.Errorf("nomor WhatsApp tidak valid: %q", raw)
	}
	return digits + "@" + types.DefaultUserServer, nil
}

// IsPersonalJID memastikan JID adalah chat personal (@s.whatsapp.net),
// bukan grup (@g.us), broadcast, atau newsletter.
func IsPersonalJID(jid string) bool {
	if jid == "" || jid == "status@broadcast" {
		return false
	}
	return strings.HasSuffix(jid, "@"+types.DefaultUserServer)
}

// ExtractTextMessage mengambil isi pesan teks dari proto WhatsApp.
// Media, stiker, atau pesan kosong diabaikan.
func ExtractTextMessage(msg *waE2E.Message) (string, bool) {
	if msg == nil {
		return "", false
	}
	if msg.Conversation != nil {
		if txt := strings.TrimSpace(*msg.Conversation); txt != "" {
			return txt, true
		}
	}
	if msg.ExtendedTextMessage != nil && msg.ExtendedTextMessage.Text != nil {
		if txt := strings.TrimSpace(*msg.ExtendedTextMessage.Text); txt != "" {
			return txt, true
		}
	}
	return "", false
}

// NewService membuka store SQLite whatsmeow, memasang listener event, dan
// memulai koneksi di latar belakang.
func NewService(ctx context.Context, storePath string, repo *repository.WAMessageRepository, log *slog.Logger) (*Service, error) {
	if strings.TrimSpace(storePath) == "" {
		return nil, errors.New("WA_STORE_PATH kosong")
	}
	if dir := filepath.Dir(storePath); dir != "." && dir != "" {
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return nil, fmt.Errorf("buat direktori store WA: %w", err)
		}
	}

	dsn := fmt.Sprintf("file:%s?_pragma=foreign_keys(1)", storePath)
	container, err := sqlstore.New(ctx, "sqlite", dsn, waLog.Noop)
	if err != nil {
		return nil, fmt.Errorf("buka sqlstore whatsmeow: %w", err)
	}
	deviceStore, err := container.GetFirstDevice(ctx)
	if err != nil {
		return nil, fmt.Errorf("ambil device whatsmeow: %w", err)
	}

	client := whatsmeow.NewClient(deviceStore, waLog.Noop)
	if log == nil {
		log = slog.Default()
	}
	s := &Service{
		client: client,
		repo:   repo,
		log:    log,
	}
	if client.Store.ID != nil {
		s.phone = client.Store.ID.User
	}
	client.AddEventHandler(s.handleEvent)

	if client.Store.ID == nil {
		qrChan, err := client.GetQRChannel(ctx)
		if err != nil {
			return nil, fmt.Errorf("ambil QR channel whatsmeow: %w", err)
		}
		go s.consumeQR(qrChan)
	}

	if err := client.Connect(); err != nil {
		return nil, fmt.Errorf("connect whatsmeow: %w", err)
	}
	return s, nil
}

func (s *Service) consumeQR(qrChan <-chan whatsmeow.QRChannelItem) {
	for evt := range qrChan {
		s.mu.Lock()
		switch evt.Event {
		case "code":
			s.qrCode = evt.Code
			s.connected = false
		case "success":
			s.qrCode = ""
			s.connected = true
			if s.client.Store.ID != nil {
				s.phone = s.client.Store.ID.User
			}
		default:
			s.qrCode = ""
		}
		s.mu.Unlock()
	}
}

func (s *Service) handleEvent(evt any) {
	switch v := evt.(type) {
	case *events.Connected:
		s.mu.Lock()
		s.connected = true
		s.qrCode = ""
		if s.client.Store.ID != nil {
			s.phone = s.client.Store.ID.User
		}
		s.mu.Unlock()
	case *events.Disconnected:
		s.mu.Lock()
		s.connected = false
		s.mu.Unlock()
	case *events.LoggedOut:
		s.mu.Lock()
		s.connected = false
		s.phone = ""
		s.qrCode = ""
		s.mu.Unlock()
	case *events.Message:
		if v.Info.IsFromMe {
			return
		}
		chatJID := v.Info.Chat.ToNonAD().String()
		if !IsPersonalJID(chatJID) {
			return
		}
		text, ok := ExtractTextMessage(v.Message)
		if !ok {
			return
		}
		if s.repo == nil {
			return
		}
		msg := model.WAMessage{
			ChatJID:    chatJID,
			SenderName: strings.TrimSpace(v.Info.PushName),
			Direction:  "in",
			Body:       text,
			WAMsgID:    v.Info.ID,
		}
		if _, err := s.repo.Save(context.Background(), msg); err != nil {
			s.log.Warn("gagal simpan pesan WA masuk", "err", err, "jid", chatJID)
			return
		}
		s.mu.RLock()
		onMsg := s.onMessage
		s.mu.RUnlock()
		if onMsg != nil {
			onMsg(msg)
		}
	}
}

// Status mengembalikan kondisi koneksi saat ini beserta kode QR bila belum tertaut.
func (s *Service) Status() Status {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return Status{
		Connected: s.connected,
		Phone:     s.phone,
		QRCode:    s.qrCode,
	}
}

// SendText mengirim pesan teks ke nomor HP atau JID lalu menyimpannya ke DB.
func (s *Service) SendText(ctx context.Context, phoneOrJID, text string) error {
	body := strings.TrimSpace(text)
	if body == "" {
		return errors.New("isi pesan kosong")
	}
	jidStr, err := NormalizePhoneToJID(phoneOrJID)
	if err != nil {
		return err
	}
	if !s.client.IsConnected() || s.client.Store.ID == nil {
		return errors.New("WhatsApp belum terhubung — silakan scan QR di menu Chat")
	}
	jid, err := types.ParseJID(jidStr)
	if err != nil {
		return fmt.Errorf("JID tidak valid: %w", err)
	}
	resp, err := s.client.SendMessage(ctx, jid, &waE2E.Message{
		Conversation: proto.String(body),
	})
	if err != nil {
		return fmt.Errorf("kirim pesan WA: %w", err)
	}
	if s.repo != nil {
		if _, err := s.repo.Save(ctx, model.WAMessage{
			ChatJID:   jidStr,
			Direction: "out",
			Body:      body,
			WAMsgID:   resp.ID,
		}); err != nil {
			s.log.Warn("gagal simpan pesan WA keluar", "err", err, "jid", jidStr)
		}
	}
	return nil
}

// Logout memutuskan sesi WhatsApp yang sedang tertaut lalu memicu QR baru
// agar kasir dapat langsung scan ulang tanpa restart backend.
func (s *Service) Logout(ctx context.Context) error {
	if s.client == nil {
		return nil
	}
	err := s.client.Logout(ctx)
	s.mu.Lock()
	s.connected = false
	s.phone = ""
	s.qrCode = ""
	s.mu.Unlock()
	if err != nil {
		return err
	}
	s.client.Disconnect()
	if qrChan, qerr := s.client.GetQRChannel(context.Background()); qerr == nil {
		go s.consumeQR(qrChan)
		if cerr := s.client.Connect(); cerr != nil && s.log != nil {
			s.log.Warn("gagal reconnect setelah logout WA", "err", cerr)
		}
	}
	return nil
}

// Close menutup koneksi client WhatsApp secara bersih.
func (s *Service) Close() {
	if s.client != nil {
		s.client.Disconnect()
	}
}
