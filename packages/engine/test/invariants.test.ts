/**
 * R1.3: invariants on engine output over many dates and places (BUILD_HANDOFF R1.3).
 * Ketu = Rahu + 180; every Panchang element advances by one at each boundary; spans contiguous;
 * 24 horas contiguous from sunrise to next sunrise; and the other contract invariants in
 * helpers/invariants.ts. Dates come from a seeded generator, so every run checks the same sample.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { Engine } from "../src/engine.ts";
import { NoSunriseError } from "../src/panchang/hinduDay.ts";
import { daysFromCivil } from "../src/time/civil.ts";
import { LocalTimeError } from "../src/time/local.ts";
import type { Place } from "../src/types.ts";
import { expectDayInvariants, expectMomentInvariants } from "./helpers/invariants.ts";
import { dateOf, FIRST_DAY, LAST_DAY, PLACES, randomMoments, seeded } from "./helpers/sample.ts";
import { se1Bytes, wasmBytes } from "./helpers/swe.ts";

let engine: Engine;
beforeAll(async () => {
  engine = new Engine({ wasmBinary: wasmBytes(), ephemerisFiles: se1Bytes() });
  await engine.init();
});

describe("moment invariants", () => {
  it("1,000 random moments, 1900-2099, seven places", { timeout: 60_000 }, () => {
    let checked = 0;
    for (const { place, localDateTime } of randomMoments(20261225, 1000)) {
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
