package handler

import (
	"strings"
	"testing"

	"seasonscoffee/backend/internal/model"
	"seasonscoffee/backend/internal/repository"
)

func TestCritiqueNotification(t *testing.T) {
	c := repository.Critique{
		ID:      42,
		Name:    "Ani",
		Content: strings.Repeat("x", 200),
	}
	title, body, data := critiqueNotification(c)

	if title != "Kritik & saran baru" {
		t.Errorf("title = %q, want %q", title, "Kritik & saran baru")
	}
	if !strings.HasPrefix(body, "Ani — ") {
		t.Errorf("body = %q, want prefix %q", body, "Ani — ")
	}
	if got := len([]rune(body)); got > 120 {
		t.Errorf("len(body) = %d rune, want <= 120", got)
	}
	if !strings.HasSuffix(body, "…") {
		t.Errorf("body panjang harus dielipsis, got tail %q", body[len(body)-3:])
	}
	if data["type"] != "critique" {
		t.Errorf("data[type] = %q, want %q", data["type"], "critique")
	}
	if data["critique_id"] != "42" {
		t.Errorf("data[critique_id] = %q, want %q", data["critique_id"], "42")
	}
}

func TestCritiqueNotificationPendekTanpaElipsis(t *testing.T) {
	c := repository.Critique{ID: 1, Name: "Budi", Content: "enak sekali"}
	_, body, data := critiqueNotification(c)

	if strings.Contains(body, "…") {
		t.Errorf("body pendek tidak boleh dielipsis, got %q", body)
	}
	if body != "Budi — enak sekali" {
		t.Errorf("body = %q, want %q", body, "Budi — enak sekali")
	}
	if data["type"] != "critique" {
		t.Errorf("data[type] = %q, want %q", data["type"], "critique")
	}
}

func TestReservationNotificationType(t *testing.T) {
	_, _, data := reservationNotification(model.Reservation{ID: 7})
	if data["type"] != "reservation" {
		t.Errorf("data[type] = %q, want %q", data["type"], "reservation")
	}
	if data["reservation_id"] != "7" {
		t.Errorf("data[reservation_id] = %q, want %q", data["reservation_id"], "7")
	}
}
