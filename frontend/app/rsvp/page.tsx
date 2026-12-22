"use client";

import Link from "next/link";
import { ViewTransition, useEffect, useRef, useState, type FormEvent } from "react";

import {
  RSVP_AREAS,
  allAreasFull,
  defaultAreaStatus,
  formatAreaOptionLabel,
  parseAreaStatus,
  type AreaStatusMap,
} from "@/lib/areaStatus";
import {
  DEFAULT_WA_CAFE_PHONE,
  buildRsvpWhatsAppUrl,
  type RsvpWhatsAppData,
} from "@/lib/waLink";

// Salin status form RSVP — dipakai apa adanya sesuai spesifikasi.
const RSVP_SUCCESS = "RSVP sent! Our team has been notified.";
const RSVP_NETWORK_ERROR =
  "Failed to send RSVP. Check your connection and try again.";

// Opsi jam: 10.00–23.00 tiap 30 menit — reservasi maksimal sampai jam 23.00
// (jam buka outlet tetap 10.00–01.00 WIB di lib/menu.ts).
const RSVP_TIMES: { value: string; label: string }[] = (() => {
  const times: { value: string; label: string }[] = [];
  for (let hour = 10; hour <= 23; hour += 1) {
    for (const minute of hour === 23 ? ["00"] : ["00", "30"]) {
      const value = `${String(hour).padStart(2, "0")}:${minute}`;
      times.push({ value, label: value });
    }
  }
  return times;
})();

// YYYY-MM-DD → DD-MM-YYYY (tampilan tanggal di form).
const isoToDmy = (iso: string): string => {
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
};

type RsvpStatus = "idle" | "loading" | "success" | "error";

type RsvpForm = {
  name: string;
  phone: string;
  party_size: string;
  reserved_date: string;
  reserved_time: string;
  area: string;
  note: string;
};

const RSVP_INITIAL: RsvpForm = {
  name: "",
  phone: "",
  party_size: "",
  reserved_date: "",
  reserved_time: "",
  area: "",
  note: "",
};

