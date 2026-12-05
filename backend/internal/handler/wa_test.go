package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"

	"seasonscoffee/backend/internal/config"
	"seasonscoffee/backend/internal/db"
	"seasonscoffee/backend/internal/model"
	"seasonscoffee/backend/internal/repository"
	"seasonscoffee/backend/internal/wa"
	"seasonscoffee/backend/migrations"
)

type mockWASender struct {
	status      wa.Status
	sendErr     error
	logoutErr   error
	sentTarget  string
	sentText    string
	logoutCalls int
	repo        *repository.WAMessageRepository
}

func (m *mockWASender) Status() wa.Status {
	return m.status
}

func (m *mockWASender) SendText(ctx context.Context, phoneOrJID, text string) error {
	if m.sendErr != nil {
		return m.sendErr
	}
	m.sentTarget = phoneOrJID
	m.sentText = text
	if m.repo != nil {
		jid, err := wa.NormalizePhoneToJID(phoneOrJID)
		if err != nil {
			return err
		}
		_, err = m.repo.Save(ctx, model.WAMessage{
			ChatJID:   jid,
			Direction: "out",
			Body:      text,
			WAMsgID:   "mock-out-1",
		})
		return err
	}
	return nil
}

func (m *mockWASender) Logout(ctx context.Context) error {
	m.logoutCalls++
	return m.logoutErr
}

func newWAHandlerTestEnv(t *testing.T, sender wa.Sender) (*Handler, *repository.WAMessageRepository) {
	t.Helper()
	conn, err := db.Open(t.TempDir() + "/wa_test.db")
	if err != nil {
		t.Fatalf("open db: %v", err)
	}
	t.Cleanup(func() { _ = conn.Close() })
	if err := db.Migrate(context.Background(), conn, migrations.FS); err != nil {
		t.Fatalf("migrate: %v", err)
	}
	waRepo := repository.NewWAMessageRepository(conn)
	siteRepo := repository.NewSiteRepository(conn)
	h := New(Deps{
		Config: &config.Config{
			JWTSecret:   "test-secret",
			WACafePhone: "6282330741950",
		},
		Logger:     slog.New(slog.NewTextHandler(io.Discard, nil)),
		Site:       siteRepo,
		WAMessages: waRepo,
		WA:         sender,
	})
	return h, waRepo
}

func TestAdminWAStatusAndLogout(t *testing.T) {
	t.Run("wa nil returns disconnected", func(t *testing.T) {
		h, _ := newWAHandlerTestEnv(t, nil)
		req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/wa/status", nil)
		rec := httptest.NewRecorder()
		h.AdminWAStatus(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
		}
		var st wa.Status
		if err := json.Unmarshal(rec.Body.Bytes(), &st); err != nil {
			t.Fatalf("decode: %v", err)
		}
		if st.Connected {
			t.Fatalf("expected connected=false")
		}
	})

	t.Run("wa connected returns status", func(t *testing.T) {
		mock := &mockWASender{status: wa.Status{Connected: true, Phone: "6282330741950"}}
		h, _ := newWAHandlerTestEnv(t, mock)
		req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/wa/status", nil)
		rec := httptest.NewRecorder()
		h.AdminWAStatus(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d", rec.Code)
		}
		var st wa.Status
		_ = json.Unmarshal(rec.Body.Bytes(), &st)
		if !st.Connected || st.Phone != "6282330741950" {
			t.Fatalf("unexpected status: %+v", st)
		}
	})

	t.Run("logout calls sender", func(t *testing.T) {
		mock := &mockWASender{}
		h, _ := newWAHandlerTestEnv(t, mock)
		req := httptest.NewRequest(http.MethodPost, "/api/v1/admin/wa/logout", nil)
		rec := httptest.NewRecorder()
		h.AdminWALogout(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d: %s", rec.Code, rec.Body.String())
		}
		if mock.logoutCalls != 1 {
			t.Fatalf("expected 1 logout call, got %d", mock.logoutCalls)
		}
	})
}

