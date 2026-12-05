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
	"time"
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
	container *sqlstore.Container
	client    *whatsmeow.Client
	repo      *repository.WAMessageRepository
	log       *slog.Logger

	mu        sync.RWMutex
	connected bool
	phone     string
	qrCode    string
	qrActive  bool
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
		user, server, _ := strings.Cut(s, "@")
		if idx := strings.Index(user, ":"); idx >= 0 {
			user = user[:idx]
		}
		if server == types.HiddenUserServer {
			if user == "" {
				return "", errors.New("LID JID kosong")
			}
			return user + "@" + types.HiddenUserServer, nil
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

// IsPersonalJID memastikan JID adalah chat personal (@s.whatsapp.net atau @lid),
// bukan grup (@g.us), broadcast, atau newsletter.
func IsPersonalJID(jid string) bool {
	if jid == "" || jid == "status@broadcast" {
		return false
	}
	return strings.HasSuffix(jid, "@"+types.DefaultUserServer) ||
		strings.HasSuffix(jid, "@"+types.HiddenUserServer)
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

	dsn := fmt.Sprintf("file:%s?_pragma=foreign_keys(1)&_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)", storePath)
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
		container: container,
		client:    client,
		repo:      repo,
		log:       log,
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
		s.qrActive = true
		go s.consumeQR(qrChan)
	}

	if err := client.Connect(); err != nil {
		return nil, fmt.Errorf("connect whatsmeow: %w", err)
	}
	return s, nil
}

func (s *Service) consumeQR(qrChan <-chan whatsmeow.QRChannelItem) {
	defer func() {
		s.mu.Lock()
		s.qrActive = false
		s.mu.Unlock()
	}()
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
		if s.client != nil && s.client.Store != nil && s.client.Store.ID != nil {
			s.phone = s.client.Store.ID.User
		}
		phone := s.phone
		s.mu.Unlock()
		if s.log != nil {
			s.log.Info("WhatsApp terhubung", "phone", phone)
		}
	case *events.Disconnected:
		s.mu.Lock()
		s.connected = false
		s.mu.Unlock()
	case *events.LoggedOut:
		s.mu.Lock()
		s.connected = false
		s.phone = ""
		s.qrCode = ""
		s.qrActive = false
		s.mu.Unlock()
		go s.refreshQR()
	case *events.Message:
		chatJID := s.resolveChatJID(context.Background(), v.Info.Chat, v.Info.SenderAlt)
		if chatJID == "" {
			return
		}
		text, ok := ExtractTextMessage(v.Message)
		if !ok {
			return
		}
		if s.repo == nil {
			return
		}
		direction := "in"
		senderName := strings.TrimSpace(v.Info.PushName)
		if v.Info.IsFromMe {
			direction = "out"
			senderName = ""
		}
		msg := model.WAMessage{
			ChatJID:    chatJID,
			SenderName: senderName,
			Direction:  direction,
			Body:       text,
			WAMsgID:    v.Info.ID,
		}
		if !v.Info.Timestamp.IsZero() {
			msg.CreatedAt = v.Info.Timestamp.UTC()
		}
		inserted, err := s.repo.SaveIfNew(context.Background(), msg)
		if err != nil {
			if s.log != nil {
				s.log.Warn("gagal simpan pesan WA", "err", err, "jid", chatJID, "dir", direction)
			}
			return
		}
		go s.refreshContactAsync(chatJID, senderName)
		if !inserted || direction == "out" {
			return
		}
		if s.log != nil {
			s.log.Info("pesan WA masuk tersimpan", "jid", chatJID)
		}
		s.mu.RLock()
		onMsg := s.onMessage
		s.mu.RUnlock()
		if onMsg != nil {
			onMsg(msg)
		}
	case *events.HistorySync:
		s.syncHistory(v)
	}
}

// PickContactName memilih nama tampilan terbaik dari info kontak WhatsApp.
func PickContactName(info types.ContactInfo, fallback string) string {
	for _, candidate := range []string{info.FullName, info.FirstName, info.BusinessName, info.PushName, fallback} {
		if trimmed := strings.TrimSpace(candidate); trimmed != "" {
			return trimmed
		}
	}
	return ""
}

func (s *Service) refreshContact(ctx context.Context, chatJID, fallbackName string) {
	if s.repo == nil {
		return
	}
	s.mu.RLock()
	client := s.client
	s.mu.RUnlock()
	if client == nil {
		return
	}
	parsed, err := types.ParseJID(chatJID)
	if err != nil {
		return
	}
	name := strings.TrimSpace(fallbackName)
	if client.Store != nil && client.Store.Contacts != nil {
		if info, err := client.Store.Contacts.GetContact(ctx, parsed); err == nil {
			name = PickContactName(info, name)
		}
	}
	var avatarURL string
	if pic, err := client.GetProfilePictureInfo(ctx, parsed, &whatsmeow.GetProfilePictureParams{Preview: true}); err == nil && pic != nil {
		avatarURL = strings.TrimSpace(pic.URL)
	}
	if err := s.repo.UpsertContact(ctx, chatJID, name, avatarURL); err != nil && s.log != nil {
		s.log.Warn("gagal simpan kontak WA", "err", err, "jid", chatJID)
	}
}

func (s *Service) refreshContactAsync(chatJID, fallbackName string) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	s.refreshContact(ctx, chatJID, fallbackName)
}

func (s *Service) resolveChatJID(ctx context.Context, chat, alt types.JID) string {
	raw := chat.ToNonAD().String()
	if !IsPersonalJID(raw) {
		return ""
	}
	if chat.Server == types.HiddenUserServer {
		if alt.Server == types.DefaultUserServer && alt.User != "" {
			return alt.ToNonAD().String()
		}
		if s.client != nil && s.client.Store != nil && s.client.Store.LIDs != nil {
			if pn, err := s.client.Store.LIDs.GetPNForLID(ctx, chat.ToNonAD()); err == nil && pn.User != "" {
				return pn.ToNonAD().String()
			}
		}
	}
	return raw
}

