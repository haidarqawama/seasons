"use client";

import { useEffect } from "react";

import {
  ARC_BOUNDS,
  ARC_REACH,
  lightPhases,
  sampleArc,
} from "@/lib/lightPhases";

type Props = {
  /**
   * Sejauh mana busur ditempuh halaman ini. Potongan sekarang berhenti di
   * senja (ARC_REACH). Saat seksi malam dibangun, cukup naikkan ke
   * ARC_BOUNDS.night — tidak ada bagian lain dari komponen ini yang berubah.
   */
  reach?: number;
  /** Seksi yang di-pin. Spec hanya mengizinkan satu pin, di seksi senja. */
  pinTargetId?: string;
};

/**
 * Sumbu cahaya halaman.
 *
 * Tiga lapisan latar `position: fixed`, satu per fase, disusun dari yang
 * paling gelap di bawah sampai paling terang di atas. Yang bergerak cuma
 * opacity lapisan; warna permukaan tiap fase diam. Satu nilai `--progress`
 * dari GSAP ScrollTrigger (`scrub: 1`) menggerakkan opasitas lapisan, warna
 * teks, aksen, dan kertas. Warna tunggal (teks, aksen, garis) diinterpolasi
 * di OKLab supaya tidak keruh; permukaan tidak perlu diinterpolasi karena
 * sudah jadi campuran bobot antar lapisan.
 *
 * Diagonal busur: tanpa JS halaman tampil fase siang (nilai default di
 * globals.css). Dengan `prefers-reduced-motion: reduce`, animasi atmosfer
 * mati dan halaman dikunci di fase senja.
 */
export default function DayArc({
  reach = ARC_REACH,
  pinTargetId = "lampu-dinyalakan",
}: Props) {
  useEffect(() => {
    const root = document.documentElement;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    let last = Number.NaN;

    const apply = (progress: number) => {
      if (Math.abs(progress - last) < 0.0004) return;
      last = progress;
      const s = sampleArc(progress);

      root.style.setProperty("--arc-progress", s.progress.toFixed(4));

      for (const phase of lightPhases) {
        root.style.setProperty(
          `--arc-layer-${phase.id}`,
          s.layers[phase.id].toFixed(4),
        );
      }

      root.style.setProperty("--arc-surface", s.surface);
      root.style.setProperty("--arc-surface-2", s.surface2);
      root.style.setProperty("--arc-rule", s.rule);
      root.style.setProperty("--arc-ink", s.text);
      root.style.setProperty("--arc-ink-muted", s.muted);
      root.style.setProperty("--arc-accent", s.accent);
      root.style.setProperty("--arc-paper", s.paper);
      root.style.setProperty("--arc-paper-rule", s.paperRule);
      root.style.setProperty("--arc-paper-accent", s.paperAccent);
      root.style.setProperty("--arc-glow", s.glow);
      root.style.setProperty("--arc-glow-x", `${s.glowX}%`);
      root.style.setProperty("--arc-glow-y", `${s.glowY}%`);
      root.style.setProperty("--arc-glow-alpha", s.glowAlpha.toFixed(3));
      root.style.setProperty("--arc-lamp-alpha", s.lamp.toFixed(3));

      // penanda fase terdekat, dipakai untuk memeriksa dan untuk gaya kecil
      const nearest =
        s.progress <= ARC_BOUNDS.day + 0.015
          ? "day"
          : s.progress >= ARC_BOUNDS.dusk - 0.015
            ? "dusk"
            : "transisi";
      root.dataset.light = nearest;
    };

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // Fase awal: siang. Reduced motion: langsung dikunci di senja, dan
    // ScrollTrigger tidak pernah dipasang.
    apply(reduced ? ARC_BOUNDS.dusk : ARC_BOUNDS.day);
    if (reduced) {
      root.dataset.light = "dusk";
      root.dataset.lightMotion = "reduced";
      return;
    }

    void (async () => {
      try {
        const [{ gsap }, { ScrollTrigger }] = await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);

        const ctx = gsap.context(() => {
          const section = pinTargetId
            ? document.getElementById(pinTargetId)
            : null;

          /**
           * Pin hanya dipasang kalau seksi senja muat dalam satu layar.
           * Kalau isi seksi lebih tinggi dari viewport, mem-pin justru
           * menyembunyikan bagian bawahnya — seksi dibiarkan berjalan biasa.
           * Syaratnya deklaratif supaya ikut dievaluasi ulang saat resize.
           */
          const mm = gsap.matchMedia();
          let pin: ScrollTrigger | undefined;

          mm.add(
            "(min-width: 1024px) and (min-height: 780px)",
            () => {
              if (!section) return;
              if (section.offsetHeight > window.innerHeight * 0.96) return;
              pin = ScrollTrigger.create({
                trigger: section,
                start: "top top",
                end: () => `+=${Math.round(window.innerHeight * 0.85)}`,
                pin: true,
                pinSpacing: true,
                anticipatePin: 1,
                invalidateOnRefresh: true,
              });
              return () => {
                pin?.kill();
                pin = undefined;
              };
            },
          );

          const ujungTanpaPin = () =>
            section
              ? section.offsetTop + section.offsetHeight - window.innerHeight
              : document.documentElement.scrollHeight - window.innerHeight;

          ScrollTrigger.create({
            trigger: document.documentElement,
            start: "top top",
            end: () => (pin ? pin.end : ujungTanpaPin()),
            scrub: 1,
            invalidateOnRefresh: true,
            onRefresh: (self) => apply(self.progress * reach),
            onUpdate: (self) => apply(self.progress * reach),
          });
        });

        cleanup = () => ctx.revert();
      } catch (error) {
        // Tanpa GSAP halaman tetap terbaca: latar berhenti di fase siang.
        console.warn("Pergeseran cahaya dimatikan:", error);
      }
    })();

    return () => {
      cancelled = true;
      cleanup?.();
      delete root.dataset.lightMotion;
    };
  }, [reach, pinTargetId]);

  return (
    <div className="arc" aria-hidden="true">
      {/* disusun terbalik: paling gelap di bawah, paling terang di atas */}
      {[...lightPhases].reverse().map((phase) => (
        <div
          key={phase.id}
          className={`arc__layer arc__layer--${phase.id}`}
          style={
            {
              backgroundColor: phase.surface,
              opacity: `var(--arc-layer-${phase.id})`,
              "--layer-glow": phase.glow,
              "--layer-glow-x": `${phase.glowX}%`,
              "--layer-glow-y": `${phase.glowY}%`,
              "--layer-glow-alpha": phase.glowAlpha,
              "--layer-lamp": phase.lamp,
              "--layer-lamp-alpha": phase.lampAlpha,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
