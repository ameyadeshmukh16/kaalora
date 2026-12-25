/** Which Hindu day the app shows: sunrise to next sunrise, from engine output only. */
import { beforeAll, describe, expect, it } from "vitest";
import type { Engine } from "@kaalora/engine/engine";
import { PLACES } from "../src/engine/places";
import { addDays, hinduDayAt } from "../src/model/hinduDay";
import { loadEngine } from "./helpers";

let engine: Engine;
beforeAll(async () => {
  engine = await loadEngine();
});

describe("Hindu day selection", () => {
  it("a moment after sunrise belongs to that calendar date", () => {
    const r = hinduDayAt(engine, PLACES.mumbai, Date.parse("2026-12-18T14:30:00+05:30"));
    expect(r.localDate).toBe("2026-12-18");
    expect(r.report.query.localDate).toBe("2026-12-18");
  });

  it("a moment between midnight and sunrise belongs to the previous date", () => {
    const r = hinduDayAt(engine, PLACES.mumbai, Date.parse("2026-12-19T03:00:00+05:30"));
    expect(r.localDate).toBe("2026-12-18");
    const sunrise = r.report.sun.nextSunrise ?? "";
    expect(Date.parse("2026-12-19T03:00:00+05:30")).toBeLessThan(Date.parse(sunrise));
  });

  it("adds days by the proleptic Gregorian calendar, also for years below 100", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("0050-03-01", -1)).toBe("0050-02-28");
  });
});
