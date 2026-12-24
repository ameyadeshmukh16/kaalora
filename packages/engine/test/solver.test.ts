/**
 * R0.5: event solver.
 * - Pure solver behaviour on synthetic index functions (exact answers known).
 * - Golden fixtures: every tithi and lagna-sign boundary within 1 s (BUILD_HANDOFF R0.5).
 *   Fixture instants are the reference bisection's upper bound (< 1 s late) truncated to the second,
 *   so a fixture time lies within 1 s of the true change either way; ours is < 0.1 s late.
 * - Dense sampling: the solver finds exactly the changes a fine grid sees, each inside its grid cell.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { CYCLE_STEP_MINUTES, lagnaSignIndexFn, tithiIndexFn } from "../src/events/cycles.ts";
import {
  bisectChange,
  changesBetween,
  DEFAULT_PRECISION_SECONDS,
  type IndexChange,
  type IndexFn,
  nextChange,
  SolverError,
} from "../src/events/solver.ts";
import type { SwissEph } from "../src/ephemeris/swe.ts";
import { jdUtFromInstant } from "../src/time/julian.ts";
import type { Place } from "../src/types.ts";
import { goldenNames, loadGolden } from "./helpers/fixtures.ts";
import { loadWithSe1 } from "./helpers/swe.ts";

const SECONDS_PER_DAY = 86400;
/** Ours is < 0.1 s late; the fixture is within 1 s of the true change; allow for both. */
const GOLDEN_TOLERANCE_SECONDS = 1 + DEFAULT_PRECISION_SECONDS;

describe("solver on synthetic index functions", () => {
  const hourIndex: IndexFn = (jd) => Math.floor(jd * 24);

  it("bisects to the requested precision, never before the true change", () => {
    const trueJd = 101 / 24;
    const found = bisectChange(hourIndex, trueJd - 0.01, trueJd + 0.01, 0.1);
    const lateSeconds = (found - trueJd) * SECONDS_PER_DAY;
    expect(lateSeconds).toBeGreaterThanOrEqual(0);
    expect(lateSeconds).toBeLessThanOrEqual(0.1);
  });

  it("finds every change in a window, with before/after values", () => {
    const changes = changesBetween(hourIndex, 0.001, 0.25, { stepMinutes: 7 });
    expect(changes.map((c) => c.after)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const c of changes) {
      expect(c.before).toBe(c.after - 1);
      expect((c.jdUt - c.after / 24) * SECONDS_PER_DAY).toBeLessThanOrEqual(DEFAULT_PRECISION_SECONDS);
    }
  });

  it("returns null when nothing changes before the limit", () => {
    expect(nextChange(hourIndex, 0.001, 0.04, { stepMinutes: 10 })).toBeNull();
  });

  it("throws instead of reporting a change that does not hold for 1 s", () => {
    const spikeJd = 0.5;
    const spike: IndexFn = (jd) => (jd >= spikeJd && jd < spikeJd + 0.4 / SECONDS_PER_DAY ? 1 : 0);
    // The grid point must land inside the 0.4 s spike for the search to see it.
    expect(() => nextChange(spike, spikeJd - 1 / 1440, spikeJd + 1, { stepMinutes: 1 })).toThrow(SolverError);
  });
});

let swe: SwissEph;
beforeAll(async () => {
  swe = await loadWithSe1();
});

interface Boundary {
  label: string;
  iso: string;
  before: number;
  after: number;
}

/** Boundaries between consecutive spans, as the fixture states them. */
function boundariesOf(
  label: string,
  spans: Array<{ index: number; start: string; end: string }>,
): Boundary[] {
  const out: Boundary[] = [];
  for (let i = 1; i < spans.length; i++) {
    const prev = spans[i - 1];
    const next = spans[i];
    if (!prev || !next) continue;
    expect(prev.end, `${label}: spans are contiguous`).toBe(next.start);
    out.push({
      label: `${label} ${prev.index}->${next.index}`,
      iso: next.start,
      before: prev.index,
      after: next.index,
    });
  }
  return out;
}

function compareToGolden(f: IndexFn, stepMinutes: number, boundaries: Boundary[]): number {
  const times = boundaries.map((b) => jdUtFromInstant(b.iso));
  const ours = changesBetween(f, Math.min(...times) - 1 / 24, Math.max(...times) + 1 / 24, { stepMinutes });
  expect(ours.length, "same number of changes as the fixture").toBe(boundaries.length);
  let maxAbsSeconds = 0;
  boundaries.forEach((b, i) => {
    const c = ours[i] as IndexChange;
    expect([c.before, c.after], b.label).toEqual([b.before, b.after]);
    const diffSeconds = (c.jdUt - jdUtFromInstant(b.iso)) * SECONDS_PER_DAY;
    expect(Math.abs(diffSeconds), `${b.label} at ${b.iso}`).toBeLessThan(GOLDEN_TOLERANCE_SECONDS);
    maxAbsSeconds = Math.max(maxAbsSeconds, Math.abs(diffSeconds));
  });
  return maxAbsSeconds;
}

