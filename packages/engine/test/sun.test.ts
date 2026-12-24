/**
 * R0.4: sunrise and sunset.
 * - Golden fixtures (pyswisseph, SUN-LIMB-NOREFR): within the fixture's 1-second truncation.
 * - Kalnirnay Mumbai edition (MUM): 100% of printed values within 1 minute (BUILD_HANDOFF R0.4).
 * The day search starts at local midnight. Mumbai is a fixed +05:30 offset here; general time-zone
 * conversion arrives with the bundled tzdb in R0.8.
 */
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import type { SwissEph } from "../src/ephemeris/swe.ts";
import { sunEvents } from "../src/panchang/sun.ts";
import { jdUtFromInstant } from "../src/time/julian.ts";
import type { Place } from "../src/types.ts";
import { goldenNames, loadGolden, repoRoot } from "./helpers/fixtures.ts";
import { loadWithSe1 } from "./helpers/swe.ts";

const IST_OFFSET = "+05:30";
const SECONDS_PER_DAY = 86400;

const MUMBAI: Place = {
  name: "Mumbai",
  latitude: 18.975,
  longitude: 72.826,
  elevationM: 0,
  timeZone: "Asia/Kolkata",
  source: "gazetteer",
};

const localMidnightJdUt = (date: string): number => jdUtFromInstant(`${date}T00:00:00${IST_OFFSET}`);

/** Minutes after local (IST) midnight of `date` for a UT Julian day, unrounded. */
function istMinutesOfDay(jdUt: number, date: string): number {
  return (jdUt - localMidnightJdUt(date)) * 1440;
}

let swe: SwissEph;
beforeAll(async () => {
  swe = await loadWithSe1();
});

describe.each(goldenNames)("golden fixture %s: sun times (SUN-LIMB-NOREFR)", (name) => {
  it("sunrise, sunset and next sunrise match within the fixture's truncation to the second", () => {
    const day = loadGolden(name).dayReport;
    const ev = sunEvents(swe, localMidnightJdUt(day.query.localDate), day.query.place, "SUN-LIMB-NOREFR");
    const pairs: Array<[string, number | null, string | null]> = [
      ["sunrise", ev.sunriseJdUt, day.sun.sunrise],
      ["sunset", ev.sunsetJdUt, day.sun.sunset],
      ["nextSunrise", ev.nextSunriseJdUt, day.sun.nextSunrise],
    ];
    for (const [label, ours, fixtureIso] of pairs) {
      if (ours === null || fixtureIso === null) throw new Error(`${label}: unexpected null`);
      // Fixture instants drop microseconds (truncate), so ours - fixture should lie in [0, 1) s.
      const diffSeconds = (ours - jdUtFromInstant(fixtureIso)) * SECONDS_PER_DAY;
      expect(diffSeconds, label).toBeGreaterThan(-0.5);
      expect(diffSeconds, label).toBeLessThan(1.5);
    }
  });
});

describe("Kalnirnay Mumbai edition (MUM) sunrise and sunset", () => {
  const rows = readFileSync(`${repoRoot}fixtures/kalnirnay/sun_2026_mumbai_edition.csv`, "utf-8")
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => {
      const [date, rise, set] = line.split(",");
      if (!date || !rise || !set) throw new Error(`bad row: ${line}`);
      return { date, rise, set };
    });
  const toMinutes = (hhmm: string): number => {
    const [h, m] = hhmm.split(".").map(Number);
    if (h === undefined || m === undefined) throw new Error(`bad time ${hhmm}`);
    return h * 60 + m;
  };

  it("SUN-LIMB-NOREFR: every printed value within 1 minute", () => {
    let n = 0;
    let exactRounded = 0;
    let exactTruncated = 0;
    let maxAbsMin = 0;
    const failures: string[] = [];
    for (const row of rows) {
      const ev = sunEvents(swe, localMidnightJdUt(row.date), MUMBAI, "SUN-LIMB-NOREFR");
      for (const [label, jd, printed] of [
        ["rise", ev.sunriseJdUt, row.rise],
        ["set", ev.sunsetJdUt, row.set],
      ] as const) {
        if (jd === null) throw new Error(`${row.date} ${label}: no event`);
        const oursMin = istMinutesOfDay(jd, row.date);
        const printedMin = toMinutes(printed);
        const rounded = Math.round(oursMin);
        const truncated = Math.floor(oursMin);
        n++;
        if (rounded === printedMin) exactRounded++;
        if (truncated === printedMin) exactTruncated++;
        const absDiff = Math.abs(rounded - printedMin);
        maxAbsMin = Math.max(maxAbsMin, absDiff);
        if (absDiff > 1) failures.push(`${row.date} ${label}: ours ${rounded} printed ${printedMin}`);
      }
    }
    console.info(
      `[R0.4] Kalnirnay MUM: ${n} values; exact minute ${((100 * exactRounded) / n).toFixed(1)}% (rounded), ` +
        `${((100 * exactTruncated) / n).toFixed(1)}% (truncated); max |Δ| ${maxAbsMin} min`,
    );
    expect(failures).toEqual([]);
    expect(n).toBe(rows.length * 2);
  });
});

describe("sunrise models", () => {
  it("order at Mumbai: SUN-ASTRO rises first, SUN-HINDU last; reverse at sunset", () => {
    const from = localMidnightJdUt("2026-12-18");
    const astro = sunEvents(swe, from, MUMBAI, "SUN-ASTRO");
    const limb = sunEvents(swe, from, MUMBAI, "SUN-LIMB-NOREFR");
    const hindu = sunEvents(swe, from, MUMBAI, "SUN-HINDU");
    const rise = [astro, limb, hindu].map((e) => e.sunriseJdUt ?? Number.NaN);
    const set = [astro, limb, hindu].map((e) => e.sunsetJdUt ?? Number.NaN);
    expect(rise[0]).toBeLessThan(rise[1] ?? Number.NaN);
    expect(rise[1]).toBeLessThan(rise[2] ?? Number.NaN);
    expect(set[0]).toBeGreaterThan(set[1] ?? Number.NaN);
    expect(set[1]).toBeGreaterThan(set[2] ?? Number.NaN);
  });

  it("returns null (not a guess) when the Sun does not rise: Tromsø in polar night", () => {
    const tromso: Place = {
      name: "Tromsø",
      latitude: 69.649,
      longitude: 18.956,
      timeZone: "Europe/Oslo",
      source: "manual",
    };
    const ev = sunEvents(swe, jdUtFromInstant("2026-12-21T00:00:00+01:00"), tromso, "SUN-LIMB-NOREFR");
    expect(ev.sunriseJdUt).toBeNull();
    expect(ev.sunsetJdUt).toBeNull();
  });
});