func TestAdminWAChatsAndSend(t *testing.T) {
	ctx := context.Background()
	mock := &mockWASender{status: wa.Status{Connected: true, Phone: "6282330741950"}}
	h, repo := newWAHandlerTestEnv(t, mock)
	mock.repo = repo

	jid := "6281234567890@s.whatsapp.net"
	if _, err := repo.Save(ctx, model.WAMessage{
		ChatJID:    jid,
		SenderName: "Budi",
		Direction:  "in",
		Body:       "Halo min, konfirmasi reservasi",
		WAMsgID:    "in-1",
	}); err != nil {
		t.Fatalf("seed message: %v", err)
	}

	// List chats
	reqChats := httptest.NewRequest(http.MethodGet, "/api/v1/admin/wa/chats", nil)
	recChats := httptest.NewRecorder()
	h.AdminWAListChats(recChats, reqChats)
	if recChats.Code != http.StatusOK {
		t.Fatalf("list chats status %d: %s", recChats.Code, recChats.Body.String())
	}
	var chatsResp struct {
		Items []model.WAChatThread `json:"items"`
	}
	if err := json.Unmarshal(recChats.Body.Bytes(), &chatsResp); err != nil {
		t.Fatalf("decode chats: %v", err)
	}
	if len(chatsResp.Items) != 1 || chatsResp.Items[0].ChatJID != jid {
		t.Fatalf("unexpected chats: %+v", chatsResp.Items)
	}
	if chatsResp.Items[0].UnreadCount != 1 {
		t.Fatalf("expected UnreadCount=1 before opening messages, got %d", chatsResp.Items[0].UnreadCount)
	}

	// List messages (otomatis MarkRead)
	reqMsgs := httptest.NewRequest(http.MethodGet, "/api/v1/admin/wa/chats/"+jid+"/messages", nil)
	reqMsgs.SetPathValue("jid", jid)
	recMsgs := httptest.NewRecorder()
	h.AdminWAListMessages(recMsgs, reqMsgs)
	if recMsgs.Code != http.StatusOK {
		t.Fatalf("list messages status %d: %s", recMsgs.Code, recMsgs.Body.String())
	}
	var msgsResp struct {
		Items         []model.WAMessage `json:"items"`
		LastReadMsgID int64             `json:"last_read_msg_id"`
	}
	_ = json.Unmarshal(recMsgs.Body.Bytes(), &msgsResp)
	if len(msgsResp.Items) != 1 || msgsResp.Items[0].Body != "Halo min, konfirmasi reservasi" {
		t.Fatalf("unexpected messages: %+v", msgsResp.Items)
	}
	if msgsResp.LastReadMsgID != 0 {
		t.Fatalf("expected last_read_msg_id=0 on first open, got %d", msgsResp.LastReadMsgID)
	}

	// Pesan masuk baru setelah dibaca → buka lagi harus kirim last_read_msg_id == id pesan pertama
	if _, err := repo.Save(ctx, model.WAMessage{
		ChatJID:    jid,
		SenderName: "Budi",
		Direction:  "in",
		Body:       "Pesan kedua",
		WAMsgID:    "in-2",
	}); err != nil {
		t.Fatalf("seed second message: %v", err)
	}
	reqMsgs2 := httptest.NewRequest(http.MethodGet, "/api/v1/admin/wa/chats/"+jid+"/messages", nil)
	reqMsgs2.SetPathValue("jid", jid)
	recMsgs2 := httptest.NewRecorder()
	h.AdminWAListMessages(recMsgs2, reqMsgs2)
	var msgsResp2 struct {
		Items         []model.WAMessage `json:"items"`
		LastReadMsgID int64             `json:"last_read_msg_id"`
	}
	_ = json.Unmarshal(recMsgs2.Body.Bytes(), &msgsResp2)
	if len(msgsResp2.Items) != 2 {
		t.Fatalf("expected 2 messages, got %d", len(msgsResp2.Items))
	}
	if msgsResp2.LastReadMsgID != msgsResp.Items[0].ID {
		t.Fatalf("expected last_read_msg_id=%d, got %d", msgsResp.Items[0].ID, msgsResp2.LastReadMsgID)
	}

	// Cek unread jadi 0 setelah ListMessages
	reqChats2 := httptest.NewRequest(http.MethodGet, "/api/v1/admin/wa/chats", nil)
	recChats2 := httptest.NewRecorder()
	h.AdminWAListChats(recChats2, reqChats2)
	var chatsResp2 struct {
		Items []model.WAChatThread `json:"items"`
	}
	_ = json.Unmarshal(recChats2.Body.Bytes(), &chatsResp2)
	if len(chatsResp2.Items) != 1 || chatsResp2.Items[0].UnreadCount != 0 {
		t.Fatalf("expected UnreadCount=0 after ListMessages, got %+v", chatsResp2.Items)
	}

	// Send empty body -> 400
	reqEmpty := httptest.NewRequest(http.MethodPost, "/api/v1/admin/wa/chats/"+jid+"/send", bytes.NewBufferString(`{"text":"   "}`))
	reqEmpty.SetPathValue("jid", jid)
	recEmpty := httptest.NewRecorder()
	h.AdminWASendMessage(recEmpty, reqEmpty)
	if recEmpty.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for empty text, got %d", recEmpty.Code)
	}

	// Send valid -> 200 and saved
	reqSend := httptest.NewRequest(http.MethodPost, "/api/v1/admin/wa/chats/"+jid+"/send", bytes.NewBufferString(`{"text":"Baik kak, ditunggu ya"}`))
	reqSend.SetPathValue("jid", jid)
	recSend := httptest.NewRecorder()
	h.AdminWASendMessage(recSend, reqSend)
	if recSend.Code != http.StatusOK {
		t.Fatalf("expected 200 for send, got %d: %s", recSend.Code, recSend.Body.String())
	}
	if mock.sentTarget != jid || mock.sentText != "Baik kak, ditunggu ya" {
		t.Fatalf("unexpected sent payload: %q %q", mock.sentTarget, mock.sentText)
	}
	msgsAfter, err := repo.ListMessages(ctx, jid, 10)
	if err != nil {
		t.Fatalf("list messages after send: %v", err)
	}
	if len(msgsAfter) != 3 || msgsAfter[2].Direction != "out" {
		t.Fatalf("expected 2 messages with out at end, got %+v", msgsAfter)
	}

	// Send error -> 502
	mock.sendErr = errors.New("wa offline")
	reqErr := httptest.NewRequest(http.MethodPost, "/api/v1/admin/wa/chats/"+jid+"/send", bytes.NewBufferString(`{"text":"Tes gagal"}`))
	reqErr.SetPathValue("jid", jid)
	recErr := httptest.NewRecorder()
	h.AdminWASendMessage(recErr, reqErr)
	if recErr.Code != http.StatusBadGateway {
		t.Fatalf("expected 502 on send error, got %d", recErr.Code)
	}
}

func TestPublicSiteIncludesWACafePhone(t *testing.T) {
	h, _ := newWAHandlerTestEnv(t, nil)
	req := httptest.NewRequest(http.MethodGet, "/api/v1/site", nil)
	rec := httptest.NewRecorder()
	h.PublicSite(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	var body map[string]string
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if body["wa_cafe_phone"] != "6282330741950" {
		t.Fatalf("expected wa_cafe_phone=6282330741950, got %q", body["wa_cafe_phone"])
	}
}
