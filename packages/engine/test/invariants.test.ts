/**
 * R1.3: invariants on engine output over many dates and places (BUILD_HANDOFF R1.3).
 * Ketu = Rahu + 180; every Panchang element advances by one at each boundary; spans contiguous;
 * 24 horas contiguous from sunrise to next sunrise; and the other contract invariants in
 * helpers/invariants.ts. Dates come from a seeded generator, so every run checks the same sample.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { Engine } from "../src/engine.ts";
import { NoSunriseError } from "../src/panchang/hinduDay.ts";
import { civilFromDays, daysFromCivil } from "../src/time/civil.ts";
import { LocalTimeError } from "../src/time/local.ts";
import type { Place } from "../src/types.ts";
import { expectDayInvariants, expectMomentInvariants } from "./helpers/invariants.ts";
import { se1Bytes, wasmBytes } from "./helpers/swe.ts";

const PLACES: Place[] = [
  { name: "Mumbai", latitude: 18.975, longitude: 72.826, timeZone: "Asia/Kolkata", source: "gazetteer" },
  { name: "Delhi", latitude: 28.6139, longitude: 77.209, timeZone: "Asia/Kolkata", source: "manual" },
  { name: "Chennai", latitude: 13.0827, longitude: 80.2707, timeZone: "Asia/Kolkata", source: "manual" },
  { name: "Kathmandu", latitude: 27.7172, longitude: 85.324, timeZone: "Asia/Kathmandu", source: "manual" },
  { name: "London", latitude: 51.5074, longitude: -0.1278, timeZone: "Europe/London", source: "manual" },
  { name: "New York", latitude: 40.7128, longitude: -74.006, timeZone: "America/New_York", source: "manual" },
  { name: "Sydney", latitude: -33.8688, longitude: 151.2093, timeZone: "Australia/Sydney", source: "manual" },
];

/** Park-Miller generator: the same sample on every run. */
function seeded(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

const pad = (n: number): string => String(n).padStart(2, "0");
const dateOf = (days: number): string => {
  const { year, month, day } = civilFromDays(days);
  return `${year}-${pad(month)}-${pad(day)}`;
};
const FIRST_DAY = daysFromCivil(1900, 1, 1);
const LAST_DAY = daysFromCivil(2099, 12, 31);

let engine: Engine;
beforeAll(async () => {
  engine = new Engine({ wasmBinary: wasmBytes(), ephemerisFiles: se1Bytes() });
  await engine.init();
});

describe("moment invariants", () => {
  it("1,000 random moments, 1900-2099, seven places", { timeout: 60_000 }, () => {
    const rand = seeded(20261225);
    let checked = 0;
    for (let i = 0; i < 1000; i++) {
      const place = PLACES[Math.floor(rand() * PLACES.length)] ?? PLACES[0];
      const days = FIRST_DAY + Math.floor(rand() * (LAST_DAY - FIRST_DAY));
      const minuteOfDay = Math.floor(rand() * 1440);
      const localDateTime = `${dateOf(days)}T${pad(Math.floor(minuteOfDay / 60))}:${pad(minuteOfDay % 60)}`;
      if (!place) throw new Error("no place");
      try {
        expectMomentInvariants(engine.moment({ localDateTime, place }));
        checked++;
      } catch (e) {
        if (e instanceof LocalTimeError) continue; // DST gap or overlap: rejected by design
        throw new Error(`${place.name} ${localDateTime}: ${String(e)}`, { cause: e });
      }
    }
    expect(checked).toBeGreaterThan(990);
  });
});

describe("day invariants", () => {
  it("280 random days, 1900-2099, seven places", { timeout: 60_000 }, () => {
    const rand = seeded(1803);
    for (let i = 0; i < 280; i++) {
      const place = PLACES[i % PLACES.length];
      if (!place) throw new Error("no place");
      const localDate = dateOf(FIRST_DAY + Math.floor(rand() * (LAST_DAY - FIRST_DAY)));
      try {
        expectDayInvariants(engine.day({ localDate, place }));
      } catch (e) {
        throw new Error(`${place.name} ${localDate}: ${String(e)}`, { cause: e });
      }
    }
  });

  it("32 consecutive days at Mumbai cover all 30 tithis, 27 nakshatras, 27 yogas, 60 karanas", () => {
    const mumbai = PLACES[0];
    if (!mumbai) throw new Error("no place");
    const seen = {
      tithi: new Set<number>(),
      nakshatra: new Set<number>(),
      yoga: new Set<number>(),
      karana: new Set<number>(),
    };
    const start = daysFromCivil(2027, 1, 1);
    for (let d = 0; d < 32; d++) {
      const r = engine.day({ localDate: dateOf(start + d), place: mumbai });
      expectDayInvariants(r);
      for (const k of ["tithi", "nakshatra", "yoga", "karana"] as const)
        for (const s of r.panchang[k]) seen[k].add(s.value.index);
    }
    expect([seen.tithi.size, seen.nakshatra.size, seen.yoga.size, seen.karana.size]).toEqual([
      30, 27, 27, 60,
    ]);
  });

  it("days with a DST change (the Hindu day is 23 or 25 hours of wall clock)", () => {
    const cases: Array<[string, string]> = [
      ["New York", "2026-03-07"],
      ["New York", "2026-03-08"],
      ["New York", "2026-10-31"],
      ["New York", "2026-11-01"],
      ["London", "2026-03-28"],
      ["London", "2026-10-24"],
      ["Sydney", "2026-04-04"],
      ["Sydney", "2026-10-03"],
    ];
    for (const [name, localDate] of cases) {
      const place = PLACES.find((p) => p.name === name);
      if (!place) throw new Error(name);
      expectDayInvariants(engine.day({ localDate, place }));
    }
  });

  it("where the Sun does not rise or set, day() refuses instead of guessing (Tromsø)", () => {
    const tromso: Place = {
      name: "Tromsø",
      latitude: 69.649,
      longitude: 18.956,
      timeZone: "Europe/Oslo",
      source: "manual",
    };
    expect(() => engine.day({ localDate: "2026-12-21", place: tromso })).toThrow(NoSunriseError);
    expect(() => engine.day({ localDate: "2026-06-21", place: tromso })).toThrow(NoSunriseError);
  });
});
