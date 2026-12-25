/**
 * Contract invariants (brief section 9). Written against types.ts so the same checks run on the
 * golden fixtures and on engine output (R1.3). Tolerances allow the fixtures' 6-decimal rounding.
 */
import { expect } from "vitest";
import { RULES } from "../../src/rules/ruleSet.ts";
import { BUNDLED_TZDB } from "../../src/time/bundledTzdb.ts";
import { jdUtFromInstant } from "../../src/time/julian.ts";
import { localFromJdUt } from "../../src/time/local.ts";
import type { DayReport, GrahaId, MomentReport, Named, Span } from "../../src/types.ts";

const GRAHA_ORDER: GrahaId[] = [
  "SUN",
  "MOON",
  "MARS",
  "MERCURY",
  "JUPITER",
  "VENUS",
  "SATURN",
  "RAHU",
  "KETU",
];
const DEG_TOLERANCE = 1e-5;

const ms = (iso: string): number => Date.parse(iso);

function angleDiffDeg(aDeg: number, bDeg: number): number {
  return ((((aDeg - bDeg) % 360) + 540) % 360) - 180;
}

export function expectMomentInvariants(report: MomentReport): void {
  expect(report.grahas.map((g) => g.graha)).toEqual(GRAHA_ORDER);
  const rahu = report.grahas[7];
  const ketu = report.grahas[8];
  if (!rahu || !ketu) throw new Error("missing nodes");
  expect(Math.abs(angleDiffDeg(ketu.longitude, rahu.longitude + 180))).toBeLessThan(1e-6);
  expect(ketu.speedDegPerDay).toBe(rahu.speedDegPerDay);
  for (const g of report.grahas) {
    expect(g.longitude).toBeGreaterThanOrEqual(0);
    expect(g.longitude).toBeLessThan(360);
    expect(g.sign.index).toBe(Math.floor(g.longitude / 30) + 1);
    expect(g.nakshatra.index).toBe(Math.floor(g.longitude / (360 / 27)) + 1);
    expect(g.pada).toBe((Math.floor(g.longitude / (360 / 108)) % 4) + 1);
    expect(Math.abs(g.degreeInSign - (g.longitude % 30))).toBeLessThan(DEG_TOLERANCE);
    const expectedMotion =
      Math.abs(g.speedDegPerDay) < RULES.stationarySpeedDegPerDay
        ? "STATIONARY"
        : g.speedDegPerDay < 0
          ? "RETROGRADE"
          : "DIRECT";
    expect(g.motion, g.graha).toBe(expectedMotion);
  }
  // Mean node always moves backwards; Sun and Moon never do.
  expect(rahu.motion).toBe("RETROGRADE");
  expect(report.grahas[0]?.motion).toBe("DIRECT");
  expect(report.grahas[1]?.motion).toBe("DIRECT");

  const { lagna } = report;
  expect(lagna.sign.index).toBe(Math.floor(lagna.longitude / 30) + 1);
  expect(lagna.lord).toBe(RULES.rashiLord[lagna.sign.index - 1]);
  expect(Math.abs(lagna.degreeInSign - (lagna.longitude % 30))).toBeLessThan(DEG_TOLERANCE);

  const moon = report.grahas[1];
  expect(report.nakshatra).toEqual(moon?.nakshatra);
  expect(report.moonSign).toEqual(moon?.sign);
  expect(report.tithi.paksha).toBe(report.tithi.index <= 15 ? "SHUKLA" : "KRISHNA");
  // Each tithi holds two karanas: half-tithi k belongs to tithi floor(k / 2).
  expect(Math.floor((report.karana.index - 1) / 2)).toBe(report.tithi.index - 1);

  const utcInstant = report.record.utcInstant;
  if (!utcInstant) throw new Error("moment record must carry utcInstant");
  expect(ms(report.hora.start)).toBeLessThanOrEqual(ms(utcInstant));
  expect(ms(report.hora.end)).toBeGreaterThan(ms(utcInstant));
}

export function expectContiguous<T>(spans: Span<T>[], coverFrom: string, coverTo: string): void {
  expect(spans.length).toBeGreaterThan(0);
  const first = spans[0];
  const last = spans[spans.length - 1];
  if (!first || !last) throw new Error("empty spans");
  expect(ms(first.start)).toBeLessThanOrEqual(ms(coverFrom));
  expect(ms(last.end)).toBeGreaterThanOrEqual(ms(coverTo));
  for (let i = 1; i < spans.length; i++) {
    expect(spans[i]?.start).toBe(spans[i - 1]?.end);
  }
  for (const s of spans) expect(ms(s.end)).toBeGreaterThan(ms(s.start));
}

/** Each span's index is the previous one's plus one, wrapping after `cycle`. */
export function expectAdvancesByOne(spans: Span<Named>[], cycle: number, label: string): void {
  for (let i = 1; i < spans.length; i++) {
    const prev = spans[i - 1]?.value.index ?? 0;
    expect(spans[i]?.value.index, `${label} after index ${prev}`).toBe((prev % cycle) + 1);
  }
}

