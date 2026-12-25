/**
 * R2.4: the Any Time view (minute-level, any place). Done when: the primary user's example
 * (18 Dec 2026, 14:30, Sangamner) matches the golden fixture, here through the same query the
 * screen builds from its inputs and the app's own place data.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import type { Engine } from "@kaalora/engine/engine";
import { jdUtFromInstant } from "@kaalora/engine/time/julian";
import type { MomentReport, Place } from "@kaalora/engine/types";
import { PLACES } from "../src/engine/places";
import { anyTimeQuery, anyTimeResult, customPlace, parseDegrees } from "../src/model/anyTime";
import { loadEngine } from "./helpers";

const goldenPath = fileURLToPath(
  new URL("../../../fixtures/golden/sangamner_2026-12-18.json", import.meta.url),
);
const golden = (JSON.parse(readFileSync(goldenPath, "utf-8")) as { momentReport: MomentReport }).momentReport;

/** The fixture's 6-decimal rounding plus the measured 0.0015″ library difference (see engine R1.1). */
const DEG_TOLERANCE = 1e-6 + 0.0015 / 3600;
/** Fixture hora times are truncated to the second. */
const SECONDS_TOLERANCE = 1;

let engine: Engine;
beforeAll(async () => {
  engine = await loadEngine();
});

function reportOf(date: string, clock: string, place: Place): MomentReport {
  const r = anyTimeResult(engine, anyTimeQuery(date, clock, place));
  if (!r.report) throw new Error(`no report: ${r.error.message}`);
  return r.report;
}

function expectMatchesGolden(ours: MomentReport): void {
  expect(ours.grahas.map((g) => g.graha)).toEqual(golden.grahas.map((g) => g.graha));
  ours.grahas.forEach((g, i) => {
    const ref = golden.grahas[i];
    if (!ref) throw new Error(`missing golden graha ${i}`);
    expect(g.sign.id, g.graha).toBe(ref.sign.id);
    expect(g.nakshatra.id, g.graha).toBe(ref.nakshatra.id);
    expect(g.pada, g.graha).toBe(ref.pada);
    expect(g.motion, g.graha).toBe(ref.motion);
    expect(Math.abs(g.longitude - ref.longitude), g.graha).toBeLessThanOrEqual(DEG_TOLERANCE);
    expect(Math.abs(g.degreeInSign - ref.degreeInSign), g.graha).toBeLessThanOrEqual(DEG_TOLERANCE);
  });
  expect(ours.lagna.sign.id).toBe(golden.lagna.sign.id);
  expect(ours.lagna.lord).toBe(golden.lagna.lord);
  expect(Math.abs(ours.lagna.longitude - golden.lagna.longitude)).toBeLessThanOrEqual(DEG_TOLERANCE);
  const { start, end, ...hora } = ours.hora;
  const { start: refStart, end: refEnd, ...refHora } = golden.hora;
  expect(hora).toEqual(refHora);
  for (const [a, b] of [
    [start, refStart],
    [end, refEnd],
  ] as const) {
    expect(Math.abs(jdUtFromInstant(a) - jdUtFromInstant(b)) * 86400).toBeLessThan(SECONDS_TOLERANCE);
  }
  for (const k of ["tithi", "nakshatra", "yoga", "karana", "moonSign"] as const) {
    expect(ours[k].id, k).toBe(golden[k].id);
    expect(ours[k].label, k).toEqual(golden[k].label);
  }
  expect(ours.tithi.paksha).toBe(golden.tithi.paksha);
  expect(ours.record.conventions).toEqual(golden.record.conventions);
  // Same instant; the fixture writes UTC as +00:00, the engine as Z.
  expect(jdUtFromInstant(ours.record.utcInstant ?? "")).toBe(jdUtFromInstant(golden.record.utcInstant ?? ""));
}

