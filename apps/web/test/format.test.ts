/** Formatting of engine output: next-day markers, degrees, active spans. */
import { describe, expect, it } from "vitest";
import {
  activeSpanIndex,
  angleDiffDeg,
  formatDegreeMinute,
  formatRecordTimestamp,
  formatSignedDegreeMinute,
  formatTimeWithDay,
  timeWithDayText,
} from "../src/utils/format";

describe("display formatting", () => {
  it("marks a time after midnight with (next day), also in copied text", () => {
    const f = formatTimeWithDay("2026-12-19T01:12:00+05:30", "2026-12-18", "Asia/Kolkata", "en");
    expect(f).toMatchObject({ time: "01:12", isNextDay: true, dayNote: "(next day)" });
    expect(timeWithDayText("2026-12-19T01:12:00+05:30", "2026-12-18", "Asia/Kolkata", "en")).toBe(
      "01:12 (next day)",
    );
    expect(timeWithDayText("2026-12-18T23:14:43+05:30", "2026-12-18", "Asia/Kolkata", "en")).toBe("23:14");
  });

  it("rounds degrees to the arc-minute with the carry", () => {
    expect(formatDegreeMinute(12.5)).toBe("12° 30'");
    expect(formatDegreeMinute(29.9999)).toBe("30° 00'");
    expect(formatSignedDegreeMinute(-0.25)).toBe("−0° 15'");
  });

  it("wraps longitude differences across 0°", () => {
    expect(angleDiffDeg(1, 359)).toBeCloseTo(2);
    expect(angleDiffDeg(359, 1)).toBeCloseTo(-2);
  });

  it("picks the half-open span containing the instant", () => {
    const spans = [
      { start: "2026-12-18T07:00:00+05:30", end: "2026-12-18T12:00:00+05:30" },
      { start: "2026-12-18T12:00:00+05:30", end: "2026-12-19T07:00:00+05:30" },
    ];
    expect(activeSpanIndex(spans, "2026-12-18T12:00:00+05:30")).toBe(1);
    expect(activeSpanIndex(spans, "2026-12-18T11:59:59+05:30")).toBe(0);
    expect(activeSpanIndex(spans, "2026-12-19T07:00:00+05:30")).toBe(-1);
  });

  it("keeps fractional seconds with the time in record timestamps", () => {
    expect(formatRecordTimestamp("2026-12-25T06:03:07.066Z")).toBe("2026-12-25 06:03:07.066 Z");
    expect(formatRecordTimestamp("2026-12-25T11:33:07+05:30")).toBe("2026-12-25 11:33:07 +05:30");
  });
});
