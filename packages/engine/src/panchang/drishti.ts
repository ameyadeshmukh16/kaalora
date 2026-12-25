/**
 * Graha Drishti and the Lagnesh house (R2.5, contract v0.5), whole sign. Pure functions of 0-based
 * sign indices and a rule table, so another tradition's table can be added later without touching
 * the arithmetic. Counting is inclusive: a graha's own sign is the 1st, the next sign the 2nd.
 */
import { named, RULES } from "../rules/ruleSet.ts";
import type { Drishti, GrahaDrishti, GrahaId } from "../types.ts";

export interface DrishtiTable {
  id: string;
  nth: Record<GrahaId, readonly number[]>;
}

/** 0-based sign `nth` signs on from `fromSign0`, counting `fromSign0` itself as the 1st. */
export const nthSignFrom = (fromSign0: number, nth: number): number =>
  (((fromSign0 + nth - 1) % 12) + 12) % 12;

/** House (1..12) of a sign counted from the Lagna sign, the Lagna being the 1st. */
export const houseFromLagna = (lagnaSign0: number, sign0: number): number =>
  ((((sign0 - lagnaSign0) % 12) + 12) % 12) + 1;

export interface Occupant {
  graha: GrahaId;
  sign0: number;
}

export interface DrishtiResult {
  drishti: Drishti[];
  lagnaDrishti: GrahaId[];
  grahaDrishti: GrahaDrishti[];
}

/**
 * Every aspect the occupants cast under `table`, in occupant order then nth (the occupants come in
 * the contract's fixed order SUN..KETU, which every list here keeps).
 */
export function drishtiOf(
  occupants: readonly Occupant[],
  lagnaSign0: number,
  table: DrishtiTable = RULES.drishti,
): DrishtiResult {
  const drishti: Drishti[] = [];
  for (const o of occupants) {
    for (const nth of table.nth[o.graha]) {
      const sign0 = nthSignFrom(o.sign0, nth);
      drishti.push({
        from: o.graha,
        nth,
        sign: named(RULES.rashi, sign0),
        house: houseFromLagna(lagnaSign0, sign0),
        grahas: occupants.filter((x) => x.sign0 === sign0).map((x) => x.graha),
        classification: "TRADITIONAL_RULE",
      });
    }
  }
  const lagnaDrishti = [...new Set(drishti.filter((d) => d.house === 1).map((d) => d.from))];
  const grahaDrishti = drishti.flatMap((d) =>
    d.grahas.map((to): GrahaDrishti => ({
      from: d.from,
      to,
      nth: d.nth,
      classification: "TRADITIONAL_RULE",
    })),
  );
  return { drishti, lagnaDrishti, grahaDrishti };
}

/** House the Lagna lord occupies, counted from the Lagna. */
export function lagneshHouseOf(occupants: readonly Occupant[], lagnaSign0: number, lagnesh: GrahaId): number {
  const lord = occupants.find((o) => o.graha === lagnesh);
  if (!lord) throw new Error(`Lagnesh ${lagnesh} has no position`);
  return houseFromLagna(lagnaSign0, lord.sign0);
}
