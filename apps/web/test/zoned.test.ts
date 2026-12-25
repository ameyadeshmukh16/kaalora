/** Display times come from the engine's tzdb in the place's zone, never from a fixed offset. */
import { describe, expect, it } from "vitest";
import { LocalTimeError } from "@kaalora/engine/time/local";
import { addMinutes, instantOfWall, wallDate, wallOf, wallTime } from "../src/time/zoned";

describe("zone-aware wall times", () => {
  it("reads an engine instant as the place's wall clock", () => {
    expect(wallTime("2026-12-18T14:30:00+05:30", "Asia/Kolkata")).toBe("14:30");
    expect(wallTime("2026-12-18T09:00:00Z", "Asia/Kolkata")).toBe("14:30");
    expect(wallDate("2026-12-18T20:00:00Z", "Asia/Kolkata")).toBe("2026-12-19");
  });

  it("handles a zone with DST (New York) by its own rules", () => {
    expect(wallTime("2026-07-01T16:00:00Z", "America/New_York")).toBe("12:00");
    expect(wallTime("2026-12-01T17:00:00Z", "America/New_York")).toBe("12:00");
  });

  it("handles instants the engine writes in UTC because the offset has seconds (Bombay before 1906)", () => {
    // Asia/Kolkata in 1900: +05:21:10 (tzdb). Slicing the ISO string would show the UTC time.
    const iso = instantOfWall("1900-06-01T12:00", "Asia/Kolkata");
    expect(iso.endsWith("Z")).toBe(true);
    expect(wallOf(iso, "Asia/Kolkata").slice(0, 16)).toBe("1900-06-01T12:00");
  });

  it("adds minutes across midnight and keeps the zone's offset", () => {
    expect(addMinutes("2026-12-18T23:50:00+05:30", 20, "Asia/Kolkata")).toBe("2026-12-19T00:10:00+05:30");
  });

  it("rejects a wall time in a DST gap instead of guessing", () => {
    expect(() => instantOfWall("2026-03-08T02:30", "America/New_York")).toThrow(LocalTimeError);
  });
});
