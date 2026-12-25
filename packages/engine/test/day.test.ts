/**
 * R1.2: engine.day() and Panchang spans (BUILD_HANDOFF R1.2).
 * - Golden fixtures: every span, hora, kalam and lagna span, names exact, times within 1.1 s
 *   (fixture times are the reference's bisection upper bound truncated to the second; ours are < 0.1 s late).
 * - Kalnirnay January and April 2026: every printed tithi, nakshatra and yoga end within 2.5 minutes.
 *   The steady offset found in the pilot (~1.2 min) is measured and logged, never tuned away.
 */
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { Engine } from "../src/engine.ts";
import { CYCLE_STEP_MINUTES, elementIndexFn, type PanchangElement } from "../src/events/cycles.ts";
import { changesBetween } from "../src/events/solver.ts";
import { BUNDLED_TZDB } from "../src/time/bundledTzdb.ts";
import { jdUtFromInstant } from "../src/time/julian.ts";
import { jdUtFromLocal } from "../src/time/local.ts";
import type { DayReport, Hora, Kalam, Span } from "../src/types.ts";
import { goldenNames, loadGolden, repoRoot } from "./helpers/fixtures.ts";
import type { SwissEph } from "../src/ephemeris/swe.ts";
import { loadWithSe1, se1Bytes, wasmBytes } from "./helpers/swe.ts";

const SECONDS_PER_DAY = 86400;
const TIME_TOLERANCE_SECONDS = 1.1;

let engine: Engine;
let swe: SwissEph;
beforeAll(async () => {
  swe = await loadWithSe1();
  engine = new Engine({ wasmBinary: wasmBytes(), ephemerisFiles: se1Bytes() });
  await engine.init();
});

const diffSeconds = (ours: string, ref: string): number =>
  (jdUtFromInstant(ours) - jdUtFromInstant(ref)) * SECONDS_PER_DAY;

function expectSpansMatch<T>(ours: Span<T>[], ref: Span<T>[], label: string): number {
  expect(
    ours.map((s) => s.value),
    `${label} values`,
  ).toEqual(ref.map((s) => s.value));
  let max = 0;
  ours.forEach((s, i) => {
    const r = ref[i];
    if (!r) throw new Error(`${label}: missing span ${i}`);
    expect(s.classification).toBe(r.classification);
    for (const [k, a, b] of [
      ["start", s.start, r.start],
      ["end", s.end, r.end],
    ] as const) {
      const d = Math.abs(diffSeconds(a, b));
      expect(d, `${label}[${i}].${k} ${a} vs ${b}`).toBeLessThan(TIME_TOLERANCE_SECONDS);
      max = Math.max(max, d);
    }
  });
  return max;
}

