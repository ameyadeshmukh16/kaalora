/**
 * R1.1: engine.moment() produces the full MomentReport (BUILD_HANDOFF R1.1).
 * - Golden fixtures (Mumbai, Sangamner, 2026-12-18 14:30): every field. Numbers within the fixture's
 *   6-decimal rounding plus the measured 0.0015″ library difference; hora times within its truncation.
 * - The record names the ephemeris files actually used, by SHA-256 of the loaded bytes (OD-1).
 */
import { createHash } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { Engine, ENGINE_VERSION } from "../src/engine.ts";
import { sha256Hex } from "../src/ephemeris/sha256.ts";
import { jdUtFromInstant } from "../src/time/julian.ts";
import { LocalTimeError } from "../src/time/local.ts";
import type { MomentReport } from "../src/types.ts";
import { goldenNames, loadGolden } from "./helpers/fixtures.ts";
import { se1Bytes, wasmBytes } from "./helpers/swe.ts";

/** Fixture rounding (5e-7°) plus the 0.0015″ (4e-7°) library difference measured in R0.2. */
const DEG_TOLERANCE = 1e-6;
const SECONDS_PER_DAY = 86400;
const FIXED_NOW = new Date("2026-12-25T00:00:00Z");

let engine: Engine;
beforeAll(async () => {
  engine = new Engine({ wasmBinary: wasmBytes(), ephemerisFiles: se1Bytes(), now: () => FIXED_NOW });
  await engine.init();
});

function expectInstantClose(ours: string, fixture: string, label: string): void {
  // Fixture instants are truncated to the second, so ours - fixture lies in [0, 1) s.
  const diffSeconds = (jdUtFromInstant(ours) - jdUtFromInstant(fixture)) * SECONDS_PER_DAY;
  expect(diffSeconds, label).toBeGreaterThan(-0.5);
  expect(diffSeconds, label).toBeLessThan(1.5);
}

describe.each(goldenNames)("golden fixture %s: moment report", (name) => {
  const golden = loadGolden(name).momentReport;
  let ours: MomentReport;
  beforeAll(() => {
    ours = engine.moment(golden.query);
  });

  it("query is echoed", () => {
    expect(ours.query).toEqual(golden.query);
  });

  it("9 grahas: names, signs, nakshatras, padas and motion exact; longitudes and speeds within 1e-6°", () => {
    expect(ours.grahas.map((g) => g.graha)).toEqual(golden.grahas.map((g) => g.graha));
    ours.grahas.forEach((g, i) => {
      const ref = golden.grahas[i];
      if (!ref) throw new Error("missing graha");
      expect(
        { sign: g.sign, nakshatra: g.nakshatra, pada: g.pada, motion: g.motion, c: g.classification },
        g.graha,
      ).toEqual({
        sign: ref.sign,
        nakshatra: ref.nakshatra,
        pada: ref.pada,
        motion: ref.motion,
        c: ref.classification,
      });
      expect(Math.abs(g.longitude - ref.longitude), `${g.graha} longitude`).toBeLessThan(DEG_TOLERANCE);
      expect(Math.abs(g.degreeInSign - ref.degreeInSign), `${g.graha} degreeInSign`).toBeLessThan(
        DEG_TOLERANCE,
      );
      expect(Math.abs(g.speedDegPerDay - ref.speedDegPerDay), `${g.graha} speed`).toBeLessThan(DEG_TOLERANCE);
    });
  });

  it("lagna: sign and lord exact, longitude within 1e-6°", () => {
    expect({ sign: ours.lagna.sign, lord: ours.lagna.lord }).toEqual({
      sign: golden.lagna.sign,
      lord: golden.lagna.lord,
    });
    expect(Math.abs(ours.lagna.longitude - golden.lagna.longitude)).toBeLessThan(DEG_TOLERANCE);
    expect(Math.abs(ours.lagna.degreeInSign - golden.lagna.degreeInSign)).toBeLessThan(DEG_TOLERANCE);
  });

  it("tithi, nakshatra, yoga, karana and Moon sign exact (labels from the rule tables)", () => {
    const pick = (r: MomentReport) => ({
      tithi: r.tithi,
      nakshatra: r.nakshatra,
      yoga: r.yoga,
      karana: r.karana,
      moonSign: r.moonSign,
    });
    expect(pick(ours)).toEqual(pick(golden));
  });

  it("hora: number, lord and period exact; start and end within the fixture's truncation", () => {
    const { start, end, ...rest } = ours.hora;
    const { start: refStart, end: refEnd, ...refRest } = golden.hora;
    expect(rest).toEqual(refRest);
    expectInstantClose(start, refStart, "hora start");
    expectInstantClose(end, refEnd, "hora end");
    expect(start.endsWith("+05:30")).toBe(true);
  });

  it("record: versions, conventions, place and instant; tzdb and ephemeris files are new in the engine", () => {
    const r = ours.record;
    const ref = golden.record;
    expect({ sw: r.swissEphVersion, eph: r.ephemeris, conv: r.conventions, place: r.place }).toEqual({
      sw: ref.swissEphVersion,
      eph: ref.ephemeris,
      conv: ref.conventions,
      place: ref.place,
    });
    expect(jdUtFromInstant(r.utcInstant ?? "")).toBeCloseTo(jdUtFromInstant(ref.utcInstant ?? ""), 9);
    expect(Math.abs((r.deltaTSeconds ?? NaN) - (ref.deltaTSeconds ?? NaN))).toBeLessThan(0.01);
    expect(r.engineVersion).toBe(ENGINE_VERSION);
    expect(r.computedAt).toBe("2026-12-25T00:00:00.000Z");
    // The reference script used a fixed IST offset and has no tzdb ("n/a"); ours names the release.
    expect(r.tzdbVersion).toBe("2026f");
    expect(r.ephemerisFiles).toEqual([
      {
        name: "semo_18.se1",
        sha256: "1ca07bd67c24374d77226180c20a4f9996cba013697894810518e7eb582ca4f7",
        source: "Swiss Ephemeris se1 Moon 1800-2400 from JPL DE441 (aloistr/swisseph cae9ecd)",
      },
      {
        name: "sepl_18.se1",
        sha256: "9f057b316b1890a7f9340d0bf92db96edbab4939dbcc54762b62f6a70a059eb0",
        source: "Swiss Ephemeris se1 planets 1800-2400 from JPL DE441 (aloistr/swisseph bab4682)",
      },
    ]);
  });
});

