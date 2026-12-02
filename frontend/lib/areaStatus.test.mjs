import test from "node:test";
import assert from "node:assert/strict";

import {
  RSVP_AREAS,
  allAreasFull,
  defaultAreaStatus,
  formatAreaOptionLabel,
  parseAreaStatus,
} from "./areaStatus.ts";

test("parseAreaStatus returns all available for empty or invalid input", () => {
  for (const input of [undefined, null, "", "   ", "not-json", "{}"]) {
    const parsed = parseAreaStatus(input);
    for (const area of RSVP_AREAS) {
      assert.deepEqual(parsed[area], { state: "available" });
    }
  }
});

test("parseAreaStatus keeps valid states and notes and falls back bad entries", () => {
  const raw = JSON.stringify({
    Indoor: { state: "low", note: "sisa 2 kursi 1 meja" },
    Outdoor: { state: "full", note: "ignored" },
    "Indoor Smoking": { state: "bogus" },
    UnknownArea: { state: "full" },
  });
  const parsed = parseAreaStatus(raw);
  assert.deepEqual(parsed.Indoor, {
    state: "low",
    note: "sisa 2 kursi 1 meja",
  });
  assert.deepEqual(parsed.Outdoor, { state: "full" });
  assert.deepEqual(parsed["Indoor Smoking"], { state: "available" });
  assert.deepEqual(parsed["Co-working Space"], { state: "available" });
});

test("formatAreaOptionLabel formats available, low, and full options", () => {
  assert.equal(
    formatAreaOptionLabel("Indoor", { state: "available" }),
    "Indoor",
  );
  assert.equal(
    formatAreaOptionLabel("Indoor", { state: "low", note: "sisa 1 meja" }),
    "Indoor — sisa 1 meja",
  );
  assert.equal(
    formatAreaOptionLabel("Indoor", { state: "low" }),
    "Indoor — Hampir penuh",
  );
  assert.equal(
    formatAreaOptionLabel("Outdoor", { state: "full" }),
    "Outdoor — Full",
  );
  assert.equal(
    formatAreaOptionLabel("Co-working Space", {
      state: "low",
      note: "2 meja 4 kursi (tersedia 4 area)",
    }),
    "Co-working Space — 2 meja 4 kursi (tersedia 4 area)",
  );
  const longNote = "sisa 1 meja 2 kursi, 2 meja 1 kursi sangat panjang sekali";
  const formatted = formatAreaOptionLabel("Co-working Space", {
    state: "low",
    note: longNote,
  });
  assert.ok(formatted.endsWith("…"));
  assert.ok(formatted.length < `Co-working Space — ${longNote}`.length);
});

test("allAreasFull is true only when all four areas are full", () => {
  const def = defaultAreaStatus();
  assert.equal(allAreasFull(def), false);

  def.Indoor = { state: "full" };
  def.Outdoor = { state: "full" };
  def["Indoor Smoking"] = { state: "full" };
  def["Co-working Space"] = { state: "low", note: "sisa 1 meja" };
  assert.equal(allAreasFull(def), false);

  def["Co-working Space"] = { state: "full" };
  assert.equal(allAreasFull(def), true);
});