func (s *Service) syncHistory(v *events.HistorySync) {
	if v == nil || v.Data == nil || s.repo == nil {
		return
	}
	ctx := context.Background()
	saved := 0
	type contactSeed struct {
		jid  string
		name string
	}
	var contacts []contactSeed
	seenContacts := map[string]bool{}
	for _, conv := range v.Data.GetConversations() {
		chatJID := strings.TrimSpace(conv.GetPnJID())
		if chatJID == "" {
			chatJID = strings.TrimSpace(conv.GetID())
		}
		parsed, err := types.ParseJID(chatJID)
		if err != nil {
			continue
		}
		resolved := s.resolveChatJID(ctx, parsed, types.EmptyJID)
		if resolved == "" {
			continue
		}
		convName := strings.TrimSpace(conv.GetName())
		if !seenContacts[resolved] && len(contacts) < 20 {
			seenContacts[resolved] = true
			contacts = append(contacts, contactSeed{jid: resolved, name: convName})
		}
		for _, item := range conv.GetMessages() {
			webMsg := item.GetMessage()
			if webMsg == nil {
				continue
			}
			text, ok := ExtractTextMessage(webMsg.GetMessage())
			if !ok {
				continue
			}
			direction := "in"
			senderName := strings.TrimSpace(webMsg.GetPushName())
			if senderName == "" {
				senderName = convName
			}
			if webMsg.GetKey().GetFromMe() {
				direction = "out"
				senderName = ""
			}
			var createdAt time.Time
			if ts := webMsg.GetMessageTimestamp(); ts > 0 {
				createdAt = time.Unix(int64(ts), 0).UTC()
			}
			inserted, err := s.repo.SaveIfNew(ctx, model.WAMessage{
				ChatJID:    resolved,
				SenderName: senderName,
				Direction:  direction,
				Body:       text,
				WAMsgID:    webMsg.GetKey().GetID(),
				CreatedAt:  createdAt,
			})
			if err != nil {
				if s.log != nil {
					s.log.Warn("gagal simpan history WA", "err", err, "jid", resolved)
				}
				continue
			}
			if inserted {
				saved++
			}
		}
	}
	if s.log != nil && saved > 0 {
		s.log.Info("sinkronisasi history WA selesai", "saved", saved)
	}
	if len(contacts) > 0 {
		go func() {
			for _, c := range contacts {
				cctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
				s.refreshContact(cctx, c.jid, c.name)
				cancel()
			}
		}()
	}
}

// Status mengembalikan kondisi koneksi saat ini beserta kode QR bila belum tertaut.
// Bila QR sebelumnya kadaluwarsa (timeout) dan device belum tertaut, memicu
// pengambilan QR baru di latar belakang agar kasir tidak stuck loading.
func (s *Service) Status() Status {
	s.mu.RLock()
	st := Status{
		Connected: s.connected,
		Phone:     s.phone,
		QRCode:    s.qrCode,
	}
	needQR := !s.connected && s.qrCode == "" && !s.qrActive && s.client != nil && s.client.Store.ID == nil
	s.mu.RUnlock()
	if needQR {
		go s.refreshQR()
	}
	return st
}

func (s *Service) refreshQR() {
	s.mu.Lock()
	if s.connected || s.qrCode != "" || s.qrActive || s.client == nil || s.client.Store.ID != nil {
		s.mu.Unlock()
		return
	}
	s.qrActive = true
	oldClient := s.client
	container := s.container
	s.mu.Unlock()

	oldClient.Disconnect()

	// Setelah Logout/LoggedOut, deviceStore lama berstatus deleted ("invalid use of
	// deleted device") sehingga wajib membuat client baru dari deviceStore baru.
	client := oldClient
	if container != nil {
		deviceStore, err := container.GetFirstDevice(context.Background())
		if err != nil || deviceStore == nil {
			deviceStore = container.NewDevice()
		}
		client = whatsmeow.NewClient(deviceStore, waLog.Noop)
		client.AddEventHandler(s.handleEvent)
		s.mu.Lock()
		s.client = client
		s.mu.Unlock()
	}

	qrChan, err := client.GetQRChannel(context.Background())
	if err != nil {
		if s.log != nil {
			s.log.Warn("gagal ambil ulang QR channel whatsmeow", "err", err)
		}
		s.mu.Lock()
		s.qrActive = false
		s.mu.Unlock()
		return
	}
	go s.consumeQR(qrChan)
	if err := client.Connect(); err != nil {
		if s.log != nil {
			s.log.Warn("gagal connect ulang whatsmeow untuk QR", "err", err)
		}
		s.mu.Lock()
		s.qrActive = false
		s.mu.Unlock()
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
	s.mu.RLock()
	client := s.client
	container := s.container
	s.mu.RUnlock()
	if client == nil {
		return nil
	}
	err := client.Logout(ctx)
	if err != nil && container != nil && client.Store != nil {
		// Jika websocket sudah putus saat logout, hapus device lokal agar sesi bersih.
		_ = container.DeleteDevice(ctx, client.Store)
	}
	s.mu.Lock()
	s.connected = false
	s.phone = ""
	s.qrCode = ""
	s.qrActive = false
	s.mu.Unlock()
	s.refreshQR()
	return err
}

// Close menutup koneksi client WhatsApp secara bersih.
func (s *Service) Close() {
	if s.client != nil {
		s.client.Disconnect()
	}
}
