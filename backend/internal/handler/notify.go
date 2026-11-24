package handler

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"strconv"
	"time"

	"seasonscoffee/backend/internal/fcm"
	"seasonscoffee/backend/internal/model"
	"seasonscoffee/backend/internal/repository"
)

// notifyTimeout adalah batas waktu total satu putaran notifikasi reservasi.
const notifyTimeout = 10 * time.Second

// notifier mengirim push FCM untuk event reservasi ke semua token device.
type notifier struct {
	sender  *fcm.Sender
	devices *repository.DeviceRepository
	log     *slog.Logger
}

// notifyReservation mengirim notifikasi "Reservasi baru" ke seluruh token.
// Dipanggil dari goroutine terpisah: kegagalan di sini tidak boleh
// memengaruhi response guest.
func (n *notifier) notifyReservation(res model.Reservation) {
	ctx, cancel := context.WithTimeout(context.Background(), notifyTimeout)
	defer cancel()

	tokens, err := n.devices.List(ctx)
	if err != nil {
		n.log.Warn("gagal mengambil token device", slog.Any("error", err))
		return
	}
	if len(tokens) == 0 {
		return
	}

	body := fmt.Sprintf("%s — %d tamu · %s · %s %s",
		res.Name, res.PartySize, res.Area, res.ReservedDate, res.ReservedTime)
	data := map[string]string{"reservation_id": strconv.FormatInt(res.ID, 10)}

	for _, token := range tokens {
		err := n.sender.Send(ctx, token, "Reservasi baru", body, data)
		if err == nil {
			continue
		}
		if errors.Is(err, fcm.ErrUnregistered) {
			// Token mati: buang dari DB agar putaran berikutnya tidak sia-sia.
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
