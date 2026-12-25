/** Typed time input and the after-midnight rule of the Hindu day; kalam ordering. */
import { describe, expect, it } from "vitest";
import { isAfterMidnight, parseClock } from "../src/utils/clockInput";
import { kalamsByTime } from "../src/utils/format";

describe("parseClock", () => {
  it.each([
    ["16:30", "16:30"],
    ["4:30 pm", "16:30"],
    ["4.30PM", "16:30"],
    ["12:05 am", "00:05"],
    ["12 pm", "12:00"],
    ["1630", "16:30"],
    ["930", "09:30"],
    ["9", "09:00"],
    [" 07:11 ", "07:11"],
    ["४:३०", "04:30"],
    ["१६३०", "16:30"],
  ])("%s → %s", (text, clock) => {
    expect(parseClock(text)).toBe(clock);
  });

  it.each(["", "24:00", "7:60", "13 pm", "0 am", "abc", "12345", "123:45"])("rejects %s", (text) => {
    expect(parseClock(text)).toBeNull();
  });
});

describe("isAfterMidnight", () => {
  it("puts clocks before sunrise on the next date of the Hindu day", () => {
    expect(isAfterMidnight("05:30", "07:11")).toBe(true);
    expect(isAfterMidnight("07:11", "07:11")).toBe(false);
    expect(isAfterMidnight("23:59", "07:11")).toBe(false);
    expect(isAfterMidnight("05:30", null)).toBe(false);
  });
});

describe("kalamsByTime", () => {
  it("orders by start, whatever the kind", () => {
    const kalams = [
      { kind: "RAHU_KALAM", start: "2026-12-25T11:16:00+05:30" },
      { kind: "YAMAGANDA", start: "2026-12-25T15:22:00+05:30" },
      { kind: "GULIKA_KALAM", start: "2026-12-25T08:33:00+05:30" },
    ];
    expect(kalamsByTime(kalams).map((k) => k.kind)).toEqual(["GULIKA_KALAM", "RAHU_KALAM", "YAMAGANDA"]);
    expect(kalams[0]?.kind).toBe("RAHU_KALAM"); // input untouched
  });
});
