/**
 * R0.8: bundled IANA tzdb and local-time resolution.
 * - The version is readable at runtime and reaches CalculationRecord.tzdbVersion (BUILD_HANDOFF R0.8).
 * - DST gaps are rejected and overlaps need an explicit choice (brief section 9).
 * - Cross-check of every zone against Node's ICU data, an independent build of the same IANA source.
 *   Only the test uses Intl; the engine never does.
 */
import { describe, expect, it } from "vitest";
import { civilFromDays, daysFromCivil } from "../src/time/civil.ts";
import { BUNDLED_TZDB as tzdb } from "../src/time/bundledTzdb.ts";
import { jdUtFromInstant } from "../src/time/julian.ts";
import {
  jdUtFromLocal,
  localFromJdUt,
  LocalTimeError,
  recordTimeFields,
  resolveLocalDateTime,
} from "../src/time/local.ts";
import { parsePosixTz, posixTypeAt } from "../src/time/posixTz.ts";
import { UnknownZoneError } from "../src/time/tzdb.ts";
import type { CalculationRecord } from "../src/types.ts";
import { loadGolden } from "./helpers/fixtures.ts";

const H = 3600;
const utSecondsOf = (iso: string): number => Date.parse(iso) / 1000;

describe("tzdb version", () => {
  it("is the IANA release, readable at runtime, and fills CalculationRecord.tzdbVersion", () => {
    expect(tzdb.version).toBe("2026f");
    const r = jdUtFromLocal(tzdb, "Asia/Kolkata", "2026-12-18T14:30");
    const fields: Pick<CalculationRecord, "tzdbVersion" | "utcInstant"> = recordTimeFields(r);
    expect(fields).toEqual({ tzdbVersion: "2026f", utcInstant: "2026-12-18T09:00:00Z" });
  });
});

describe("civil calendar arithmetic", () => {
  it("round-trips days and matches Date.UTC from 1600 to 2600", () => {
    for (let days = daysFromCivil(1600, 1, 1); days < daysFromCivil(2600, 1, 1); days += 97) {
      const { year, month, day } = civilFromDays(days);
      expect(daysFromCivil(year, month, day)).toBe(days);
      expect(Date.UTC(year, month - 1, day) / 86_400_000).toBe(days);
    }
  });
});

describe("Asia/Kolkata", () => {
  it("golden moment: 2026-12-18 14:30 IST is 09:00 UTC", () => {
    const r = jdUtFromLocal(tzdb, "Asia/Kolkata", "2026-12-18T14:30");
    const golden = loadGolden("mumbai_2026-12-18").momentReport.record.utcInstant ?? "";
    expect(r.jdUt).toBeCloseTo(jdUtFromInstant(golden), 9);
    expect(r.instant).toBe("2026-12-18T14:30:00+05:30");
    expect(r.abbreviation).toBe("IST");
  });

  it("war time 1942-1945 was +06:30, a real case for birth charts of that period", () => {
    const r = jdUtFromLocal(tzdb, "Asia/Kolkata", "1943-06-01T12:00");
    expect(r.utoffSeconds).toBe(6.5 * H);
    expect(r.instant).toBe("1943-06-01T12:00:00+06:30");
  });

  it("before 1906 (Madras time +05:21:10) reports the instant in UTC, since ISO offsets have no seconds", () => {
    const r = jdUtFromLocal(tzdb, "Asia/Kolkata", "1900-01-01T12:00");
    expect(r.utoffSeconds).toBe(5 * H + 21 * 60 + 10);
    expect(r.instant).toBe("1900-01-01T06:38:50Z");
  });

  it("the old link Asia/Calcutta resolves to Asia/Kolkata", () => {
    expect(tzdb.zone("Asia/Calcutta").name).toBe("Asia/Kolkata");
  });
});

