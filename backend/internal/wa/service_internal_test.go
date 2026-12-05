package wa

import (
	"context"
	"testing"
	"time"

	"go.mau.fi/whatsmeow"
	"go.mau.fi/whatsmeow/proto/waCommon"
	"go.mau.fi/whatsmeow/proto/waE2E"
	"go.mau.fi/whatsmeow/proto/waHistorySync"
	"go.mau.fi/whatsmeow/proto/waWeb"
	"go.mau.fi/whatsmeow/types"
	"go.mau.fi/whatsmeow/types/events"
	"google.golang.org/protobuf/proto"

	"seasonscoffee/backend/internal/db"
	"seasonscoffee/backend/internal/model"
	"seasonscoffee/backend/internal/repository"
	"seasonscoffee/backend/migrations"
)

func TestConsumeQR_ResetsActiveOnTimeout(t *testing.T) {
	s := &Service{qrActive: true}
	ch := make(chan whatsmeow.QRChannelItem, 2)
	done := make(chan struct{})
	go func() {
		s.consumeQR(ch)
		close(done)
	}()

	ch <- whatsmeow.QRChannelItem{Event: "code", Code: "qr-awal"}
	deadline := time.Now().Add(time.Second)
	for time.Now().Before(deadline) {
		if s.Status().QRCode == "qr-awal" {
			break
		}
		time.Sleep(5 * time.Millisecond)
	}
	if got := s.Status().QRCode; got != "qr-awal" {
		t.Fatalf("QRCode = %q, want %q", got, "qr-awal")
	}

	ch <- whatsmeow.QRChannelItem{Event: "timeout"}
	close(ch)
	<-done

	st := s.Status()
	if st.QRCode != "" || st.Connected {
		t.Fatalf("status setelah timeout = %+v, want kosong & disconnected", st)
	}
	s.mu.RLock()
	active := s.qrActive
	s.mu.RUnlock()
	if active {
		t.Fatalf("qrActive masih true setelah qrChan ditutup")
	}
}

func newTestWADB(t *testing.T) *repository.WAMessageRepository {
	t.Helper()
	ctx := context.Background()
	conn, err := db.Open(t.TempDir() + "/wa_evt.db")
	if err != nil {
		t.Fatalf("db.Open: %v", err)
	}
	t.Cleanup(func() { _ = conn.Close() })
	if err := db.Migrate(ctx, conn, migrations.FS); err != nil {
		t.Fatalf("db.Migrate: %v", err)
	}
	return repository.NewWAMessageRepository(conn)
}

func TestHandleEvent_LIDAndHistorySync(t *testing.T) {
	repo := newTestWADB(t)
	var notifCount int
	s := &Service{
		repo: repo,
		onMessage: func(model.WAMessage) {
			notifCount++
		},
	}

	// 1. Pesan masuk dari akun @lid dengan SenderAlt nomor HP -> tersimpan sebagai @s.whatsapp.net & picu onMessage.
	s.handleEvent(&events.Message{
		Info: types.MessageInfo{
			MessageSource: types.MessageSource{
				Chat:      types.NewJID("9988776655", types.HiddenUserServer),
				Sender:    types.NewJID("9988776655", types.HiddenUserServer),
				SenderAlt: types.NewJID("6281234567890", types.DefaultUserServer),
			},
			ID:       "in-lid-1",
			PushName: "Rina",
		},
		Message: &waE2E.Message{Conversation: proto.String("Halo dari LID")},
	})
	if notifCount != 1 {
		t.Fatalf("notifCount = %d, want 1", notifCount)
	}
	msgs, err := repo.ListMessages(context.Background(), "6281234567890@s.whatsapp.net", 10)
	if err != nil || len(msgs) != 1 || msgs[0].Body != "Halo dari LID" {
		t.Fatalf("ListMessages PN from LID = %+v, err=%v", msgs, err)
	}

	// 2. Pesan masuk dari akun @lid tanpa SenderAlt -> tetap tersimpan sebagai @lid (tidak dibuang).
	s.handleEvent(&events.Message{
		Info: types.MessageInfo{
			MessageSource: types.MessageSource{
				Chat:   types.NewJID("1122334455", types.HiddenUserServer),
				Sender: types.NewJID("1122334455", types.HiddenUserServer),
			},
			ID:       "in-lid-2",
			PushName: "Dika",
		},
		Message: &waE2E.Message{Conversation: proto.String("Halo tanpa PN")},
	})
	msgsLid, err := repo.ListMessages(context.Background(), "1122334455@lid", 10)
	if err != nil || len(msgsLid) != 1 || msgsLid[0].Body != "Halo tanpa PN" {
		t.Fatalf("ListMessages raw LID = %+v, err=%v", msgsLid, err)
	}

	// 3. HistorySync -> simpan pesan lama personal tanpa memicu onMessage notif.
	ts := uint64(1733300000)
	s.handleEvent(&events.HistorySync{
		Data: &waHistorySync.HistorySync{
			Conversations: []*waHistorySync.Conversation{
				{
					ID:   proto.String("628555666777@s.whatsapp.net"),
					Name: proto.String("Andi"),
					Messages: []*waHistorySync.HistorySyncMsg{
						{
							Message: &waWeb.WebMessageInfo{
								Key: &waCommon.MessageKey{
									RemoteJID: proto.String("628555666777@s.whatsapp.net"),
									FromMe:    proto.Bool(false),
									ID:        proto.String("hist-1"),
								},
								MessageTimestamp: &ts,
								PushName:         proto.String("Andi"),
								Message:          &waE2E.Message{Conversation: proto.String("Pesan lama kemarin")},
							},
						},
					},
				},
				{
					ID: proto.String("120363000000@g.us"),
					Messages: []*waHistorySync.HistorySyncMsg{
						{
							Message: &waWeb.WebMessageInfo{
								Key:     &waCommon.MessageKey{ID: proto.String("grp-1")},
								Message: &waE2E.Message{Conversation: proto.String("Pesan grup diabaikan")},
							},
						},
					},
				},
			},
		},
	})
	if notifCount != 2 {
		t.Fatalf("HistorySync tidak boleh memicu onMessage; notifCount = %d, want 2", notifCount)
	}
	histMsgs, err := repo.ListMessages(context.Background(), "628555666777@s.whatsapp.net", 10)
	if err != nil || len(histMsgs) != 1 || histMsgs[0].Body != "Pesan lama kemarin" {
		t.Fatalf("ListMessages history = %+v, err=%v", histMsgs, err)
	}
}
