package model

import "time"

// Reservation adalah reservasi (RSVP) tamu.
type Reservation struct {
	ID           int64     `json:"id"`
	Name         string    `json:"name"`
	Phone        string    `json:"phone"`
	PartySize    int       `json:"party_size"`
	ReservedDate string    `json:"reserved_date"` // YYYY-MM-DD
	ReservedTime string    `json:"reserved_time"` // HH:MM
	Area         string    `json:"area"`          // Indoor | Outdoor | Indoor Smoking | Co-working Space
	Note         string    `json:"note"`
	Status       string    `json:"status"` // new|confirmed|done|cancelled
	CreatedAt    time.Time `json:"created_at"`
}