describe("the primary user's example: 18 Dec 2026, 14:30, Sangamner", () => {
  it("the app's Sangamner is the fixture's place, and the screen's query is the fixture's wall time", () => {
    const q = anyTimeQuery("2026-12-18", "14:30", PLACES.sangamner);
    expect(q.place).toEqual(golden.query.place);
    expect(`${q.localDateTime}:00`).toBe(golden.query.localDateTime);
  });

  it("matches the golden fixture through the Any Time path", () => {
    expectMatchesGolden(reportOf("2026-12-18", "14:30", PLACES.sangamner));
  });

  it("gives the same report when Sangamner is typed as coordinates", () => {
    const typed = customPlace({
      name: "Sangamner",
      latitude: "19.567 N",
      longitude: "74.211 E",
      timeZone: "Asia/Kolkata",
    });
    expect(typed.errors).toEqual([]);
    if (!typed.place) throw new Error("custom place rejected");
    expect(typed.place).toEqual(PLACES.sangamner);
    expectMatchesGolden(reportOf("2026-12-18", "14:30", typed.place));
  });

  it("is minute-level: 14:31 moves the Moon by one minute of its speed", () => {
    const a = reportOf("2026-12-18", "14:30", PLACES.sangamner);
    const b = reportOf("2026-12-18", "14:31", PLACES.sangamner);
    const moonA = a.grahas.find((g) => g.graha === "MOON");
    const moonB = b.grahas.find((g) => g.graha === "MOON");
    if (!moonA || !moonB) throw new Error("no Moon");
    const expectedDeg = moonA.speedDegPerDay / 1440;
    expect(Math.abs(moonB.longitude - moonA.longitude - expectedDeg)).toBeLessThan(expectedDeg * 0.01);
    expect(b.record.utcInstant).toBe("2026-12-18T09:01:00Z");
  });
});

describe("a place given by coordinates", () => {
  it.each([
    ["19.567", 19.567],
    ["+19.567", 19.567],
    ["19,567", 19.567],
    ["19.567 N", 19.567],
    ["19.567n", 19.567],
    ["33.87 S", -33.87],
    ["-33.87", -33.87],
    ["0", 0],
  ])("latitude %s -> %d", (text, value) => {
    expect(parseDegrees(text, "N", "S")).toBe(value);
  });

  it.each(["", "abc", "19.5.6", "19.567 E", "-19.567 N", "19 34"])("latitude %j is rejected", (text) => {
    expect(parseDegrees(text, "N", "S")).toBeNull();
  });

  it("names the fields to fix: out-of-range degrees, a blank name, an unknown zone", () => {
    expect(
      customPlace({ name: " ", latitude: "91", longitude: "181", timeZone: "Mars/Olympus" }).errors,
    ).toEqual(["name", "latitude", "longitude", "timeZone"]);
    expect(
      customPlace({ name: "Pole", latitude: "90 N", longitude: "180 W", timeZone: "UTC" }).errors,
    ).toEqual([]);
  });

  it("works anywhere: New York 14:30 is computed in its own zone", () => {
    const ny = customPlace({
      name: "New York",
      latitude: "40.7128",
      longitude: "-74.006",
      timeZone: "America/New_York",
    });
    if (!ny.place) throw new Error("rejected");
    const r = reportOf("2026-12-18", "14:30", ny.place);
    expect(r.record.utcInstant).toBe("2026-12-18T19:30:00Z");
    expect(r.hora.start.endsWith("-05:00")).toBe(true);
  });

  it("says why there is no report: a DST gap, or no sunrise (polar night)", () => {
    const ny = customPlace({
      name: "New York",
      latitude: "40.7128",
      longitude: "-74.006",
      timeZone: "America/New_York",
    });
    const tromso = customPlace({
      name: "Tromsø",
      latitude: "69.65 N",
      longitude: "18.96 E",
      timeZone: "Europe/Oslo",
    });
    if (!ny.place || !tromso.place) throw new Error("rejected");
    expect(anyTimeResult(engine, anyTimeQuery("2026-03-08", "02:30", ny.place)).error?.kind).toBe(
      "LOCAL_TIME",
    );
    expect(anyTimeResult(engine, anyTimeQuery("2026-12-18", "12:00", tromso.place)).error?.kind).toBe(
      "NO_SUNRISE",
    );
  });
});