/** The event solver bisects to 0.1 s (src/events/solver.ts). */
const SOLVER_PRECISION_MS = 100;

export interface DayInvariantOptions {
  /** Allowed error of derived instants: 2 ms for engine output (millisecond ISO), 1000 for fixtures truncated to the second. */
  timeToleranceMs?: number;
}

/** Equal-length parts, within the time tolerance. */
function expectEqualLengths(starts: string[], ends: string[], label: string, toleranceMs: number): void {
  const lengths = starts.map((s, i) => ms(ends[i] ?? "") - ms(s));
  const first = lengths[0] ?? 0;
  for (const l of lengths) expect(Math.abs(l - first), label).toBeLessThanOrEqual(toleranceMs);
}

function expectCleanWindowTiling(report: DayReport, sunrise: string, sunset: string): void {
  const kalamSegments = new Set(report.kalams.map((k) => k.segment));
  const pieces = [
    ...report.kalams.map((k) => ({ start: k.start, end: k.end, segments: [k.segment] })),
    ...report.cleanWindows.map((w) => ({ start: w.start, end: w.end, segments: w.segments })),
  ].sort((a, b) => ms(a.start) - ms(b.start));
  expect(pieces[0]?.start).toBe(sunrise);
  expect(pieces[pieces.length - 1]?.end).toBe(sunset);
  for (let i = 1; i < pieces.length; i++) expect(pieces[i]?.start).toBe(pieces[i - 1]?.end);
  expect(pieces.flatMap((p) => p.segments).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  for (const w of report.cleanWindows) {
    expect(w.classification).toBe("TRADITIONAL_RULE");
    expect(w.segments.length).toBeGreaterThan(0);
    for (const s of w.segments) expect(kalamSegments.has(s), `clean segment ${s}`).toBe(false);
    w.segments.forEach((s, i) => {
      if (i > 0) expect(s).toBe((w.segments[i - 1] ?? 0) + 1);
    });
  }
  for (let i = 1; i < report.cleanWindows.length; i++) {
    expect(ms(report.cleanWindows[i]?.start ?? "")).toBeGreaterThan(
      ms(report.cleanWindows[i - 1]?.end ?? ""),
    );
  }
}

export function expectDayInvariants(report: DayReport, options: DayInvariantOptions = {}): void {
  const tol = options.timeToleranceMs ?? 2;
  const { sunrise, sunset, nextSunrise } = report.sun;
  if (!sunrise || !sunset || !nextSunrise) throw new Error("polar day not expected here");
  expect(ms(sunrise)).toBeLessThan(ms(sunset));
  expect(ms(sunset)).toBeLessThan(ms(nextSunrise));

  const h = report.horas;
  expect(h).toHaveLength(24);
  expect(h[0]?.start).toBe(sunrise);
  expect(h[11]?.end).toBe(sunset);
  expect(h[12]?.start).toBe(sunset);
  expect(h[23]?.end).toBe(nextSunrise);
  for (let i = 1; i < 24; i++) expect(h[i]?.start).toBe(h[i - 1]?.end);
  expectEqualLengths(
    h.slice(0, 12).map((x) => x.start),
    h.slice(0, 12).map((x) => x.end),
    "day horas",
    tol,
  );
  expectEqualLengths(
    h.slice(12).map((x) => x.start),
    h.slice(12).map((x) => x.end),
    "night horas",
    tol,
  );
  // First lord = weekday lord; then the Chaldean sequence without a break, across sunset too.
  expect(h[0]?.lord).toBe(RULES.varaLord[report.panchang.vara.index - 1]);
  for (let i = 1; i < 24; i++) {
    const prev = RULES.horaSequence.indexOf(h[i - 1]?.lord ?? "SUN");
    expect(h[i]?.lord).toBe(RULES.horaSequence[(prev + 1) % 7]);
  }
  h.forEach((x, i) => expect(x.period).toBe(i < 12 ? "DAY" : "NIGHT"));

  const daytimeMs = ms(sunset) - ms(sunrise);
  for (const k of report.kalams) {
    expect(Math.abs(ms(k.end) - ms(k.start) - daytimeMs / 8), k.kind).toBeLessThanOrEqual(tol);
    expect(
      Math.abs(ms(k.start) - ms(sunrise) - ((k.segment - 1) * daytimeMs) / 8),
      k.kind,
    ).toBeLessThanOrEqual(tol);
  }
  expect(report.kalams.map((k) => k.kind)).toEqual(["RAHU_KALAM", "YAMAGANDA", "GULIKA_KALAM"]);
  // Clean windows (contract v0.3; the golden fixtures predate them): with the kalams they tile
  // sunrise to sunset exactly, without overlap, and never touch a kalam segment.
  if ("cleanWindows" in report) expectCleanWindowTiling(report, sunrise, sunset);

  const p = report.panchang;
  for (const spans of [p.tithi, p.nakshatra, p.yoga, p.karana, p.moonSign]) {
    expectContiguous(spans, sunrise, nextSunrise);
  }
  expectAdvancesByOne(p.tithi, 30, "tithi");
  expectAdvancesByOne(p.nakshatra, 27, "nakshatra");
  expectAdvancesByOne(p.yoga, 27, "yoga");
  expectAdvancesByOne(p.karana, 60, "karana");
  expectAdvancesByOne(p.moonSign, 12, "moonSign");
  for (const t of p.tithi) expect(t.value.paksha).toBe(t.value.index <= 15 ? "SHUKLA" : "KRISHNA");
  // Every tithi boundary is also a karana boundary. The two are solved separately, each to
  // SOLVER_PRECISION_MS, so the same instant may differ by that much.
  const karanaStartsMs = p.karana.map((k) => ms(k.start));
  for (const t of p.tithi.slice(1)) {
    const gapMs = Math.min(...karanaStartsMs.map((k) => Math.abs(k - ms(t.start))));
    expect(gapMs, `karana boundary at ${t.start}`).toBeLessThanOrEqual(Math.max(tol, SOLVER_PRECISION_MS));
  }

  expectContiguous(
    report.lagnaSpans.map((s) => ({
      value: s.sign,
      start: s.start,
      end: s.end,
      classification: s.classification,
    })),
    sunrise,
    nextSunrise,
  );
  for (let i = 1; i < report.lagnaSpans.length; i++) {
    const prev = report.lagnaSpans[i - 1];
    const cur = report.lagnaSpans[i];
    if (!prev || !cur) throw new Error("gap");
    expect(cur.sign.index).toBe((prev.sign.index % 12) + 1);
  }
  for (const s of report.lagnaSpans) expect(s.lord).toBe(RULES.rashiLord[s.sign.index - 1]);
  // Hourly Lagna table (contract v0.4; the golden fixtures predate it).
  if ("lagnaHours" in report) expectLagnaHours(report, sunrise, nextSunrise);
}

/** Whole local hours in [sunrise, next sunrise), in order, each with the sign of its lagna span. */
function expectLagnaHours(report: DayReport, sunrise: string, nextSunrise: string): void {
  let prevMs = -Infinity;
  for (const row of report.lagnaHours) {
    const at = ms(row.at);
    // An offset that is not whole minutes (historical local mean time) is shown in UTC ("Z", see
    // time/local.ts); the row is then still a whole hour of the local wall clock.
    const wall = row.at.endsWith("Z")
      ? localFromJdUt(BUNDLED_TZDB, report.query.place.timeZone, jdUtFromInstant(row.at)).localDateTime
      : row.at;
    expect(wall.slice(13, 19), row.at).toBe(":00:00");
    expect(at).toBeGreaterThanOrEqual(ms(sunrise));
    expect(at).toBeLessThan(ms(nextSunrise));
    expect(at).toBeGreaterThan(prevMs);
    prevMs = at;
    const span = report.lagnaSpans.find((x) => ms(x.start) <= at && at < ms(x.end));
    expect(row.lagna.sign.index, row.at).toBe(span?.sign.index);
    expect(row.lagna.lord).toBe(RULES.rashiLord[row.lagna.sign.index - 1]);
    expect(
      row.grahasInLagna.every(
        (g, i, a) => i === 0 || GRAHA_ORDER.indexOf(a[i - 1] ?? g) < GRAHA_ORDER.indexOf(g),
      ),
    ).toBe(true);
    expectHourAnalysis(row);
  }
}

/**
 * The hourly analysis (v0.5) re-derived from the row's own graha signs with plain counting, so it
 * checks the engine's drishti module rather than repeating it.
 */
function expectHourAnalysis(row: DayReport["lagnaHours"][number]): void {
  expect(row.grahas.map((g) => g.graha)).toEqual(GRAHA_ORDER);
  const signOf = (g: string): number => row.grahas.find((x) => x.graha === g)?.sign.index ?? NaN;
  const lagnaSign = row.lagna.sign.index;
  const house = (sign: number): number => ((sign - lagnaSign + 12) % 12) + 1;
  const inSign = (sign: number): string[] =>
    row.grahas.filter((g) => g.sign.index === sign).map((g) => g.graha);

  expect(row.grahasInLagna).toEqual(inSign(lagnaSign));
  expect(row.lagneshHouse, row.at).toBe(house(signOf(row.lagna.lord)));
  // Seven grahas cast 1 + 1 + 3 + 1 + 3 + 1 + 3 aspects; Rahu and Ketu none (rule table v1).
  expect(row.drishti).toHaveLength(13);
  for (const d of row.drishti) {
    expect(d.sign.index, `${row.at} ${d.from} ${d.nth}`).toBe(((signOf(d.from) - 1 + d.nth - 1) % 12) + 1);
    expect(d.house).toBe(house(d.sign.index));
    expect(d.grahas).toEqual(inSign(d.sign.index));
    expect(d.grahas).not.toContain(d.from);
  }
  expect(row.lagnaDrishti).toEqual([...new Set(row.drishti.filter((d) => d.house === 1).map((d) => d.from))]);
  expect(row.grahaDrishti.map((x) => `${x.from}>${x.to}@${x.nth}`)).toEqual(
    row.drishti.flatMap((d) => d.grahas.map((to) => `${d.from}>${to}@${d.nth}`)),
  );
}
