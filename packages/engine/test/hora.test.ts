/**
 * R2.1: the Hora table (BUILD_HANDOFF R2.1). The Hindu day runs from sunrise to the next sunrise;
 * the first hora's lord is the lord of the weekday whose sunrise starts the day.
 * - Done when: a time at 03:00 belongs to the previous day's Hora table.
 * - Expected lords are written out by hand here, not read from the rule set, so the test checks the
 *   rule rather than the code agreeing with itself.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { Engine } from "../src/engine.ts";
import { daysFromCivil, weekdayOfDays } from "../src/time/civil.ts";
import { BUNDLED_TZDB } from "../src/time/bundledTzdb.ts";
import { jdUtFromInstant } from "../src/time/julian.ts";
import { localFromJdUt } from "../src/time/local.ts";
import type { DayReport, GrahaId, Hora, Place } from "../src/types.ts";
import { dateOf, PLACES } from "./helpers/sample.ts";
import { se1Bytes, wasmBytes } from "./helpers/swe.ts";

const SECONDS_PER_DAY = 86400;

let engine: Engine;
beforeAll(async () => {
  engine = new Engine({ wasmBinary: wasmBytes(), ephemerisFiles: se1Bytes() });
  await engine.init();
});

const placeNamed = (name: string): Place => {
  const p = PLACES.find((x) => x.name === name);
  if (!p) throw new Error(`no sample place ${name}`);
  return p;
};

/** Weekday (0 = Sunday) → lord of hora 1 (sunrise) and of hora 13 (sunset), by hand. */
const FIRST_DAY_LORD: GrahaId[] = ["SUN", "MOON", "MARS", "MERCURY", "JUPITER", "VENUS", "SATURN"];
const FIRST_NIGHT_LORD: GrahaId[] = ["JUPITER", "VENUS", "SATURN", "SUN", "MOON", "MARS", "MERCURY"];

const sameHora = (a: Hora, b: Hora): boolean =>
  a.number === b.number && a.lord === b.lord && a.start === b.start && a.end === b.end;

/** Wall time `offsetSeconds` from an instant, in the place's zone. */
const wallNear = (place: Place, instant: string, offsetSeconds: number): string =>
  localFromJdUt(
    BUNDLED_TZDB,
    place.timeZone,
    jdUtFromInstant(instant) + offsetSeconds / SECONDS_PER_DAY,
  ).localDateTime.slice(0, 19);

const shiftDate = (localDate: string, days: number): string => {
  const [y = 0, m = 0, d = 0] = localDate.split("-").map(Number);
  return dateOf(daysFromCivil(y, m, d) + days);
};

// 14 consecutive dates (every weekday twice), including the 2026 DST changes in London and New York.
const RANGES = [
  { place: "Mumbai", from: "2026-12-20" },
  { place: "Delhi", from: "2026-06-14" },
  { place: "London", from: "2026-03-22" },
  { place: "New York", from: "2026-10-27" },
] as const;

describe.each(RANGES)("Hora table at $place from $from", ({ place: name, from }) => {
  const place = placeNamed(name);
  const dates = Array.from({ length: 14 }, (_, i) => shiftDate(from, i));
  const days = new Map<string, DayReport>();
  beforeAll(() => {
    for (const d of [shiftDate(from, -1), ...dates]) days.set(d, engine.day({ localDate: d, place }));
  });
  const dayOf = (d: string): DayReport => {
    const r = days.get(d);
    if (!r) throw new Error(`no day report for ${d}`);
    return r;
  };

  it("03:00 belongs to the previous date's Hora table (a night hora), not its own", () => {
    for (const d of dates) {
      const hora = engine.moment({ localDateTime: `${d}T03:00`, place }).hora;
      const previous = dayOf(shiftDate(d, -1)).horas;
      expect(hora.period, d).toBe("NIGHT");
      expect(
        previous.some((h) => sameHora(h, hora)),
        `${d} 03:00 in ${shiftDate(d, -1)}'s table`,
      ).toBe(true);
      expect(
        dayOf(d).horas.some((h) => sameHora(h, hora)),
        `${d} 03:00 not in its own date's table`,
      ).toBe(false);
    }
  });

  it("hora 1 and hora 13 have the weekday's lords (hand-written table)", () => {
    for (const d of dates) {
      const [y = 0, m = 0, dd = 0] = d.split("-").map(Number);
      const weekday = weekdayOfDays(daysFromCivil(y, m, dd));
      const horas = dayOf(d).horas;
      expect(horas[0]?.lord, `${d} hora 1`).toBe(FIRST_DAY_LORD[weekday]);
      expect(horas[12]?.lord, `${d} hora 13`).toBe(FIRST_NIGHT_LORD[weekday]);
      expect(horas[0]?.start, `${d} hora 1 starts at sunrise`).toBe(dayOf(d).sun.sunrise);
      expect(horas[12]?.start, `${d} hora 13 starts at sunset`).toBe(dayOf(d).sun.sunset);
    }
  });

  it("hora 24 ends exactly at the next sunrise, where the next date's table starts", () => {
    for (const d of dates.slice(0, -1)) {
      const last = dayOf(d).horas[23];
      const next = dayOf(shiftDate(d, 1)).horas[0];
      expect(last?.end, `${d} hora 24 ends where the next day starts`).toBe(next?.start);
      expect(last?.end, `${d} hora 24 ends at next sunrise`).toBe(dayOf(d).sun.nextSunrise);
    }
  });

  it("2 s before sunrise is the previous day's hora 24; 2 s after is hora 1", () => {
    for (const d of dates) {
      const sunrise = dayOf(d).sun.sunrise;
      if (!sunrise) throw new Error(`no sunrise ${d}`);
      const before = engine.moment({ localDateTime: wallNear(place, sunrise, -2), place }).hora;
      const after = engine.moment({ localDateTime: wallNear(place, sunrise, 2), place }).hora;
      expect(sameHora(before, dayOf(shiftDate(d, -1)).horas[23] as Hora), `${d} before sunrise`).toBe(true);
      expect(sameHora(after, dayOf(d).horas[0] as Hora), `${d} after sunrise`).toBe(true);
    }
  });
});
