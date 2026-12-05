export const DEFAULT_WA_CAFE_PHONE = "6282330741950";

export interface RsvpWhatsAppData {
  name: string;
  reserved_date: string;
  reserved_time: string;
  area: string;
  party_size: number;
}

export function normalizeWhatsAppPhone(raw?: string | null): string {
  const digits = (raw ?? "").replace(/\D+/g, "");
  if (!digits) return DEFAULT_WA_CAFE_PHONE;
  if (digits.startsWith("0")) {
    return "62" + digits.slice(1);
  }
  if (digits.startsWith("8")) {
    return "62" + digits;
  }
  return digits;
}

// YYYY-MM-DD → DD-MM-YYYY untuk teks WhatsApp.
function isoToDmy(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
}

export function buildRsvpWhatsAppUrl(
  cafePhone: string | null | undefined,
  rsvp: RsvpWhatsAppData,
): string {
  const phone = normalizeWhatsAppPhone(cafePhone);
  const text = [
    "Halo Seasons Coffee, saya sudah mengajukan reservasi:",
    "",
    `Nama: ${rsvp.name}`,
    `Tanggal & Jam: ${isoToDmy(rsvp.reserved_date)} ${rsvp.reserved_time}`,
    `Area: ${rsvp.area}`,
    `Jumlah tamu: ${rsvp.party_size} orang`,
    "",
    "Mohon konfirmasinya ya, terima kasih!",
  ].join("\n");
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
