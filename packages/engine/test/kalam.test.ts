/**
 * R2.2: Rahu Kalam, Yamaganda and Gulika from the rule tables (BUILD_HANDOFF R2.2).
 * Done when: all 7 weekdays tested.
 *
 * The expected mapping is written by hand in its usual printed form, clock times for an idealised
 * 06:00-18:00 day (each kalam is 1h30m, one eighth of daytime), and turned into segments here. It is
 * not read from the rule set, so the test checks the rule, not the code agreeing with itself. The
 * engine then scales each segment to the real sunrise and sunset.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { Engine } from "../src/engine.ts";
import { daysFromCivil, weekdayOfDays } from "../src/time/civil.ts";
import { jdUtFromInstant } from "../src/time/julian.ts";
import type { DayReport, Kalam, Place } from "../src/types.ts";

type KalamKind = Kalam["kind"];
import { dateOf, PLACES } from "./helpers/sample.ts";
import { se1Bytes, wasmBytes } from "./helpers/swe.ts";

const MS_PER_DAY = 86400000;
/** ISO strings carry milliseconds; allow one rounding step either way. */
const ROUNDING_MS = 1;

let engine: Engine;
beforeAll(async () => {
  engine = new Engine({ wasmBinary: wasmBytes(), ephemerisFiles: se1Bytes() });
  await engine.init();
});

/** Start time on a 06:00-18:00 day, Sunday first, as commonly printed. */
const PRINTED_START: Record<KalamKind, string[]> = {
  //            Sun      Mon      Tue      Wed      Thu      Fri      Sat
  RAHU_KALAM: ["16:30", "07:30", "15:00", "12:00", "13:30", "10:30", "09:00"],
  YAMAGANDA: ["12:00", "10:30", "09:00", "07:30", "06:00", "15:00", "13:30"],
  GULIKA_KALAM: ["15:00", "13:30", "12:00", "10:30", "09:00", "07:30", "06:00"],
};

/** "HH:MM" on the idealised day → daytime eighth 1..8. */
const segmentOfPrinted = (clock: string): number => {
  const [h = 0, m = 0] = clock.split(":").map(Number);
  return (h * 60 + m - 6 * 60) / 90 + 1;
};

const KINDS = Object.keys(PRINTED_START) as KalamKind[];
const ms = (iso: string): number => Math.round(jdUtFromInstant(iso) * MS_PER_DAY);

const placeNamed = (name: string): Place => {
  const p = PLACES.find((x) => x.name === name);
  if (!p) throw new Error(`no sample place ${name}`);
  return p;
};

const shiftDate = (localDate: string, days: number): string => {
  const [y = 0, m = 0, d = 0] = localDate.split("-").map(Number);
  return dateOf(daysFromCivil(y, m, d) + days);
};

const weekdayOf = (localDate: string): number => {
  const [y = 0, m = 0, d = 0] = localDate.split("-").map(Number);
  return weekdayOfDays(daysFromCivil(y, m, d));
};

it("the hand-written table is a valid mapping: whole segments, three different ones each day", () => {
  for (let weekday = 0; weekday < 7; weekday++) {
    const segments = KINDS.map((k) => segmentOfPrinted(PRINTED_START[k][weekday] ?? ""));
    for (const s of segments)
      expect(Number.isInteger(s) && s >= 1 && s <= 8, `weekday ${weekday}`).toBe(true);
    expect(new Set(segments).size, `weekday ${weekday}`).toBe(3);
  }
});

// 14 consecutive dates (every weekday twice), including the 2026 DST changes in London and New York.
const RANGES = [
  { place: "Mumbai", from: "2026-12-20" },
  { place: "Chennai", from: "2026-06-14" },
  { place: "London", from: "2026-03-22" },
  { place: "New York", from: "2026-10-27" },
] as const;

describe.each(RANGES)("kalams at $place from $from", ({ place: name, from }) => {
  const place = placeNamed(name);
  const dates = Array.from({ length: 14 }, (_, i) => shiftDate(from, i));
  const reports = new Map<string, DayReport>();
  beforeAll(() => {
    for (const d of dates) reports.set(d, engine.day({ localDate: d, place }));
  });
  const reportOf = (d: string): DayReport => {
    const r = reports.get(d);
    if (!r) throw new Error(`no day report for ${d}`);
    return r;
  };

  it("covers all 7 weekdays", () => {
    expect(new Set(dates.map(weekdayOf)).size).toBe(7);
  });

  it("each kalam sits in its weekday's segment, one eighth of the real daytime", () => {
    for (const d of dates) {
      const r = reportOf(d);
      const { sunrise, sunset } = r.sun;
      if (!sunrise || !sunset) throw new Error(`no sun times ${d}`);
      const eighthMs = (ms(sunset) - ms(sunrise)) / 8;
      expect(
        r.kalams.map((k) => k.kind),
        d,
      ).toEqual(KINDS);
      for (const k of r.kalams) {
        const segment = segmentOfPrinted(PRINTED_START[k.kind][weekdayOf(d)] ?? "");
        const label = `${d} ${k.kind}`;
        expect(k.segment, label).toBe(segment);
        expect(k.classification, label).toBe("TRADITIONAL_RULE");
        expect(Math.abs(ms(k.start) - (ms(sunrise) + (segment - 1) * eighthMs)), label).toBeLessThanOrEqual(
          ROUNDING_MS,
        );
        expect(Math.abs(ms(k.end) - (ms(sunrise) + segment * eighthMs)), label).toBeLessThanOrEqual(
          ROUNDING_MS,
        );
        // Shown in the place's own offset on that date (DST included).
        expect(k.start.slice(-6), label).toBe(sunrise.slice(-6));
      }
    }
  });

  it("a kalam in the first or last eighth meets sunrise or sunset exactly", () => {
    for (const d of dates) {
      const r = reportOf(d);
      for (const k of r.kalams) {
        if (k.segment === 1) expect(k.start, `${d} ${k.kind}`).toBe(r.sun.sunrise);
        if (k.segment === 8) expect(k.end, `${d} ${k.kind}`).toBe(r.sun.sunset);
      }
    }
  });
});
