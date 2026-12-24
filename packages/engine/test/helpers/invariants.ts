/**
 * Contract invariants (brief section 9). Written against types.ts so the same checks run on
 * golden fixtures now and on engine output from R1 onwards.
 */
import { expect } from "vitest";
import type { DayReport, GrahaId, MomentReport, Span } from "../../src/types.ts";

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
  for (const g of report.grahas) {
    expect(g.longitude).toBeGreaterThanOrEqual(0);
    expect(g.longitude).toBeLessThan(360);
    expect(g.sign.index).toBe(Math.floor(g.longitude / 30) + 1);
    expect(g.nakshatra.index).toBe(Math.floor(g.longitude / (360 / 27)) + 1);
  }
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
}

export function expectDayInvariants(report: DayReport): void {
  const { sunrise, sunset, nextSunrise } = report.sun;
  if (!sunrise || !sunset || !nextSunrise) throw new Error("polar day not expected in fixtures");

  expect(report.horas).toHaveLength(24);
  expect(report.horas[0]?.start).toBe(sunrise);
  expect(report.horas[11]?.end).toBe(sunset);
  expect(report.horas[23]?.end).toBe(nextSunrise);
  for (let i = 1; i < 24; i++) expect(report.horas[i]?.start).toBe(report.horas[i - 1]?.end);

  const p = report.panchang;
  for (const spans of [p.tithi, p.nakshatra, p.yoga, p.karana, p.moonSign]) {
    expectContiguous(spans, sunrise, nextSunrise);
  }
  for (let i = 1; i < p.tithi.length; i++) {
    const prev = p.tithi[i - 1]?.value.index ?? 0;
    expect(p.tithi[i]?.value.index).toBe((prev % 30) + 1);
  }

  for (let i = 1; i < report.lagnaSpans.length; i++) {
    const prev = report.lagnaSpans[i - 1];
    const cur = report.lagnaSpans[i];
    if (!prev || !cur) throw new Error("gap");
    expect(cur.start).toBe(prev.end);
    expect(cur.sign.index).toBe((prev.sign.index % 12) + 1);
  }
}
