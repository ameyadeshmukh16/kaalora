import { describe, it } from "vitest";
import { goldenNames, loadGolden } from "./helpers/fixtures.ts";
import { expectDayInvariants, expectMomentInvariants } from "./helpers/invariants.ts";

describe.each(goldenNames)("golden fixture %s satisfies contract invariants", (name) => {
  const golden = loadGolden(name);
  it("dayReport", () => expectDayInvariants(golden.dayReport));
  it("momentReport", () => expectMomentInvariants(golden.momentReport));
});
