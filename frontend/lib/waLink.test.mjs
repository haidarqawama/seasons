import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_WA_CAFE_PHONE,
  buildRsvpWhatsAppUrl,
  normalizeWhatsAppPhone,
} from "./waLink.ts";

test("normalizeWhatsAppPhone normalizes 08..., +62..., and falls back to default", () => {
  assert.equal(normalizeWhatsAppPhone(""), DEFAULT_WA_CAFE_PHONE);
  assert.equal(normalizeWhatsAppPhone("   "), DEFAULT_WA_CAFE_PHONE);
  assert.equal(normalizeWhatsAppPhone("082330741950"), "6282330741950");
  assert.equal(normalizeWhatsAppPhone("+62 823-3074-1950"), "6282330741950");
  assert.equal(normalizeWhatsAppPhone("6282330741950"), "6282330741950");
});

test("buildRsvpWhatsAppUrl builds wa.me URL with encoded reservation summary", () => {
  const url = buildRsvpWhatsAppUrl("082330741950", {
    name: "Budi Santoso",
    reserved_date: "2026-12-10",
    reserved_time: "19:30",
    area: "Indoor",
    party_size: 4,
  });

  assert.ok(url.startsWith("https://wa.me/6282330741950?text="));
  const decoded = decodeURIComponent(url.split("?text=")[1]);
  assert.ok(decoded.includes("Budi Santoso"));
  assert.ok(decoded.includes("10-12-2026"));
  assert.ok(decoded.includes("19:30"));
  assert.ok(decoded.includes("Indoor"));
  assert.ok(decoded.includes("4 orang"));
});
