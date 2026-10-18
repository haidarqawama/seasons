"use client";

import { useEffect } from "react";

/**
 * Satu kontroler animasi untuk seluruh halaman.
 * GSAP di-import dinamis di client (tidak ikut SSR). Semua animasi baru
 * dimulai setelah tirai preloader selesai, jadi tidak ada kedipan.
 *
 * Bahasa gerak yang dipakai: glitch/scanline reveal sekali di hero, lalu
 * reveal halus berupa garis rambut yang digambar dan item yang muncul
 * bertahap. Tidak ada marquee, tidak ada kartu miring.
 */
export default function MotionController() {
  useEffect(() => {
    let ctx: { revert: () => void } | undefined;
    let cancelled = false;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // Gerakan berat dilewati sepenuhnya bila pengguna memintanya.
    if (reduced) return;

    const boot = async () => {
      // Tirai preloader turun pada ~1.55s; setup dijalankan sedikit lebih
      // awal supaya start-state tween sudah terpasang saat tirai naik.
      await new Promise((r) => setTimeout(r, 1050));
      if (cancelled) return;

      try {
        const [gsapMod, stMod] = await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
        if (cancelled) return;

        const { gsap } = gsapMod;
        const { ScrollTrigger } = stMod;
        gsap.registerPlugin(ScrollTrigger);

        document.documentElement.classList.add("motion");

        ctx = gsap.context(() => {
          const fine = window.matchMedia(
            "(hover: hover) and (pointer: fine)",
          ).matches;

          /* ---------- 1. hero: glitch + scanline reveal (sekali) ---------- */
          const heroLines = gsap.utils.toArray<HTMLElement>(
            "[data-hero-line]",
          );
          const heroTl = gsap.timeline({ delay: 0.42 });

          heroTl.fromTo(
            "[data-scan]",
            { yPercent: -120, opacity: 0.9 },
            { yPercent: 280, opacity: 0, duration: 1.15, ease: "none" },
            0,
          );

          if (heroLines.length) {
            heroTl.fromTo(
              heroLines,
              { clipPath: "inset(0% 0% 100% 0%)" },
              {
                clipPath: "inset(0% 0% 0% 0%)",
                duration: 0.42,
                ease: "steps(6)",
                stagger: 0.1,
              },
              0,
            );
            // hentakan glitch singkat setelah baris terakhir tersingkap
            heroTl.to(
              heroLines,
              {
                keyframes: [{ x: 4 }, { x: -3 }, { x: 0 }],
                duration: 0.2,
                ease: "none",
              },
              0.46,
            );
          }

          heroTl.from(
            "[data-hero-media]",
            {
              clipPath: "inset(0% 100% 0% 0%)",
              duration: 0.75,
              ease: "steps(8)",
            },
            0.14,
          );

          heroTl.from(
            "[data-hero-fade]",
            {
              opacity: 0,
              y: 16,
              duration: 0.7,
              stagger: 0.08,
              ease: "power2.out",
            },
            0.34,
          );

          /* ---------- 2. reveal saat masuk viewport ---------- */
          gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
            gsap.fromTo(
              el,
              { opacity: 0, y: 20 },
              {
                opacity: 1,
                y: 0,
                duration: 0.6,
                ease: "power2.out",
                scrollTrigger: { trigger: el, start: "top 90%", once: true },
              },
            );
          });

          gsap.utils
            .toArray<HTMLElement>("[data-reveal-group]")
            .forEach((group) => {
              const items = Array.from(group.children) as HTMLElement[];
              if (!items.length) return;
              gsap.fromTo(
                items,
                { opacity: 0, y: 20 },
                {
                  opacity: 1,
                  y: 0,
                  duration: 0.55,
                  ease: "power2.out",
                  stagger: 0.06,
                  scrollTrigger: {
                    trigger: group,
                    start: "top 88%",
                    once: true,
                  },
                },
              );
            });

          /* ---------- 3. garis rambut yang digambar ---------- */
          gsap.utils.toArray<HTMLElement>("[data-rule]").forEach((el) => {
            gsap.fromTo(
              el,
              { scaleX: 0 },
              {
                scaleX: 1,
                duration: 0.9,
                ease: "power3.out",
                scrollTrigger: { trigger: el, start: "top 95%", once: true },
              },
            );
          });

          /* ---------- 4. sapuan scanline saat section masuk ---------- */
          gsap.utils.toArray<HTMLElement>("[data-sweep]").forEach((el) => {
            gsap.fromTo(
              el,
              { yPercent: -130, opacity: 0.75 },
              {
                yPercent: 280,
                opacity: 0,
                duration: 1.1,
                ease: "none",
                scrollTrigger: {
                  trigger: el.parentElement ?? el,
                  start: "top 82%",
                  once: true,
                },
              },
            );
          });

          /* ---------- 5. parallax halus pada foto ---------- */
          gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
            const amount = Number(el.dataset.parallax) || 4;
            gsap.fromTo(
              el,
              { yPercent: -amount },
              {
                yPercent: amount,
                ease: "none",
                scrollTrigger: {
                  trigger: el.parentElement ?? el,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.6,
                },
              },
            );
          });

          /* ---------- 6. dorongan magnetik pada tombol utama ---------- */
          if (fine) {
            gsap.utils
              .toArray<HTMLElement>("[data-magnetic]")
              .forEach((btn) => {
                const xTo = gsap.quickTo(btn, "x", {
                  duration: 0.4,
                  ease: "power3.out",
                });
                const yTo = gsap.quickTo(btn, "y", {
                  duration: 0.4,
                  ease: "power3.out",
                });

                btn.addEventListener("mousemove", (event: MouseEvent) => {
                  const box = btn.getBoundingClientRect();
                  xTo((event.clientX - box.left - box.width / 2) * 0.22);
                  yTo((event.clientY - box.top - box.height / 2) * 0.22);
                });

                btn.addEventListener("mouseleave", () => {
                  xTo(0);
                  yTo(0);
                });
              });
          }
        });
      } catch (err) {
        // Bila GSAP gagal dimuat, halaman tetap terbaca penuh karena kelas
        // "motion" tidak pernah ditambahkan.
        console.warn("Animasi dimatikan:", err);
      }
    };

    void boot();

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, []);

  return null;
}
