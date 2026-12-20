import { describe, expect, it } from "vitest";
import { instantFromJdUt, jdUtFromInstant } from "../src/time/julian.ts";

describe("Julian day conversion", () => {
  it("J2000.0 epoch", () => {
    expect(jdUtFromInstant("2000-01-01T12:00:00Z")).toBe(2451545);
  });
  it("same instant, different offsets", () => {
    expect(jdUtFromInstant("2026-12-18T14:30:00+05:30")).toBe(jdUtFromInstant("2026-12-18T09:00:00Z"));
    expect(jdUtFromInstant("2026-12-18T09:00:00Z")).toBe(2461392.875);
  });
  it("rejects instants without an explicit offset", () => {
    expect(() => jdUtFromInstant("2026-12-18T14:30:00")).toThrow(/explicit offset/);
  });
  it("round-trips to the millisecond", () => {
    expect(instantFromJdUt(jdUtFromInstant("2026-12-18T23:14:43Z"))).toBe("2026-12-18T23:14:43.000Z");
  });
});
