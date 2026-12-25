/**
 * R1.4: conformance against JPL Horizons, offline (fixture fetched once by
 * reference/fetch_horizons.py). The full distribution is in docs/accuracy/R1.4_jpl_horizons.md.
 */
import { beforeAll, describe, expect, it } from "vitest";
import type { SwissEph } from "../src/ephemeris/swe.ts";
import { type Difference, differences, linearFit, loadHorizons } from "./helpers/horizons.ts";
import { loadWithSe1 } from "./helpers/swe.ts";

const fixture = loadHorizons();
let diffs: Difference[] = [];
beforeAll(async () => {
  const swe: SwissEph = await loadWithSe1();
  diffs = differences(swe, fixture);
});

describe("JPL Horizons conformance (TT, geocentric, DE441)", () => {
  it("covers 7 bodies x 151 instants from the bundled .se1 files", () => {
    expect(diffs).toHaveLength(7 * 151);
    expect(diffs.every((d) => d.ephemerisUsed === "SWIEPH")).toBe(true);
    for (const body of Object.values(fixture.bodies))
      expect(body.header.some((h) => h.startsWith("Target body") && h.includes("{source: DE441}"))).toBe(
        true,
      );
  });

  it("frame-free: astrometric ICRF positions agree within 0.01″", () => {
    expect(Math.max(...diffs.map((d) => d.icrfArcsec))).toBeLessThan(0.01);
  });

  it("contract quantity (apparent ecliptic of date): within 1.5″ in longitude, 0.1″ in latitude", () => {
    expect(Math.max(...diffs.map((d) => Math.abs(d.lonArcsec)))).toBeLessThan(1.5);
    expect(Math.max(...diffs.map((d) => Math.abs(d.latArcsec)))).toBeLessThan(0.1);
  });

  it("the longitude difference is the IAU 1976 precession rate: linear in time, about -0.3″ per century", () => {
    const fit = linearFit(diffs);
    expect(fit.slopeArcsecPerCentury).toBeGreaterThan(-0.35);
    expect(fit.slopeArcsecPerCentury).toBeLessThan(-0.2);
    expect(Math.abs(fit.atJ2000Arcsec)).toBeLessThan(0.05);
    expect(fit.maxResidualArcsec).toBeLessThan(0.15);
  });

  it("the difference is common to all bodies at each instant (frame, not body)", () => {
    const byInstant = new Map<number, number[]>();
    for (const d of diffs) byInstant.set(d.jdTt, [...(byInstant.get(d.jdTt) ?? []), d.lonArcsec]);
    for (const values of byInstant.values())
      expect(Math.max(...values) - Math.min(...values)).toBeLessThan(0.02);
  });
});