describe.each(goldenNames)("golden fixture %s: day report", (name) => {
  const golden = loadGolden(name).dayReport;
  let ours: DayReport;
  beforeAll(() => {
    ours = engine.day(golden.query);
  });

  it("query, vara and sun sign exact; sun times within the fixture's truncation", () => {
    expect(ours.query).toEqual(golden.query);
    expect(ours.panchang.vara).toEqual(golden.panchang.vara);
    expect(ours.panchang.sunSign).toEqual(golden.panchang.sunSign);
    expect(ours.sun.model).toBe(golden.sun.model);
    for (const k of ["sunrise", "sunset", "nextSunrise"] as const) {
      expect(Math.abs(diffSeconds(ours.sun[k] ?? "", golden.sun[k] ?? "")), k).toBeLessThan(
        TIME_TOLERANCE_SECONDS,
      );
    }
  });

  it("tithi, nakshatra, yoga, karana and Moon sign spans: same spans, names exact, times within 1.1 s", () => {
    const p = ours.panchang;
    const g = golden.panchang;
    const max = Math.max(
      expectSpansMatch(p.tithi, g.tithi, "tithi"),
      expectSpansMatch(p.nakshatra, g.nakshatra, "nakshatra"),
      expectSpansMatch(p.yoga, g.yoga, "yoga"),
      expectSpansMatch(p.karana, g.karana, "karana"),
      expectSpansMatch(p.moonSign, g.moonSign, "moonSign"),
    );
    console.info(`[R1.2] ${name}: Panchang span times max |Δ| vs golden ${max.toFixed(2)} s`);
  });

  it("24 horas, 3 kalams and the lagna spans match", () => {
    const horaKey = (h: Hora) => ({ number: h.number, lord: h.lord, period: h.period, c: h.classification });
    expect(ours.horas.map(horaKey)).toEqual(golden.horas.map(horaKey));
    ours.horas.forEach((h, i) => {
      const r = golden.horas[i];
      expect(Math.abs(diffSeconds(h.start, r?.start ?? ""))).toBeLessThan(TIME_TOLERANCE_SECONDS);
      expect(Math.abs(diffSeconds(h.end, r?.end ?? ""))).toBeLessThan(TIME_TOLERANCE_SECONDS);
    });
    const kalamKey = (k: Kalam) => ({ kind: k.kind, segment: k.segment, c: k.classification });
    expect(ours.kalams.map(kalamKey)).toEqual(golden.kalams.map(kalamKey));
    ours.kalams.forEach((k, i) => {
      const r = golden.kalams[i];
      expect(Math.abs(diffSeconds(k.start, r?.start ?? ""))).toBeLessThan(TIME_TOLERANCE_SECONDS);
      expect(Math.abs(diffSeconds(k.end, r?.end ?? ""))).toBeLessThan(TIME_TOLERANCE_SECONDS);
    });
    const lagna = (r: DayReport) =>
      r.lagnaSpans.map((s) => ({
        value: { sign: s.sign, lord: s.lord },
        start: s.start,
        end: s.end,
        classification: s.classification,
      }));
    expectSpansMatch(lagna(ours), lagna(golden), "lagna");
  });

  it("record: conventions, place and versions; no instant for a day report", () => {
    const r = ours.record;
    expect({ conv: r.conventions, place: r.place, eph: r.ephemeris, sw: r.swissEphVersion }).toEqual({
      conv: golden.record.conventions,
      place: golden.record.place,
      eph: golden.record.ephemeris,
      sw: golden.record.swissEphVersion,
    });
    expect(r.tzdbVersion).toBe("2026f");
    expect(r.ephemerisFiles.map((f) => f.name)).toEqual(["semo_18.se1", "sepl_18.se1"]);
    expect(r.utcInstant).toBeUndefined();
  });
});

describe("span structure", () => {
  it("spans are contiguous, half-open and cover sunrise to next sunrise (Mumbai, 30 days)", () => {
    const place = loadGolden("mumbai_2026-12-18").dayReport.query.place;
    for (let d = 1; d <= 30; d++) {
      const localDate = `2027-01-${String(d).padStart(2, "0")}`;
      const r = engine.day({ localDate, place });
      const rise = jdUtFromInstant(r.sun.sunrise ?? "");
      const next = jdUtFromInstant(r.sun.nextSunrise ?? "");
      for (const [kind, spans] of Object.entries(r.panchang).filter(([, v]) => Array.isArray(v)) as Array<
        [string, Span<unknown>[]]
      >) {
        const first = spans[0];
        const last = spans.at(-1);
        if (!first || !last) throw new Error(`${localDate} ${kind}: no spans`);
        expect(
          jdUtFromInstant(first.start),
          `${localDate} ${kind} first starts by sunrise`,
        ).toBeLessThanOrEqual(rise);
        expect(jdUtFromInstant(first.end), `${localDate} ${kind} first ends after sunrise`).toBeGreaterThan(
          rise,
        );
        expect(
          jdUtFromInstant(last.end),
          `${localDate} ${kind} last ends after next sunrise`,
        ).toBeGreaterThan(next);
        expect(
          jdUtFromInstant(last.start),
          `${localDate} ${kind} last starts before next sunrise`,
        ).toBeLessThan(next);
        spans.forEach((s, i) => {
          if (i > 0) expect(s.start, `${localDate} ${kind} contiguous`).toBe(spans[i - 1]?.end);
          expect(jdUtFromInstant(s.end)).toBeGreaterThan(jdUtFromInstant(s.start));
        });
      }
    }
  });

  it("karana mapping: fixed karanas at the month's edges, Vishti among the movable ones", () => {
    const place = loadGolden("mumbai_2026-12-18").dayReport.query.place;
    const ids = new Set<string>();
    for (let d = 1; d <= 31; d++) {
      const r = engine.day({ localDate: `2027-01-${String(d).padStart(2, "0")}`, place });
      for (const s of r.panchang.karana) ids.add(`${s.value.index}:${s.value.id}`);
    }
    // Half-tithi 0 (index 1) is Kimstughna; 57-59 (index 58-60) Shakuni, Chatushpada, Naga.
    for (const k of ["1:KIMSTUGHNA", "58:SHAKUNI", "59:CHATUSHPADA", "60:NAGA", "2:BAVA", "8:VISHTI"])
      expect(ids).toContain(k);
  });
});

