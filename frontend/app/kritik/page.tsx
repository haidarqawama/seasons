"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";

const CRITIQUE_SUCCESS = "Kritik & saran berhasil dikirim. Terima kasih!";
const CRITIQUE_NETWORK_ERROR =
  "Gagal mengirim. Periksa koneksi dan coba lagi.";

type CritiqueStatus = "idle" | "loading" | "success" | "error";

type CritiqueForm = {
  name: string;
  visited_date: string;
  visited_time: string;
  menu_names: string[];
  content: string;
};

const CRITIQUE_INITIAL: CritiqueForm = {
  name: "",
  visited_date: "",
  visited_time: "",
  menu_names: [],
  content: "",
};

type MenuCategoryGroup = {
  name: string;
  items: string[];
};

export default function KritikPage() {
  const [status, setStatus] = useState<CritiqueStatus>("idle");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState<CritiqueForm>(CRITIQUE_INITIAL);
  const messageRef = useRef<HTMLParagraphElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  // Menu items dari backend (dikelompokkan per kategori).
  const [menuCategories, setMenuCategories] = useState<MenuCategoryGroup[]>([]);
  const [menuError, setMenuError] = useState("");

  useEffect(() => {
    fetch("/api/v1/menu")
      .then(async (res) => {
        if (!res.ok) throw new Error("fetch failed");
        const data = (await res.json()) as {
          categories: { name: string; items: { name: string }[] }[];
        };
        const groups = (data.categories || [])
          .map((c) => ({
            name: c.name,
            items: (c.items || []).map((it) => it.name).filter(Boolean),
          }))
          .filter((g) => g.items.length > 0);
        setMenuCategories(groups);
      })
      .catch(() => setMenuError("Gagal memuat daftar menu."));
  }, []);

  // Fokus ke pesan setelah sukses.
  useEffect(() => {
    if (status === "success") messageRef.current?.focus();
  }, [status]);

  // Min date = hari ini.
  const [minDate, setMinDate] = useState("");
  useEffect(() => {
    setMinDate(new Date().toLocaleDateString("sv-SE"));
  }, []);

  const updateField = <K extends keyof CritiqueForm>(
    key: K,
    value: CritiqueForm[K],
  ) => setForm((cur) => ({ ...cur, [key]: value }));

  const toggleMenu = (name: string) => {
    setForm((cur) => {
      const exists = cur.menu_names.includes(name);
      return {
        ...cur,
        menu_names: exists
          ? cur.menu_names.filter((n) => n !== name)
          : [...cur.menu_names, name],
      };
    });
  };

  const rejected = status === "error" && message !== CRITIQUE_NETWORK_ERROR;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.menu_names.length === 0) {
      setStatus("error");
      setMessage("Pilih minimal satu menu.");
      return;
    }
    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/v1/critiques", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        let backendMsg = "";
        try {
          const data = (await res.json()) as { error?: unknown };
          if (typeof data.error === "string") backendMsg = data.error;
        } catch {
          // Body bukan JSON.
        }
        setStatus("error");
        setMessage(backendMsg || CRITIQUE_NETWORK_ERROR);
        return;
      }
      setStatus("success");
      setMessage(CRITIQUE_SUCCESS);
      setForm(CRITIQUE_INITIAL);
    } catch {
      setStatus("error");
      setMessage(CRITIQUE_NETWORK_ERROR);
    }
  };

  const reset = () => {
    setForm(CRITIQUE_INITIAL);
    setStatus("idle");
    setMessage("");
    nameRef.current?.focus();
  };

  return (
    <div className="playground">
      <section className="rsvp-section">
        <div className="rsvp-grid">
          <div className="rsvp-info">
            <p className="play-label">KRITIK &amp; SARAN</p>
            <h2>
              We value
              <br />
              <em>your feedback.</em>
            </h2>
            <p className="rsvp-lead">
              Bantu kami jadi lebih baik — ceritakan pengalaman kunjunganmu.
            </p>
            <p style={{ marginTop: "1.5rem" }}>
              <Link href="/" className="play-button">
                ← Back to home
              </Link>
            </p>
          </div>
          <form className="rsvp-form" onSubmit={submit}>
            <div className="rsvp-field">
              <label htmlFor="critique-name">Nama</label>
              <input
                id="critique-name"
                name="name"
                type="text"
                required
                autoComplete="name"
                ref={nameRef}
                aria-invalid={rejected || undefined}
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
              />
            </div>
            <div className="rsvp-row">
              <div className="rsvp-field">
                <label htmlFor="critique-date">Tanggal kunjungan</label>
                <input
                  id="critique-date"
                  name="visited_date"
                  type="date"
                  required
                  min={minDate}
                  aria-invalid={rejected || undefined}
                  value={form.visited_date}
                  onChange={(e) => updateField("visited_date", e.target.value)}
                />
              </div>
              <div className="rsvp-field">
                <label htmlFor="critique-time">Jam kunjungan</label>
                <input
                  id="critique-time"
                  name="visited_time"
                  type="time"
                  required
                  aria-invalid={rejected || undefined}
                  value={form.visited_time}
                  onChange={(e) => updateField("visited_time", e.target.value)}
                />
              </div>
            </div>
            <div className="rsvp-field">
              <label>Menu yang dipesan</label>
              <div
                className="rsvp-checkbox-group"
                aria-invalid={
                  rejected && form.menu_names.length === 0 ? true : undefined
                }
              >
                {menuCategories.map((group) => (
                  <div key={group.name} className="rsvp-checkbox-category">
                    <p className="rsvp-checkbox-cat-title">{group.name}</p>
                    <div className="rsvp-checkbox-cat-grid">
                      {group.items.map((name) => (
                        <label key={name} className="rsvp-checkbox-item">
                          <input
                            type="checkbox"
                            checked={form.menu_names.includes(name)}
                            onChange={() => toggleMenu(name)}
                          />
                          <span>{name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              {menuError && (
                <p className="rsvp-message is-error" style={{ marginTop: 6 }}>
                  {menuError}
                </p>
              )}
            </div>
            <div className="rsvp-field">
              <label htmlFor="critique-content">Kritik &amp; Saran</label>
              <textarea
                id="critique-content"
                name="content"
                rows={4}
                required
                aria-invalid={rejected || undefined}
                value={form.content}
                onChange={(e) => updateField("content", e.target.value)}
              />
            </div>
            <div className="rsvp-actions">
              {status === "success" ? (
                <button
                  type="button"
                  className="play-button rsvp-reset"
                  onClick={reset}
                >
                  Kirim lagi
                </button>
              ) : (
                <button
                  type="submit"
                  className="play-button rsvp-submit"
                  disabled={status === "loading"}
                  aria-busy={status === "loading"}
                >
                  {status === "loading" ? "Mengirim…" : "Kirim"}
                </button>
              )}
            </div>
            <p
              className={`rsvp-message${
                status === "success"
                  ? " is-success"
                  : status === "error"
                    ? " is-error"
                    : ""
              }`}
              role="status"
              aria-live="polite"
              tabIndex={-1}
              ref={messageRef}
            >
              {message}
            </p>
          </form>
        </div>
      </section>
    </div>
  );
}
