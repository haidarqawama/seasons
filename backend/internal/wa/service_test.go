package wa_test

import (
	"testing"

	"go.mau.fi/whatsmeow/proto/waE2E"
	"google.golang.org/protobuf/proto"

	"seasonscoffee/backend/internal/wa"
)

func TestNormalizePhoneToJID(t *testing.T) {
	cases := []struct {
		in      string
		want    string
		wantErr bool
	}{
		{"082330741950", "6282330741950@s.whatsapp.net", false},
		{"+62 812-3456-7890", "6281234567890@s.whatsapp.net", false},
		{"6281234567890@s.whatsapp.net", "6281234567890@s.whatsapp.net", false},
		{"12345678901234@lid", "12345678901234@lid", false},
		{"abcdefgh@s.whatsapp.net", "", true},
		{"8123456789", "628123456789@s.whatsapp.net", false},
		{"abc", "", true},
		{"081", "", true},
	}
	for _, tc := range cases {
		got, err := wa.NormalizePhoneToJID(tc.in)
		if tc.wantErr {
			if err == nil {
				t.Errorf("NormalizePhoneToJID(%q) = %q, want error", tc.in, got)
			}
			continue
		}
		if err != nil {
			t.Errorf("NormalizePhoneToJID(%q) error: %v", tc.in, err)
			continue
		}
		if got != tc.want {
			t.Errorf("NormalizePhoneToJID(%q) = %q, want %q", tc.in, got, tc.want)
		}
	}
}

func TestIsPersonalJID(t *testing.T) {
	cases := []struct {
		jid  string
		want bool
	}{
		{"6281234567890@s.whatsapp.net", true},
		{"12345678901234@lid", true},
		{"status@broadcast", false},
		{"120363000000@g.us", false},
		{"12345@newsletter", false},
		{"", false},
	}
	for _, tc := range cases {
		if got := wa.IsPersonalJID(tc.jid); got != tc.want {
			t.Errorf("IsPersonalJID(%q) = %v, want %v", tc.jid, got, tc.want)
		}
	}
}

func TestExtractTextMessage(t *testing.T) {
	if txt, ok := wa.ExtractTextMessage(nil); ok || txt != "" {
		t.Fatalf("nil: got (%q, %v), want empty/false", txt, ok)
	}
	conv := &waE2E.Message{Conversation: proto.String("  Halo kak  ")}
	if txt, ok := wa.ExtractTextMessage(conv); !ok || txt != "Halo kak" {
		t.Fatalf("Conversation: got (%q, %v), want ('Halo kak', true)", txt, ok)
	}
	ext := &waE2E.Message{ExtendedTextMessage: &waE2E.ExtendedTextMessage{Text: proto.String("Balas link")}}
	if txt, ok := wa.ExtractTextMessage(ext); !ok || txt != "Balas link" {
		t.Fatalf("ExtendedText: got (%q, %v), want ('Balas link', true)", txt, ok)
	}
	img := &waE2E.Message{ImageMessage: &waE2E.ImageMessage{}}
	if txt, ok := wa.ExtractTextMessage(img); ok || txt != "" {
		t.Fatalf("ImageMessage: got (%q, %v), want empty/false", txt, ok)
	}
}