describe.each(goldenNames)("golden fixture %s: event times", (name) => {
  const day = loadGolden(name).dayReport;
  const conv = day.record.conventions;

  // The contract's indices are 1-based (types.ts); solver indices are 0-based.
  it("tithi boundaries within 1 s, including the start of the first and the end of the last span", () => {
    const spans = day.panchang.tithi.map((s) => ({ index: s.value.index - 1, start: s.start, end: s.end }));
    const first = spans[0];
    const last = spans.at(-1);
    if (!first || !last) throw new Error("fixture has no tithi spans");
    const maxS = compareToGolden(tithiIndexFn(swe, conv.ayanamsha), CYCLE_STEP_MINUTES.tithi, [
      { label: "tithi start", iso: first.start, before: (first.index + 29) % 30, after: first.index },
      ...boundariesOf("tithi", spans),
      { label: "tithi end", iso: last.end, before: last.index, after: (last.index + 1) % 30 },
    ]);
    console.info(`[R0.5] ${name}: tithi max |Δ| vs golden ${maxS.toFixed(2)} s`);
  });

  it("lagna sign boundaries within 1 s", () => {
    const spans = day.lagnaSpans.map((s) => ({ index: s.sign.index - 1, start: s.start, end: s.end }));
    const maxS = compareToGolden(
      lagnaSignIndexFn(swe, day.query.place, conv.ayanamsha),
      CYCLE_STEP_MINUTES.lagnaSign,
      boundariesOf("lagna", spans),
    );
    console.info(
      `[R0.5] ${name}: lagna max |Δ| vs golden ${maxS.toFixed(2)} s (${spans.length - 1} boundaries)`,
    );
  });
});

it("Mumbai 2026-12-18: Shukla Navami ends at 23:14:43 IST (golden)", () => {
  const mumbai = loadGolden("mumbai_2026-12-18").dayReport;
  const f = tithiIndexFn(swe, "LAHIRI");
  const change = nextChange(
    f,
    jdUtFromInstant("2026-12-18T12:00:00+05:30"),
    jdUtFromInstant("2026-12-19T12:00:00+05:30"),
    {
      stepMinutes: CYCLE_STEP_MINUTES.tithi,
    },
  );
  expect(change?.before).toBe(8); // 0-based: Navami is the 9th tithi
  expect(change?.after).toBe(9);
  expect(mumbai.panchang.tithi[0]?.end).toBe("2026-12-18T23:14:43+05:30");
  const diffSeconds =
    ((change?.jdUt ?? Number.NaN) - jdUtFromInstant("2026-12-18T23:14:43+05:30")) * SECONDS_PER_DAY;
  expect(Math.abs(diffSeconds)).toBeLessThan(GOLDEN_TOLERANCE_SECONDS);
});

describe("solver vs dense sampling", () => {
  /** Changes seen by sampling every `sampleSeconds`: each as the grid cell (lo, hi] it falls in. */
  function sampledChanges(f: IndexFn, fromJd: number, untilJd: number, sampleSeconds: number) {
    const dt = sampleSeconds / SECONDS_PER_DAY;
    const cells: Array<{ lo: number; hi: number; after: number }> = [];
    let prevJd = fromJd;
    let prev = f(fromJd);
    for (let jd = fromJd + dt; jd <= untilJd; jd += dt) {
      const v = f(jd);
      if (v !== prev) cells.push({ lo: prevJd, hi: jd, after: v });
      prev = v;
      prevJd = jd;
    }
    return { cells, lastJd: prevJd };
  }

  function check(f: IndexFn, fromJd: number, untilJd: number, stepMinutes: number, sampleSeconds: number) {
    const { cells, lastJd } = sampledChanges(f, fromJd, untilJd, sampleSeconds);
    const found = changesBetween(f, fromJd, lastJd, { stepMinutes });
    expect(found.map((c) => c.after)).toEqual(cells.map((c) => c.after));
    found.forEach((c, i) => {
      const cell = cells[i];
      if (!cell) throw new Error("missing cell");
      expect(c.jdUt).toBeGreaterThan(cell.lo);
      expect(c.jdUt).toBeLessThanOrEqual(cell.hi + DEFAULT_PRECISION_SECONDS / SECONDS_PER_DAY);
    });
    return found.length;
  }

  const MUMBAI: Place = {
    name: "Mumbai",
    latitude: 18.975,
    longitude: 72.826,
    timeZone: "Asia/Kolkata",
    source: "gazetteer",
  };

  it("tithi over 30 days (2-minute samples)", () => {
    const from = jdUtFromInstant("2026-12-01T00:00:00Z");
    const n = check(tithiIndexFn(swe, "LAHIRI"), from, from + 30, CYCLE_STEP_MINUTES.tithi, 120);
    expect(n).toBeGreaterThanOrEqual(29);
  });

  it("lagna sign over 2 days at Mumbai (30-second samples)", () => {
    const from = jdUtFromInstant("2026-12-18T00:00:00+05:30");
    const n = check(
      lagnaSignIndexFn(swe, MUMBAI, "LAHIRI"),
      from,
      from + 2,
      CYCLE_STEP_MINUTES.lagnaSign,
      30,
    );
    expect(n).toBe(24);
  });
});
