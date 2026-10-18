"use client";

import { useEffect } from "react";

/**
 * Satu kontroler animasi untuk seluruh halaman.
 * GSAP di-import secara dinamis di client (tidak ikut SSR),
 * semua plugin didaftarkan di dalam useEffect.
 */
export default function MotionController() {
  useEffect(() => {
    let ctx: { revert: () => void } | undefined;
    let cancelled = false;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Gerakan berat dilewati sepenuhnya bila pengguna memintanya.
    if (reduced) return;

    const boot = async () => {
      // Tunggu preloader selesai (CSS) supaya reveal hero tidak tertutup.
      await new Promise((r) => setTimeout(r, 1450));
      if (cancelled) return;

      try {
        const gsapMod = await import("gsap");
        const stMod = await import("gsap/ScrollTrigger");
        const splitMod = await import("gsap/SplitText");

        if (cancelled) return;

        const gsap = gsapMod.gsap;
        const ScrollTrigger = stMod.ScrollTrigger;
        const SplitText = splitMod.SplitText;
        gsap.registerPlugin(ScrollTrigger, SplitText);

        // Pastikan font display siap sebelum teks dipecah per karakter.
        if (document.fonts?.ready) {
          await document.fonts.ready;
        }
        if (cancelled) return;

        document.documentElement.classList.add("motion");

        ctx = gsap.context(() => {
          const fine = window.matchMedia(
            "(hover: hover) and (pointer: fine)",
          ).matches;

          /* ---------- 1. reveal hero: split per karakter ---------- */
          const heroTitle = document.querySelector<HTMLElement>("#hero-title");
          if (heroTitle) {
            const split = SplitText.create(heroTitle, {
              type: "words,chars",
              wordsClass: "overflow-hidden inline-block",
              charsClass: "inline-block will-change-transform",
            });
            gsap.from(split.chars, {
              yPercent: 108,
              opacity: 0,
              duration: 0.9,
              ease: "power3.out",
              stagger: 0.022,
              delay: 0.05,
            });
          }

          gsap.from("[data-hero-fade]", {
            y: 22,
            opacity: 0,
            duration: 0.85,
            ease: "power2.out",
            stagger: 0.09,
            delay: 0.25,
          });

          gsap.from("[data-hero-media]", {
            clipPath: "inset(100% 0% 0% 0%)",
            duration: 1.15,
            ease: "power3.inOut",
            delay: 0.15,
          });

          /* ---------- 2. reveal saat masuk viewport ---------- */
          gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
            gsap.fromTo(
              el,
              { y: 26, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.78,
                ease: "power3.out",
                scrollTrigger: { trigger: el, start: "top 88%", once: true },
              },
            );
          });

          gsap.utils
            .toArray<HTMLElement>("[data-reveal-group]")
            .forEach((group) => {
              const items = Array.from(
                group.children,
              ) as unknown as HTMLElement[];
              if (!items.length) return;
              gsap.fromTo(
                items,
                { y: 26, opacity: 0 },
                {
                  y: 0,
                  opacity: 1,
                  duration: 0.72,
                  // Sedikit pantulan halus biar terasa ramah, bukan kaku.
                  ease: "back.out(1.2)",
                  stagger: 0.08,
                  scrollTrigger: { trigger: group, start: "top 86%", once: true },
                },
              );
            });

          /* ---------- 2b. doodle seolah digambar tangan ---------- */
          gsap.utils.toArray<HTMLElement>("[data-doodle]").forEach((el) => {
            const shapes = Array.from(
              el.querySelectorAll<SVGGeometryElement>(
                "path, circle, line, ellipse, rect, polyline, polygon",
              ),
            ).filter((s) => typeof s.getTotalLength === "function");

            if (!shapes.length) {
              gsap.fromTo(
                el,
                { opacity: 0 },
                {
                  opacity: 1,
                  duration: 0.5,
                  scrollTrigger: { trigger: el, start: "top 92%", once: true },
                },
              );
              return;
            }

            shapes.forEach((shape) => {
              const len = shape.getTotalLength();
              gsap.set(shape, { strokeDasharray: len, strokeDashoffset: len });
            });

            const trigger = {
              trigger: el,
              start: "top 94%",
              once: true,
            };

            gsap.fromTo(
              el,
              { opacity: 0 },
              { opacity: 1, duration: 0.3, scrollTrigger: trigger },
            );
            gsap.to(shapes, {
              strokeDashoffset: 0,
              duration: 1.15,
              ease: "power2.inOut",
              stagger: 0.1,
              scrollTrigger: trigger,
            });
          });

          /* ---------- 2c. stiker & catatan ditempel ---------- */
          gsap.utils.toArray<HTMLElement>("[data-sticker]").forEach((el) => {
            gsap.fromTo(
              el,
              { scale: 0.72, opacity: 0 },
              {
                scale: 1,
                opacity: 1,
                duration: 0.62,
                ease: "back.out(2.1)",
                scrollTrigger: { trigger: el, start: "top 92%", once: true },
              },
            );
          });

          /* ---------- 3. parallax halus foto ---------- */
          gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
            const amount = Number(el.dataset.parallax) || 7;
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

          /* ---------- 4. marquee loop ---------- */
          const track = document.querySelector<HTMLElement>("#marquee-track");
          if (track) {
            const total = track.scrollWidth / 2;
            gsap.to(track, {
              x: -total,
              duration: Math.max(18, total / 70),
              ease: "none",
              repeat: -1,
              modifiers: {
                x: (x) => `${parseFloat(x) % -total}px`,
              },
            });
          }

          /* ---------- 5. sentuhan hover (hanya pointer presisi) ---------- */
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
                btn.addEventListener("mousemove", (e: MouseEvent) => {
                  const r = btn.getBoundingClientRect();
                  xTo((e.clientX - r.left - r.width / 2) * 0.32);
                  yTo((e.clientY - r.top - r.height / 2) * 0.32);
                });
                btn.addEventListener("mouseleave", () => {
                  xTo(0);
                  yTo(0);
                });
              });

            gsap.utils.toArray<HTMLElement>("[data-tilt]").forEach((card) => {
              const rx = gsap.quickTo(card, "rotationX", {
                duration: 0.5,
                ease: "power3.out",
              });
              const ry = gsap.quickTo(card, "rotationY", {
                duration: 0.5,
                ease: "power3.out",
              });
              gsap.set(card, { transformPerspective: 900 });
              card.addEventListener("mousemove", (e: MouseEvent) => {
                const r = card.getBoundingClientRect();
                const px = (e.clientX - r.left) / r.width - 0.5;
                const py = (e.clientY - r.top) / r.height - 0.5;
                ry(px * 7);
                rx(-py * 7);
              });
              card.addEventListener("mouseleave", () => {
                rx(0);
                ry(0);
              });
            });
          }
        });
      } catch (err) {
        // Bila GSAP gagal dimuat, halaman tetap terbaca penuh
        // (kelas "motion" tidak pernah ditambahkan).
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
