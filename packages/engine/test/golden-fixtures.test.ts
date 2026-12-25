import { describe, it } from "vitest";
import { goldenNames, loadGolden } from "./helpers/fixtures.ts";
import { expectDayInvariants, expectMomentInvariants } from "./helpers/invariants.ts";

describe.each(goldenNames)("golden fixture %s satisfies contract invariants", (name) => {
  const golden = loadGolden(name);
  // Fixture instants are truncated to the second.
  it("dayReport", () => expectDayInvariants(golden.dayReport, { timeToleranceMs: 1000 }));
  it("momentReport", () => expectMomentInvariants(golden.momentReport));
});
