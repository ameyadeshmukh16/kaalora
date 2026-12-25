/**
 * R1.5: independent cross-check against Astronomy Engine (BUILD_HANDOFF R1.5): all bodies within
 * 1.5 arc-minutes over a 1900-2100 sample. Distribution: docs/accuracy/R1.5_astronomy_engine.md.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { PIPELINE_COUNT, type R15Result, RAW_COUNT, runR15 } from "./helpers/r15Sample.ts";

const LIMIT_ARCSEC = 90; // 1.5 arc-minutes
let r: R15Result;
beforeAll(async () => {
  r = await runR15();
}, 120_000);

const worst = (values: Array<{ arcsec: number }>): number =>
  Math.max(...values.map((v) => Math.abs(v.arcsec)));

describe("Astronomy Engine cross-check, 1900-2100", () => {
  it(`raw ephemeris: 7 bodies x ${RAW_COUNT} TT instants within 1.5′`, () => {
    expect(r.raw).toHaveLength(7 * RAW_COUNT);
    for (const graha of new Set(r.raw.map((d) => d.graha)))
      expect(worst(r.raw.filter((d) => d.graha === graha)), graha).toBeLessThan(LIMIT_ARCSEC);
  });

  it(`pipeline: engine.moment() grahas and lagna at ${PIPELINE_COUNT} wall times within 1.5′`, () => {
    expect(r.momentsChecked).toBeGreaterThan(PIPELINE_COUNT - 5);
    for (const point of new Set(r.pipeline.map((d) => d.point))) {
      const d = r.pipeline.filter((x) => x.point === point);
      expect(d.length, point).toBe(r.momentsChecked);
      expect(worst(d), point).toBeLessThan(LIMIT_ARCSEC);
    }
  });

  it("the pipeline Moon difference is the Delta T disagreement: within 20″ once it is removed", () => {
    const moon = r.pipeline.filter((d) => d.point === "MOON");
    expect(Math.max(...moon.map((d) => Math.abs(d.arcsecDeltaTRemoved)))).toBeLessThan(20);
  });
});
