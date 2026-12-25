/**
 * The bundled rule set: fixed name tables, lords and traditional rule tables. Generated from
 * reference/names.py by reference/export_rules.py; changing it is a logged decision (CLAUDE.md).
 * Labels are lookup tables, never generated text.
 */
import data from "./rules-2026.12.0.json" with { type: "json" };
import { GRAHA_ORDER } from "../ephemeris/grahas.ts";
import type { GrahaId, Named } from "../types.ts";

interface LabelEntry {
  id: string;
  en: string;
  mr: string;
}

export interface RuleSet {
  ruleSetVersion: string;
  rashi: LabelEntry[];
  rashiLord: GrahaId[];
  nakshatra: LabelEntry[];
  tithi: LabelEntry[];
  yoga: LabelEntry[];
  karana: LabelEntry[];
  vara: LabelEntry[];
  varaLord: GrahaId[];
  horaSequence: GrahaId[];
  kalamSegment: Record<"RAHU_KALAM" | "YAMAGANDA" | "GULIKA_KALAM", number[]>;
  /** Graha Drishti (R2.5): the houses each graha aspects, counted from its own sign (own sign = 1st). */
  drishti: { id: string; nth: Record<GrahaId, number[]> };
  stationarySpeedDegPerDay: number;
}

export const RULES: RuleSet = data as RuleSet;

const LENGTHS: Array<[keyof RuleSet, number]> = [
  ["rashi", 12],
  ["rashiLord", 12],
  ["nakshatra", 27],
  ["tithi", 30],
  ["yoga", 27],
  ["karana", 60],
  ["vara", 7],
  ["varaLord", 7],
  ["horaSequence", 7],
];
for (const [key, n] of LENGTHS) {
  const v = RULES[key];
  if (!Array.isArray(v) || v.length !== n) throw new Error(`rule set: ${key} must have ${n} entries`);
}

for (const g of GRAHA_ORDER) {
  const nth = RULES.drishti.nth[g];
  // An aspect on the 1st (own) sign is not an aspect; 2..12 only, each once, ascending.
  if (
    !Array.isArray(nth) ||
    nth.some((n, i) => !Number.isInteger(n) || n < 2 || n > 12 || n <= (nth[i - 1] ?? 1))
  )
    throw new Error(`rule set: drishti.nth.${g} must be ascending houses 2..12`);
}

/** Contract `Named` for a 0-based index into a table (the contract's index is 1-based). */
export function named(table: readonly LabelEntry[], index0: number): Named {
  const e = table[index0];
  if (!e) throw new Error(`no rule-table entry at ${index0}`);
  return { index: index0 + 1, id: e.id, label: { en: e.en, mr: e.mr } };
}

export function entryAt<T>(table: readonly T[], index0: number): T {
  const e = table[index0];
  if (e === undefined) throw new Error(`no rule-table entry at ${index0}`);
  return e;
}
