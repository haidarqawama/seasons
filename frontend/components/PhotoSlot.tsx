import type { PhotoSlotSpec } from "@/lib/photoSlots";

type Props = {
  slot: PhotoSlotSpec;
  className?: string;
  /** rasio jendela; default mengikuti rasio yang diminta spec */
  ratio?: string;
};

/**
 * Rangka jujur untuk foto yang belum ada.
 *
 * Tiap slot menyebut apa yang perlu difoto, kapan, dan dari arah mana cahayanya.
 * Semua teks duduk di alas kertas, jadi slot ini tetap terbaca di fase siang
 * maupun senja. Dipakai di hero (slot 2) dan seksi senja (slot 4 dan 5).
 */
export default function PhotoSlot({ slot, className = "", ratio }: Props) {
  const nomor = String(slot.no).padStart(2, "0");

  return (
    <figure className={`slot-frame ${className}`}>
      <div
        className="slot-frame__window"
        style={{ aspectRatio: ratio ?? slot.ratio.replace(":", " / ") }}
      >
        <span className="slot-frame__no" aria-hidden="true">
          {nomor}
        </span>
        <span className="slot-frame__direction">
          <span className="slot-frame__direction-mark" aria-hidden="true" />
          {slot.direction}
        </span>
      </div>

      <figcaption className="slot-frame__caption">
        <span className="slot-frame__tag">Slot {nomor} · foto belum ada</span>
        <p className="slot-frame__title">{slot.title}</p>
        <p className="slot-frame__line">
          {slot.when} · {slot.tool} · rasio {slot.ratio}
        </p>
        <p className="slot-frame__note">{slot.light}</p>
      </figcaption>
    </figure>
  );
}
