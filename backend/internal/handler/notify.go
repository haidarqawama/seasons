package handler

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"strconv"
	"strings"
	"time"

	"seasonscoffee/backend/internal/fcm"
	"seasonscoffee/backend/internal/model"
	"seasonscoffee/backend/internal/repository"
)

// notifyTimeout adalah batas waktu total satu putaran notifikasi.
const notifyTimeout = 10 * time.Second

// notifier mengirim push FCM untuk event ke semua token device.
type notifier struct {
	sender  *fcm.Sender
	devices *repository.DeviceRepository
	log     *slog.Logger
}

// broadcast mengirim satu judul/body ke seluruh token. Token mati dibuang
// dari DB agar putaran berikutnya tidak sia-sia; kegagalan lain hanya log.
func (n *notifier) broadcast(ctx context.Context, title, body string, data map[string]string) {
	tokens, err := n.devices.List(ctx)
	if err != nil {
		n.log.Warn("gagal mengambil token device", slog.Any("error", err))
		return
	}
	if len(tokens) == 0 {
		return
	}
	for _, token := range tokens {
		err := n.sender.Send(ctx, token, title, body, data)
		if err == nil {
			continue
		}
		if errors.Is(err, fcm.ErrUnregistered) {
			if delErr := n.devices.Delete(ctx, token); delErr != nil {
				n.log.Warn("gagal menghapus token device mati",
					slog.String("token", token), slog.Any("error", delErr))
			}
			continue
		}
		n.log.Warn("kirim notifikasi FCM gagal",
			slog.String("token", token), slog.Any("error", err))
	}
}

// reservationNotification menyusun judul, body, dan data payload reservasi.
// Field type dipakai aplikasi kasir memilih tab tujuan ketuk notifikasi.
func reservationNotification(res model.Reservation) (string, string, map[string]string) {
	body := fmt.Sprintf("%s — %d tamu · %s · %s %s",
		res.Name, res.PartySize, res.Area, formatTanggalDMY(res.ReservedDate), res.ReservedTime)
	data := map[string]string{
		"type":           "reservation",
		"reservation_id": strconv.FormatInt(res.ID, 10),
	}
	return "Reservasi baru", body, data
}

// critiqueNotification menyusun judul, body, dan data payload kritik & saran.
func critiqueNotification(c repository.Critique) (string, string, map[string]string) {
	body := c.Name
	if s := clipRunes(c.Content, 80); s != "" {
		body += " — " + s
	}
	data := map[string]string{
		"type":         "critique",
		"critique_id": strconv.FormatInt(c.ID, 10),
	}
	return "Kritik & saran baru", body, data
}

// clipRunes memotong s maksimal n rune lalu menyelipkan elipsis.
func clipRunes(s string, n int) string {
	r := []rune(s)
	if len(r) <= n {
		return s
	}
	return string(r[:n]) + "…"
}

// notifyReservation mengirim notifikasi "Reservasi baru" ke seluruh token.
// Dipanggil dari goroutine terpisah: kegagalan di sini tidak boleh
// memengaruhi response guest.
func (n *notifier) notifyReservation(res model.Reservation) {
	ctx, cancel := context.WithTimeout(context.Background(), notifyTimeout)
	defer cancel()
	title, body, data := reservationNotification(res)
	n.broadcast(ctx, title, body, data)
}

// notifyCritique mengirim notifikasi "Kritik & saran baru" ke seluruh token.
// Dipanggil dari goroutine terpisah seperti notifyReservation.
func (n *notifier) notifyCritique(c repository.Critique) {
	ctx, cancel := context.WithTimeout(context.Background(), notifyTimeout)
	defer cancel()
	title, body, data := critiqueNotification(c)
	n.broadcast(ctx, title, body, data)
}

// waMessageNotification menyusun judul, body, dan data payload pesan WA masuk.
func waMessageNotification(m model.WAMessage) (string, string, map[string]string) {
	sender := strings.TrimSpace(m.SenderName)
	if sender == "" {
		sender, _, _ = strings.Cut(m.ChatJID, "@")
	}
	body := sender
	if s := clipRunes(strings.TrimSpace(m.Body), 80); s != "" {
		if body != "" {
			body += " — " + s
		} else {
			body = s
		}
	}
	data := map[string]string{
		"type":     "chat",
		"chat_jid": m.ChatJID,
	}
	return "Pesan WhatsApp baru", body, data
}

func (n *notifier) notifyWAMessage(m model.WAMessage) {
	ctx, cancel := context.WithTimeout(context.Background(), notifyTimeout)
	defer cancel()
	title, body, data := waMessageNotification(m)
	n.broadcast(ctx, title, body, data)
}

// NotifyWAMessage mengirim push FCM ketika ada pesan WhatsApp masuk.
func (h *Handler) NotifyWAMessage(m model.WAMessage) {
	if h.notifier != nil {
		go h.notifier.notifyWAMessage(m)
	}
}