describe("ephemeris file identity (OD-1)", () => {
  it("SHA-256 matches node:crypto across block-boundary lengths and on a real ephemeris file", () => {
    const lengths = [0, 1, 55, 56, 57, 63, 64, 65, 119, 120, 1000, 65_537];
    for (const n of lengths) {
      const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 131 + 7) & 0xff);
      expect(sha256Hex(bytes), `length ${n}`).toBe(createHash("sha256").update(bytes).digest("hex"));
    }
    const moon = se1Bytes()["semo_18.se1"] ?? new Uint8Array();
    expect(sha256Hex(moon)).toBe(createHash("sha256").update(moon).digest("hex"));
  });

  it("Moshier (no files loaded): record says MOSHIER with no files", async () => {
    const moshier = new Engine({ wasmBinary: wasmBytes() });
    await moshier.init();
    const r = moshier.moment(loadGolden("mumbai_2026-12-18").momentReport.query).record;
    expect(r.ephemeris).toBe("MOSHIER");
    expect(r.ephemerisFiles).toEqual([]);
  });

  it("a date outside the files' 1800-2400 range falls back to Moshier and lists no files", () => {
    const place = loadGolden("mumbai_2026-12-18").momentReport.query.place;
    const r = engine.moment({ localDateTime: "2450-06-01T12:00", place }).record;
    expect(r.ephemeris).toBe("MOSHIER");
    expect(r.ephemerisFiles).toEqual([]);
  });

  it("an unrecognised file is listed as unknown, not guessed", async () => {
    const extra = new Engine({
      wasmBinary: wasmBytes(),
      ephemerisFiles: { ...se1Bytes(), "seas_18.se1": new Uint8Array([1, 2, 3]) },
    });
    await extra.init();
    const files = extra.moment(loadGolden("mumbai_2026-12-18").momentReport.query).record.ephemerisFiles;
    expect(files.find((f) => f.name === "seas_18.se1")?.source).toBe("unknown");
  });
});

describe("moment queries", () => {
  const place = loadGolden("mumbai_2026-12-18").momentReport.query.place;

  it("a moment before sunrise belongs to the previous Hindu day (a night hora)", () => {
    const r = engine.moment({ localDateTime: "2026-12-18T05:00", place });
    expect(r.hora.period).toBe("NIGHT");
    expect(r.hora.start < "2026-12-18T05:00").toBe(true);
    expect(r.hora.end > "2026-12-18T05:00").toBe(true);
  });

  it("a local time in a DST gap is rejected, not shifted", () => {
    const ny = {
      ...place,
      name: "New York",
      latitude: 40.7128,
      longitude: -74.006,
      timeZone: "America/New_York",
    };
    expect(() => engine.moment({ localDateTime: "2026-03-08T02:30", place: ny })).toThrow(LocalTimeError);
  });

  it("a rule set other than the bundled one is refused", () => {
    expect(() =>
      engine.moment({
        localDateTime: "2026-12-18T14:30",
        place,
        conventions: { ruleSetVersion: "rules-1999.1.0" },
      }),
    ).toThrow(/not bundled/);
  });

  it("init() is required", () => {
    expect(() => new Engine().moment({ localDateTime: "2026-12-18T14:30", place })).toThrow(/init/);
  });
});
