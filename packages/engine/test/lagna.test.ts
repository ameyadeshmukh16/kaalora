/**
 * R2.3: Lagna spans with exact change times, and the hourly Lagna table with grahas in the Lagna
 * (BUILD_HANDOFF R2.3; contract v0.4 `DayReport.lagnaHours`).
 * Done when: changes bracketed every 5 min, solved to 1 s, verified 1 s either side.
 *
 * The lagna sign only moves forward (below the polar circles), so bisection finds the first change
 * in a step even when a sign is shorter than the step. Measured shortest sign: 75 min at 37° (all of
 * India is 8-37°), 51 min at London, 8 min at 65°, 3 min at 66°. Oulu (65.0°) is the hard case here.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { Engine } from "../src/engine.ts";
import { CYCLE_STEP_MINUTES, lagnaSignIndexFn } from "../src/events/cycles.ts";
import type { IndexFn } from "../src/events/solver.ts";
import type { SwissEph } from "../src/ephemeris/swe.ts";
import { signIndex } from "../src/panchang/elements.ts";
import { daysFromCivil } from "../src/time/civil.ts";
import { jdUtFromInstant } from "../src/time/julian.ts";
import type { DayReport, Place } from "../src/types.ts";
import { dateOf, PLACES } from "./helpers/sample.ts";
import { loadWithSe1, se1Bytes, wasmBytes } from "./helpers/swe.ts";

const SECONDS_PER_DAY = 86400;
const s = (seconds: number): number => seconds / SECONDS_PER_DAY;

let engine: Engine;
let swe: SwissEph;
beforeAll(async () => {
  swe = await loadWithSe1();
  engine = new Engine({ wasmBinary: wasmBytes(), ephemerisFiles: se1Bytes() });
  await engine.init();
});

const OULU: Place = {
  name: "Oulu",
  latitude: 65.0121,
  longitude: 25.4651,
  timeZone: "Europe/Helsinki",
  source: "manual",
};
const placeNamed = (name: string): Place => {
  const p = name === "Oulu" ? OULU : PLACES.find((x) => x.name === name);
  if (!p) throw new Error(`no sample place ${name}`);
  return p;
};
const shiftDate = (localDate: string, days: number): string => {
  const [y = 0, m = 0, d = 0] = localDate.split("-").map(Number);
  return dateOf(daysFromCivil(y, m, d) + days);
};

// London and New York dates include their 2026 DST changes (29 Mar, 25 Oct; 8 Mar, 1 Nov).
const CASES = [
  { place: "Mumbai", from: "2026-12-20", days: 7 },
  { place: "Delhi", from: "2026-06-20", days: 2 },
  { place: "London", from: "2026-03-28", days: 2 },
  { place: "London", from: "2026-10-24", days: 2 },
  { place: "New York", from: "2026-03-07", days: 2 },
  { place: "New York", from: "2026-10-31", days: 2 },
  { place: "Oulu", from: "2026-03-20", days: 2 },
] as const;

describe.each(CASES)("lagna at $place from $from", ({ place: name, from, days }) => {
  const place = placeNamed(name);
  const dates = Array.from({ length: days }, (_, i) => shiftDate(from, i));
  const reports: DayReport[] = [];
  let f: IndexFn;
  beforeAll(() => {
    f = lagnaSignIndexFn(swe, place, "LAHIRI");
    for (const d of dates) reports.push(engine.day({ localDate: d, place }));
  });

  it("the grid step is 5 minutes", () => {
    expect(CYCLE_STEP_MINUTES.lagnaSign).toBe(5);
  });

  it("every change: old sign 1 s before, new sign 1 s after, exact to well under 1 s, in zodiac order", () => {
    for (const r of reports) {
      const spans = r.lagnaSpans;
      for (let i = 1; i < spans.length; i++) {
        const prev = spans[i - 1];
        const cur = spans[i];
        if (!prev || !cur) throw new Error("missing span");
        const label = `${r.query.localDate} ${prev.sign.id} -> ${cur.sign.id}`;
        expect(prev.end, label).toBe(cur.start);
        expect(cur.sign.index, label).toBe((prev.sign.index % 12) + 1);
        const jd = jdUtFromInstant(cur.start);
        const old = prev.sign.index - 1;
        const next = cur.sign.index - 1;
        expect(f(jd - s(1)), `${label} -1 s`).toBe(old);
        expect(f(jd + s(1)), `${label} +1 s`).toBe(next);
        // Solved to 0.1 s (ISO keeps milliseconds): still the old sign 0.15 s before, new just after.
        expect(f(jd - s(0.15)), `${label} -0.15 s`).toBe(old);
        expect(f(jd + s(0.001)), `${label} +1 ms`).toBe(next);
      }
    }
  });

  it("a 10-second scan finds the same changes and nothing else", () => {
    for (const r of reports) {
      const fromJd = jdUtFromInstant(r.lagnaSpans[0]?.end ?? "");
      const untilJd = jdUtFromInstant(r.lagnaSpans.at(-1)?.start ?? "");
      const step = s(10);
      const sampled: number[] = [];
      let prev = f(fromJd + s(0.5));
      for (let jd = fromJd + s(0.5); jd <= untilJd + step + s(0.5); jd += step) {
        const v = f(jd);
        if (v !== prev) sampled.push(jd);
        prev = v;
      }
      const solved = r.lagnaSpans.slice(2).map((x) => jdUtFromInstant(x.start));
      expect(sampled.length, r.query.localDate).toBe(solved.length);
      sampled.forEach((jd, i) => {
        const diff = jd - (solved[i] ?? Number.NaN);
        // The solved time is at most 0.1 s after the true change (bisection precision).
        expect(diff, `${r.query.localDate} change ${i}`).toBeGreaterThan(-s(0.1));
        expect(diff, `${r.query.localDate} change ${i}`).toBeLessThanOrEqual(step);
      });
    }
  });

  it("hourly table: whole local hours in [sunrise, next sunrise), each matching moment() and its span", () => {
    for (const r of reports) {
      const sunrise = jdUtFromInstant(r.sun.sunrise ?? "");
      const nextSunrise = jdUtFromInstant(r.sun.nextSunrise ?? "");
      const rows = r.lagnaHours;
      expect(rows.length, r.query.localDate).toBeGreaterThanOrEqual(22);
      rows.forEach((row, i) => {
        const label = `${r.query.localDate} ${row.at}`;
        const jd = jdUtFromInstant(row.at);
        expect(row.at.slice(13, 23), label).toMatch(/^:00:00[+-]/);
        expect(jd, label).toBeGreaterThanOrEqual(sunrise);
        expect(jd, label).toBeLessThan(nextSunrise);
        if (i > 0) expect(jd, label).toBeGreaterThan(jdUtFromInstant(rows[i - 1]?.at ?? ""));
        expect(row.classification).toBe("CALCULATED");

        const span = r.lagnaSpans.find((x) => jdUtFromInstant(x.start) <= jd && jd < jdUtFromInstant(x.end));
        expect(span?.sign.index, `${label} span`).toBe(row.lagna.sign.index);
        expect(row.lagna.lord, label).toBe(span?.lord);

        // A repeated fall-back hour cannot be named by wall time alone; moment() rejects it.
        const repeated = rows.some((o) => o !== row && o.at.slice(0, 16) === row.at.slice(0, 16));
        if (repeated) return;
        const m = engine.moment({ localDateTime: row.at.slice(0, 19), place });
        expect(row.lagna, label).toEqual(m.lagna);
        expect(row.grahasInLagna, label).toEqual(
          m.grahas.filter((g) => signIndex(g.longitude) === m.lagna.sign.index - 1).map((g) => g.graha),
        );
      });
    }
  });
});

describe("hourly table on DST change days follows the clock", () => {
  const wallHours = (r: DayReport): string[] => r.lagnaHours.map((x) => x.at.slice(11, 13) + x.at.slice(-6));

  it("London spring forward (2026-03-29 01:00 GMT -> 02:00 BST): no 01:00 row", () => {
    const r = engine.day({ localDate: "2026-03-28", place: placeNamed("London") });
    const hours = wallHours(r);
    expect(hours).toContain("00+00:00");
    expect(hours.some((h) => h.startsWith("01"))).toBe(false);
    expect(hours).toContain("02+01:00");
  });

  it("London fall back (2026-10-25 02:00 BST -> 01:00 GMT): 01:00 twice, once in each offset", () => {
    const r = engine.day({ localDate: "2026-10-24", place: placeNamed("London") });
    const hours = wallHours(r);
    expect(hours.filter((h) => h.startsWith("01"))).toEqual(["01+01:00", "01+00:00"]);
  });

  it("India: 24 or 25 rows a day, exactly one hour apart, all at +05:30", () => {
    for (let i = 0; i < 7; i++) {
      const r = engine.day({ localDate: shiftDate("2026-12-20", i), place: placeNamed("Mumbai") });
      expect([24, 25]).toContain(r.lagnaHours.length);
      r.lagnaHours.forEach((row, k) => {
        expect(row.at.endsWith("+05:30")).toBe(true);
        if (k > 0) {
          const gapSeconds =
            (jdUtFromInstant(row.at) - jdUtFromInstant(r.lagnaHours[k - 1]?.at ?? "")) * SECONDS_PER_DAY;
          expect(Math.abs(gapSeconds - 3600)).toBeLessThan(0.001);
        }
      });
    }
  });
});
