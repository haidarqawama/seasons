export const RSVP_AREAS = [
  "Indoor",
  "Outdoor",
  "Indoor Smoking",
  "Co-working Space",
] as const;

export type AreaName = (typeof RSVP_AREAS)[number];
export type AreaState = "available" | "low" | "full";

export type AreaEntry = {
  state: AreaState;
  note?: string;
};

export type AreaStatusMap = Record<AreaName, AreaEntry>;

export function defaultAreaStatus(): AreaStatusMap {
  return {
    Indoor: { state: "available" },
    Outdoor: { state: "available" },
    "Indoor Smoking": { state: "available" },
    "Co-working Space": { state: "available" },
  };
}

export function parseAreaStatus(raw: unknown): AreaStatusMap {
  const out = defaultAreaStatus();
  if (typeof raw !== "string" || !raw.trim()) return out;

  let decoded: unknown;
  try {
    decoded = JSON.parse(raw);
  } catch {
    return out;
  }
  if (!decoded || typeof decoded !== "object" || Array.isArray(decoded)) {
    return out;
  }

  const record = decoded as Record<string, unknown>;
  for (const area of RSVP_AREAS) {
    const val = record[area];
    if (!val || typeof val !== "object" || Array.isArray(val)) continue;
    const entry = val as Record<string, unknown>;
    const state = entry.state;
    if (state === "available" || state === "full") {
      out[area] = { state };
    } else if (state === "low") {
      const note = typeof entry.note === "string" ? entry.note.trim() : "";
      out[area] = note ? { state: "low", note } : { state: "low" };
    }
  }
  return out;
}

const MAX_NOTE_LABEL = 80;

export function formatAreaOptionLabel(area: AreaName, entry: AreaEntry): string {
  if (entry.state === "full") return `${area} — Full`;
  if (entry.state === "low") {
    if (!entry.note) return `${area} — Hampir penuh`;
    const note =
      entry.note.length > MAX_NOTE_LABEL
        ? `${entry.note.slice(0, MAX_NOTE_LABEL - 1).trimEnd()}…`
        : entry.note;
    return `${area} — ${note}`;
  }
  return area;
}

export function allAreasFull(status: AreaStatusMap): boolean {
  return RSVP_AREAS.every((area) => status[area].state === "full");
}