export default function RsvpPage() {
  const [rsvpStatus, setRsvpStatus] = useState<RsvpStatus>("idle");
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [rsvpForm, setRsvpForm] = useState<RsvpForm>(RSVP_INITIAL);
  const [rsvpMinDate, setRsvpMinDate] = useState("");
  const [areaStatus, setAreaStatus] = useState<AreaStatusMap>(defaultAreaStatus);
  const [waCafePhone, setWaCafePhone] = useState(DEFAULT_WA_CAFE_PHONE);
  const [submittedRsvp, setSubmittedRsvp] = useState<RsvpWhatsAppData | null>(null);
  const rsvpMessageRef = useRef<HTMLParagraphElement>(null);
  const waConfirmRef = useRef<HTMLAnchorElement>(null);
  const rsvpNameRef = useRef<HTMLInputElement>(null);

  // Muat status ketersediaan area dari backend saat halaman dibuka.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/v1/site", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as Record<string, unknown>;
        if (!active) return;
        setAreaStatus(parseAreaStatus(data?.area_status));
        if (typeof data?.wa_cafe_phone === "string" && data.wa_cafe_phone.trim()) {
          setWaCafePhone(data.wa_cafe_phone.trim());
        }
      } catch {
        // Fallback: semua area tetap tersedia agar tamu tidak terblokir gangguan jaringan.
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const allFull = allAreasFull(areaStatus);
  const showSuccessOverlay =
    !allFull && rsvpStatus === "success" && submittedRsvp !== null;
  const formBlocked = allFull || showSuccessOverlay;

  // Pindahkan fokus ke tombol WA di modal overlay saat sukses (hindari elemen inert).
  useEffect(() => {
    if (showSuccessOverlay) waConfirmRef.current?.focus();
  }, [showSuccessOverlay]);

  // Batas bawah tanggal reservasi = hari ini (locale sv-SE selalu YYYY-MM-DD).
  useEffect(() => {
    setRsvpMinDate(new Date().toLocaleDateString("sv-SE"));
  }, []);

  // Menit sekarang (0-1439, waktu lokal browser) untuk menyaring slot hari ini.
  const [rsvpNowMinutes, setRsvpNowMinutes] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setRsvpNowMinutes(now.getHours() * 60 + now.getMinutes());
    };
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  // Slot hari ini harus minimal 1 jam ke depan (11.15 → 12.00 hilang, 12.30 ada).
  // Tanggal berikutnya menampilkan semua slot.
  const rsvpTimeOptions = RSVP_TIMES.filter((slot) => {
    if (rsvpNowMinutes === null || rsvpForm.reserved_date !== rsvpMinDate) {
      return true;
    }
    const [h, m] = slot.value.split(":").map(Number);
    return h * 60 + m >= rsvpNowMinutes + 60;
  });

  // Buang pilihan jam yang keburu kedaluwarsa saat daftar tersaring.
  useEffect(() => {
    const current = rsvpForm.reserved_time;
    if (current && !rsvpTimeOptions.some((slot) => slot.value === current)) {
      updateRsvpField("reserved_time", "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rsvpTimeOptions, rsvpForm.reserved_time]);

  const updateRsvpField = <K extends keyof RsvpForm>(
    key: K,
    value: RsvpForm[K],
  ) => setRsvpForm((current) => ({ ...current, [key]: value }));

  const rsvpRejected =
    rsvpStatus === "error" && rsvpMessage !== RSVP_NETWORK_ERROR;

  const submitRsvp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (allFull) return;
    setRsvpStatus("loading");
    setRsvpMessage("");
    try {
      const res = await fetch("/api/v1/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...rsvpForm,
          party_size: Number(rsvpForm.party_size),
        }),
      });
      if (!res.ok) {
        let backendMessage = "";
        try {
          const data = (await res.json()) as { error?: unknown };
          if (typeof data.error === "string") backendMessage = data.error;
        } catch {
          // Body bukan JSON — jatuh ke pesan jaringan di bawah.
        }
        setRsvpStatus("error");
        setRsvpMessage(backendMessage || RSVP_NETWORK_ERROR);
        return;
      }
      setSubmittedRsvp({
        name: rsvpForm.name.trim(),
        reserved_date: rsvpForm.reserved_date,
        reserved_time: rsvpForm.reserved_time,
        area: rsvpForm.area,
        party_size: Number(rsvpForm.party_size),
      });
      setRsvpStatus("success");
      setRsvpMessage(RSVP_SUCCESS);
      setRsvpForm(RSVP_INITIAL);
    } catch {
      setRsvpStatus("error");
      setRsvpMessage(RSVP_NETWORK_ERROR);
    }
  };

  // Reset button "Send another RSVP": clears the form and returns to the initial state.
  const resetRsvp = () => {
    setRsvpForm(RSVP_INITIAL);
    setSubmittedRsvp(null);
    setRsvpStatus("idle");
    setRsvpMessage("");
    rsvpNameRef.current?.focus();
  };

  return (
    <ViewTransition
      enter={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "nav-fade",
      }}
      exit={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "nav-fade",
      }}
      default="none"
    >
      <div className="playground">
      <section id="rsvp" className="rsvp-section">
        <div
          className={`rsvp-grid${formBlocked ? " is-all-full" : ""}`}
          aria-hidden={formBlocked || undefined}
          inert={formBlocked || undefined}
        >
            <div className="rsvp-info">
              <p className="play-label">RESERVATION</p>
              <h2>
                Reserve your
                <br />
                <em>favorite spot.</em>
              </h2>
              <p className="rsvp-lead">
                Fill in the details below — our team gets notified right
                away. Open daily,{" "}
                <span style={{ whiteSpace: "nowrap" }}>10.00–01.00 WIB</span>.
              </p>
              <p style={{ marginTop: "1.5rem" }}>
                <Link
                  href="/"
                  transitionTypes={["nav-back"]}
                  className="play-button"
                >
                  ← Back to home
                </Link>
              </p>
            </div>
            <form className="rsvp-form" onSubmit={submitRsvp}>
              <div className="rsvp-row">
                <div className="rsvp-field">
                  <label htmlFor="name">Name</label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    ref={rsvpNameRef}
                    aria-invalid={rsvpRejected || undefined}
                    value={rsvpForm.name}
                    onChange={(event) =>
                      updateRsvpField("name", event.target.value)
                    }
                  />
                </div>
                <div className="rsvp-field">
                  <label htmlFor="phone">Phone</label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    placeholder="08xxx"
                    aria-invalid={rsvpRejected || undefined}
                    value={rsvpForm.phone}
                    onChange={(event) =>
                      updateRsvpField("phone", event.target.value)
                    }
                  />
                </div>
              </div>
              <div className="rsvp-row">
                <div className="rsvp-field">
                  <label htmlFor="party_size">Party size</label>
                  <input
                    id="party_size"
                    name="party_size"
                    type="number"
                    min={1}
                    max={50}
                    required
                    aria-invalid={rsvpRejected || undefined}
                    value={rsvpForm.party_size}
                    onChange={(event) =>
                      updateRsvpField("party_size", event.target.value)
                    }
                  />
                </div>
                <div className="rsvp-field">
                  <label htmlFor="reserved_date">Reservation date</label>
                  <div className="rsvp-date">
                    <input
                      id="reserved_date"
                      name="reserved_date"
                      type="date"
                      required
                      min={rsvpMinDate}
                      aria-invalid={rsvpRejected || undefined}
                      value={rsvpForm.reserved_date}
                      onChange={(event) =>
                        updateRsvpField("reserved_date", event.target.value)
                      }
                      onClick={(event) => {
                        // Klik area mana pun langsung membuka calendar.
                        try {
                          event.currentTarget.showPicker();
                        } catch {
                          // Browser lama tanpa showPicker — calendar native
                          // tetap terbuka lewat ikon kalender bawaan.
                        }
                      }}
                    />
                    <span
                      className={`rsvp-date-text${
                        rsvpForm.reserved_date ? "" : " rsvp-date-text--empty"
                      }`}
                      aria-hidden="true"
                    >
                      {rsvpForm.reserved_date
                        ? isoToDmy(rsvpForm.reserved_date)
                        : "dd/mm/yyyy"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="rsvp-row">
                <div className="rsvp-field">
                  <label htmlFor="reserved_time">Reservation time</label>
                  <select
                    id="reserved_time"
                    name="reserved_time"
                    required
                    aria-invalid={rsvpRejected || undefined}
                    value={rsvpForm.reserved_time}
                    onChange={(event) =>
                      updateRsvpField("reserved_time", event.target.value)
                    }
                  >
                    <option value="">Select time…</option>
                    {rsvpTimeOptions.map((time) => (
                      <option key={time.value} value={time.value}>
                        {time.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="rsvp-field">
                  <label htmlFor="area">Area</label>
                  <select
                    id="area"
                    name="area"
                    required
                    aria-invalid={rsvpRejected || undefined}
                    value={rsvpForm.area}
                    onChange={(event) =>
                      updateRsvpField("area", event.target.value)
                    }
                  >
                    <option value="">Select area…</option>
                    {RSVP_AREAS.map((area) => {
                      const entry = areaStatus[area];
                      return (
                        <option
                          key={area}
                          value={area}
                          disabled={entry.state === "full"}
                        >
                          {formatAreaOptionLabel(area, entry)}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
              <div className="rsvp-field">
                <label htmlFor="note">Note (optional)</label>
                <textarea
                  id="note"
                  name="note"
                  rows={3}
                  maxLength={300}
                  aria-invalid={rsvpRejected || undefined}
                  value={rsvpForm.note}
                  onChange={(event) =>
                    updateRsvpField("note", event.target.value)
                  }
                />
              </div>
              <div className="rsvp-actions">
                {rsvpStatus === "success" ? (
                  <button
                    type="button"
                    className="play-button rsvp-reset"
                    onClick={resetRsvp}
                  >
                    Send another RSVP
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="play-button rsvp-submit"
                    disabled={rsvpStatus === "loading"}
                    aria-busy={rsvpStatus === "loading"}
                  >
                    {rsvpStatus === "loading"
                      ? "Sending…"
                      : "Send RSVP"}
                  </button>
                )}
              </div>
              <p
                className={`rsvp-message${
                  rsvpStatus === "success"
                    ? " is-success"
                    : rsvpStatus === "error"
                      ? " is-error"
                      : ""
                }`}
                role="status"
                aria-live="polite"
                tabIndex={-1}
                ref={rsvpMessageRef}
              >
                {rsvpMessage}
              </p>
            </form>
        </div>
        {allFull && (
          <div
            className="rsvp-full-overlay"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="rsvp-full-title"
          >
            <div className="rsvp-full-card">
              <p className="play-label">RESERVATION</p>
              <h2 id="rsvp-full-title">Maaf, semua area sedang penuh</h2>
              <p className="rsvp-full-desc">
                Seluruh area duduk saat ini sedang terisi penuh. Silakan cek
                kembali beberapa saat lagi atau hubungi tim kami langsung di
                outlet.
              </p>
              <Link
                href="/"
                transitionTypes={["nav-back"]}
                className="play-button"
              >
                ← Back to home
              </Link>
            </div>
          </div>
        )}
        {showSuccessOverlay && submittedRsvp && (
          <div
            className="rsvp-full-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rsvp-success-title"
          >
            <div className="rsvp-full-card">
              <p className="play-label">RESERVATION SENT</p>
              <h2 id="rsvp-success-title">Reservasi diterima!</h2>
              <p className="rsvp-full-desc">
                {submittedRsvp.name} · {submittedRsvp.area} ·{" "}
                {isoToDmy(submittedRsvp.reserved_date)}{" "}
                {submittedRsvp.reserved_time} (
                {submittedRsvp.party_size} orang). Klik tombol di bawah untuk
                konfirmasi langsung via WhatsApp agar tim kami bisa mengirim
                update status reservasi Anda.
              </p>
              <div className="rsvp-success-actions">
                <a
                  ref={waConfirmRef}
                  href={buildRsvpWhatsAppUrl(waCafePhone, submittedRsvp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="play-button rsvp-wa-btn"
                >
                  Konfirmasi via WhatsApp
                </a>
                <button
                  type="button"
                  className="play-button rsvp-reset"
                  onClick={resetRsvp}
                >
                  Buat Reservasi Lagi
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
      </div>
    </ViewTransition>
  );
}