describe("Kalnirnay end times (January and April 2026, Mumbai edition)", () => {
  interface Row {
    kind: PanchangElement;
    date: string;
    label: string;
    index: number;
    endIst: string;
  }
  const readRows = (file: string): Row[] =>
    readFileSync(`${repoRoot}fixtures/kalnirnay/${file}`, "utf-8")
      .trim()
      .split(/\r?\n/)
      .slice(1)
      .map((line) => {
        const [kind, date, label, index, endIst] = line.split(",");
        if (!kind || !date || !label || !index || !endIst) throw new Error(`bad row ${line}`);
        return { kind: kind as PanchangElement, date, label, index: Number(index), endIst };
      });

  const rows = [...readRows("jan2026_kalnirnay.csv"), ...readRows("apr2026_kalnirnay.csv")];

  it("every printed end within 2.5 minutes; the offset is reported, not corrected", () => {
    const byKind = new Map<string, number[]>();
    const failures: string[] = [];
    for (const row of rows) {
      const [h = 0, m = 0] = row.endIst.split(".").map(Number);
      const midnight = jdUtFromLocal(BUNDLED_TZDB, "Asia/Kolkata", `${row.date}T00:00`).jdUt;
      const printedJd = midnight + (h * 60 + m) / 1440;
      const f = elementIndexFn(swe, row.kind, "LAHIRI");
      // The row's index is 1-based and names the element that ends at the printed time.
      const end = changesBetween(f, printedJd - 0.5, printedJd + 0.5, {
        stepMinutes: CYCLE_STEP_MINUTES.element,
      }).find((c) => c.before === row.index - 1);
      if (!end) {
        failures.push(`${row.kind} ${row.date} ${row.label}: no end found near ${row.endIst}`);
        continue;
      }
      const diffMin = (end.jdUt - printedJd) * 1440;
      (byKind.get(row.kind) ?? byKind.set(row.kind, []).get(row.kind) ?? []).push(diffMin);
      if (Math.abs(diffMin) > 2.5)
        failures.push(
          `${row.kind} ${row.date} ${row.label}: ours ${diffMin.toFixed(2)} min from ${row.endIst}`,
        );
    }
    for (const [kind, d] of byKind) {
      const mean = d.reduce((a, b) => a + b, 0) / d.length;
      console.info(
        `[R1.2] Kalnirnay ${kind}: n=${d.length} mean ${mean >= 0 ? "+" : ""}${mean.toFixed(2)} min, ` +
          `min ${Math.min(...d).toFixed(2)}, max ${Math.max(...d).toFixed(2)} (ours minus printed)`,
      );
    }
    expect(failures).toEqual([]);
    expect([...byKind.values()].reduce((n, d) => n + d.length, 0)).toBe(rows.length);
  });
});

describe("clean windows (contract v0.3)", () => {
  // Daytime eighths left free by Rahu Kalam, Yamaganda and Gulika, written out by hand from the
  // traditional weekday table (Sunday first), so the rule table is checked, not only reused.
  const EXPECTED_SEGMENTS: number[][][] = [
    [[1, 2, 3, 4], [6]],
    [[1], [3], [5], [7, 8]],
    [[1, 2], [4], [6], [8]],
    [[1], [3], [6, 7, 8]],
    [[2], [4, 5], [7, 8]],
    [[1], [3], [5, 6], [8]],
    [[2], [4, 5], [7, 8]],
  ];
  const MUMBAI = loadGolden("mumbai_2026-12-18").dayReport.query.place;

  it.each(EXPECTED_SEGMENTS.map((segs, i) => [i, segs] as const))(
    "weekday %i: free segments and exact kalam boundaries",
    (weekday, segs) => {
      const localDate = `2026-12-${String(20 + weekday)}`; // 2026-12-20 is a Sunday
      const report = engine.day({ localDate, place: MUMBAI });
      expect(report.panchang.vara.index - 1).toBe(weekday);
      expect(report.cleanWindows.map((w) => w.segments)).toEqual(segs);
      const sunrise = report.sun.sunrise ?? "";
      const sunset = report.sun.sunset ?? "";
      const edges = new Set([sunrise, sunset, ...report.kalams.flatMap((k) => [k.start, k.end])]);
      for (const w of report.cleanWindows) {
        expect(edges.has(w.start), `${localDate} ${w.start}`).toBe(true);
        expect(edges.has(w.end), `${localDate} ${w.end}`).toBe(true);
      }
    },
  );
});