describe("DST gaps and overlaps", () => {
  it("rejects a nonexistent time in the spring-forward gap (New York, 2026-03-08 02:30)", () => {
    const r = resolveLocalDateTime(tzdb, "America/New_York", "2026-03-08T02:30");
    expect(r).toEqual({ kind: "NONEXISTENT", utoffBeforeSeconds: -5 * H, utoffAfterSeconds: -4 * H });
    expect(() => jdUtFromLocal(tzdb, "America/New_York", "2026-03-08T02:30")).toThrow(LocalTimeError);
    expect(() => jdUtFromLocal(tzdb, "America/New_York", "2026-03-08T02:30", "EARLIER")).toThrow(
      LocalTimeError,
    );
  });

  it("reports both instants of an ambiguous fall-back time and needs a choice (New York, 2026-11-01 01:30)", () => {
    const r = resolveLocalDateTime(tzdb, "America/New_York", "2026-11-01T01:30");
    if (r.kind !== "AMBIGUOUS") throw new Error(`expected AMBIGUOUS, got ${r.kind}`);
    expect(r.earlier.instant).toBe("2026-11-01T01:30:00-04:00");
    expect(r.later.instant).toBe("2026-11-01T01:30:00-05:00");
    expect(r.earlier.abbreviation).toBe("EDT");
    expect(r.later.abbreviation).toBe("EST");
    expect(() => jdUtFromLocal(tzdb, "America/New_York", "2026-11-01T01:30")).toThrow(LocalTimeError);
    expect(jdUtFromLocal(tzdb, "America/New_York", "2026-11-01T01:30", "LATER").utcInstant).toBe(
      "2026-11-01T06:30:00Z",
    );
  });

  it("times next to the gap are fine; the gap is exactly [02:00, 03:00)", () => {
    expect(jdUtFromLocal(tzdb, "America/New_York", "2026-03-08T01:59:59").utoffSeconds).toBe(-5 * H);
    expect(resolveLocalDateTime(tzdb, "America/New_York", "2026-03-08T02:00").kind).toBe("NONEXISTENT");
    expect(jdUtFromLocal(tzdb, "America/New_York", "2026-03-08T03:00").utoffSeconds).toBe(-4 * H);
  });

  it("southern hemisphere: Sydney's October gap, and Lord Howe's half-hour DST overlap", () => {
    expect(resolveLocalDateTime(tzdb, "Australia/Sydney", "2026-10-04T02:30").kind).toBe("NONEXISTENT");
    expect(jdUtFromLocal(tzdb, "Australia/Sydney", "2026-07-01T12:00").utoffSeconds).toBe(10 * H);
    expect(jdUtFromLocal(tzdb, "Australia/Sydney", "2026-12-25T12:00").utoffSeconds).toBe(11 * H);
    const lh = resolveLocalDateTime(tzdb, "Australia/Lord_Howe", "2026-04-05T01:45");
    if (lh.kind !== "AMBIGUOUS") throw new Error(`expected AMBIGUOUS, got ${lh.kind}`);
    expect(lh.earlier.utoffSeconds - lh.later.utoffSeconds).toBe(H / 2);
  });

  it("far future follows the zone's POSIX rule (New York 2100)", () => {
    expect(jdUtFromLocal(tzdb, "America/New_York", "2100-07-01T12:00").abbreviation).toBe("EDT");
    expect(jdUtFromLocal(tzdb, "America/New_York", "2100-01-01T12:00").abbreviation).toBe("EST");
    expect(resolveLocalDateTime(tzdb, "America/New_York", "2100-03-14T02:30").kind).toBe("NONEXISTENT");
  });
});

describe("input validation", () => {
  it("rejects malformed or impossible wall times and unknown zones", () => {
    for (const bad of [
      "2026-02-29T10:00",
      "2026-13-01T00:00",
      "2026-01-01T24:00",
      "2026-01-01 10:00",
      "2026-01-01T10:00Z",
    ]) {
      expect(() => jdUtFromLocal(tzdb, "Asia/Kolkata", bad), bad).toThrow();
    }
    expect(() => tzdb.zone("Mars/Olympus_Mons")).toThrow(UnknownZoneError);
  });
});

describe("POSIX TZ rules", () => {
  it("parses angle-bracket names and evaluates week-5 and Julian-day rules", () => {
    const lh = parsePosixTz("<+1030>-10:30<+11>-11,M10.1.0,M4.1.0");
    expect(lh.std).toEqual({ utoffSeconds: 10.5 * H, isDst: false, abbreviation: "+1030" });
    expect(lh.dst?.utoffSeconds).toBe(11 * H);
    const eu = parsePosixTz("CET-1CEST,M3.5.0,M10.5.0/3");
    expect(posixTypeAt(eu, utSecondsOf("2027-03-28T00:59:59Z")).isDst).toBe(false);
    expect(posixTypeAt(eu, utSecondsOf("2027-03-28T01:00:00Z")).isDst).toBe(true);
    expect(posixTypeAt(eu, utSecondsOf("2027-10-31T00:59:59Z")).isDst).toBe(true);
    expect(posixTypeAt(eu, utSecondsOf("2027-10-31T01:00:00Z")).isDst).toBe(false);
    const julian = parsePosixTz("XST3XDT,J60/0,J300/0");
    expect(posixTypeAt(julian, utSecondsOf("2028-03-01T03:00:00Z")).isDst).toBe(true); // J60 = 1 Mar even in leap years
    expect(posixTypeAt(julian, utSecondsOf("2028-02-29T12:00:00Z")).isDst).toBe(false);
  });
});

