"use client";

import { useEffect } from "react";

/**
 * Satu kontroler animasi untuk seluruh halaman.
 * GSAP di-import dinamis di client (tidak ikut SSR). Semua animasi baru
 * dimulai setelah paint pertama selesai, jadi tidak ada kedipan.
 *
 * Bahasa gerak yang dipakai di sini: reveal halus berupa garis rambut yang
 * digambar, item yang muncul bertahap, dan dorongan magnetik kecil pada
 * tombol. Hero dan pergeseran cahaya tidak lagi memakai bahasa visual
 * pixel/glitch: hero punya animasi masuknya sendiri (CSS di globals.css),
 * dan sumbu cahaya digerakkan components/DayArc.tsx.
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
      // Tanpa preloader, animasi boleh mulai hampir langsung. Delay kecil
      // ini hanya memberi ruang satu frame supaya paint pertama selesai.
      await new Promise((r) => setTimeout(r, 120));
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

          /* ---------- 1. reveal saat masuk viewport ---------- */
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