describe("round trip", () => {
  it("local -> UT -> local returns the same wall time for unique times in several zones", () => {
    const zones = [
      "Asia/Kolkata",
      "America/New_York",
      "Europe/London",
      "Australia/Lord_Howe",
      "America/Sao_Paulo",
      "Pacific/Chatham",
    ];
    for (const zone of zones) {
      for (let days = daysFromCivil(1950, 1, 1); days < daysFromCivil(2060, 1, 1); days += 113) {
        const { year, month, day } = civilFromDays(days);
        const wall = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T${String(((days % 24) + 24) % 24).padStart(2, "0")}:17:05`;
        const r = resolveLocalDateTime(tzdb, zone, wall);
        if (r.kind !== "UNIQUE") continue;
        expect(localFromJdUt(tzdb, zone, r.resolved.jdUt).localDateTime, `${zone} ${wall}`).toBe(wall);
      }
    }
  });
});

describe("cross-check against Node's ICU tz data (independent build of the IANA source)", () => {
  /** Offset in seconds that ICU gives for a zone at a UT instant. */
  function icuOffsetSeconds(fmt: Intl.DateTimeFormat, utSeconds: number): number {
    const name =
      fmt.formatToParts(new Date(utSeconds * 1000)).find((p) => p.type === "timeZoneName")?.value ?? "";
    const m = /^GMT(?:([+-])(\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(name);
    if (!m) throw new Error(`unparsed ICU offset "${name}"`);
    if (!m[1]) return 0;
    const v = Number(m[2]) * H + Number(m[3]) * 60 + Number(m[4] ?? 0);
    return m[1] === "-" ? -v : v;
  }

  it("every zone, every 20 days from 1970 to 2040: same UTC offset except changes after ICU's release", () => {
    const from = utSecondsOf("1970-01-01T00:00:00Z");
    const until = utSecondsOf("2040-01-01T00:00:00Z");
    const step = 20 * 86_400;
    const diffs = new Map<string, { n: number; first: string }>();
    let samples = 0;
    for (const name of tzdb.zoneNames()) {
      let fmt: Intl.DateTimeFormat;
      try {
        fmt = new Intl.DateTimeFormat("en-US", { timeZone: name, timeZoneName: "longOffset" });
      } catch {
        continue; // ICU without this zone; nothing to compare
      }
      const zone = tzdb.zone(name);
      for (let t = from; t < until; t += step) {
        samples++;
        if (zone.typeAt(t).utoffSeconds === icuOffsetSeconds(fmt, t)) continue;
        const d = diffs.get(name) ?? { n: 0, first: new Date(t * 1000).toISOString() };
        d.n++;
        diffs.set(name, d);
      }
    }
    const report = [...diffs].map(([z, d]) => `${z} (${d.n} samples from ${d.first})`);
    console.info(
      `[R0.8] ICU ${process.versions.tz ?? "?"} vs tzdb ${tzdb.version}: ${samples} samples, ` +
        `${diffs.size} zones differ${report.length ? `: ${report.join("; ")}` : ""}`,
    );
    // A zone may differ only if IANA changed it in a release newer than ICU's and not newer than
    // ours. IANA release names ("2026b" < "2026f") sort as strings.
    const icu = process.versions.tz;
    // Outside 2026b..ours the change list below does not cover the gap, so only log.
    if (!icu || icu < "2026b" || icu > tzdb.version) {
      console.info(
        `[R0.8] ICU tz ${icu ?? "unknown"} outside 2026b..${tzdb.version}; differences only logged`,
      );
      return;
    }
    const expected = Object.entries(CHANGED_SINCE_2026B)
      .filter(([, release]) => release > icu && release <= tzdb.version)
      .map(([zone]) => zone)
      .sort();
    expect([...diffs.keys()].sort()).toEqual(expected);
  });
});

/**
 * Zones whose UTC offsets changed in IANA releases after 2026b, with the release that changed them,
 * each checked against the 2026f NEWS file. Extend this when the bundled release is updated.
 */
const CHANGED_SINCE_2026B: Record<string, string> = {
  "Africa/Casablanca": "2026c", // Morocco permanent +00 from 2026-09-20
  "Africa/El_Aaiun": "2026c", // same change (Western Sahara follows Morocco)
  "America/Edmonton": "2026c", // Alberta permanent -06
  "America/Inuvik": "2026d", // Northwest Territories permanent -06
  "America/Winnipeg": "2026e", // Manitoba permanent -05
  "America/Havana": "2026f", // Cuba does not fall back on 2026-11-01; stays -04 to 2027-11-07
};

describe("instants exactly at a DST change", () => {
  // R2.3 found that a Julian day a few µs short of a transition took the old offset, though the
  // printed time had already rounded up to it.
  it("an instant at the transition, with float noise, gets the new offset", () => {
    for (const [zone, utc, expected] of [
      ["Europe/London", "2026-03-29T01:00:00Z", "2026-03-29T02:00:00+01:00"],
      ["Europe/London", "2026-10-25T01:00:00Z", "2026-10-25T01:00:00+00:00"],
      ["America/New_York", "2026-03-08T07:00:00Z", "2026-03-08T03:00:00-04:00"],
    ] as const) {
      const jd = jdUtFromInstant(utc);
      for (const noiseSeconds of [-4e-5, 0, 4e-5]) {
        expect(localFromJdUt(tzdb, zone, jd + noiseSeconds / 86400).instant, `${zone} ${noiseSeconds}`).toBe(
          expected,
        );
      }
    }
  });
});
