/**
 * R2.5: the minimum hourly analysis (BUILD_HANDOFF R2.5; contract v0.5), contents agreed with the
 * primary user: Moon sign, degree, nakshatra and pada per clock hour; Graha Drishti (Parashari,
 * whole sign, Rahu and Ketu off) on the Lagna and between grahas; the Lagnesh house; Jupiter,
 * Saturn and Mars positions. Every row is also checked by the day invariants (helpers/invariants.ts).
 */
import { beforeAll, describe, expect, it } from "vitest";
import { Engine } from "../src/engine.ts";
import {
  drishtiOf,
  houseFromLagna,
  lagneshHouseOf,
  nthSignFrom,
  type Occupant,
} from "../src/panchang/drishti.ts";
import { RULES } from "../src/rules/ruleSet.ts";
import type { GrahaId, Place } from "../src/types.ts";
import { expectDayInvariants } from "./helpers/invariants.ts";
import { PLACES } from "./helpers/sample.ts";
import { se1Bytes, wasmBytes } from "./helpers/swe.ts";

// Written out from the primary user's table, independent of the rule-set JSON.
const AGREED_ASPECTS: Record<GrahaId, number[]> = {
  SUN: [7],
  MOON: [7],
  MARS: [4, 7, 8],
  MERCURY: [7],
  JUPITER: [5, 7, 9],
  VENUS: [7],
  SATURN: [3, 7, 10],
  RAHU: [],
  KETU: [],
};

// Sign indices, 0-based.
const MESHA = 0;
const VRISHABHA = 1;
const MITHUNA = 2;
const KARKA = 3;
const SIMHA = 4;
const KANYA = 5;
const TULA = 6;
const VRISHCHIKA = 7;
const DHANU = 8;
const MAKARA = 9;
const KUMBHA = 10;
const MEENA = 11;

describe("rule table", () => {
  it("is the agreed Parashari whole-sign set, Rahu and Ketu off", () => {
    expect(RULES.drishti.id).toBe("PARASHARI-WHOLE-SIGN-1");
    expect(RULES.drishti.nth).toEqual(AGREED_ASPECTS);
  });
});

describe("whole-sign counting (own sign = 1st)", () => {
  it.each([
    ["Mars in Mesha, 4th", MESHA, 4, KARKA],
    ["Mars in Mesha, 7th", MESHA, 7, TULA],
    ["Mars in Mesha, 8th", MESHA, 8, VRISHCHIKA],
    ["Jupiter in Kanya, 5th", KANYA, 5, MAKARA],
    ["Jupiter in Kanya, 9th", KANYA, 9, VRISHABHA],
    ["Saturn in Meena, 3rd", MEENA, 3, VRISHABHA],
    ["Saturn in Meena, 7th", MEENA, 7, KANYA],
    ["Saturn in Meena, 10th", MEENA, 10, DHANU],
  ])("%s", (_label, from, nth, sign) => {
    expect(nthSignFrom(from, nth)).toBe(sign);
  });

  it("houses from the Lagna", () => {
    expect(houseFromLagna(KARKA, KARKA)).toBe(1);
    expect(houseFromLagna(KARKA, SIMHA)).toBe(2);
    expect(houseFromLagna(KARKA, MITHUNA)).toBe(12);
    expect(houseFromLagna(MEENA, MESHA)).toBe(2);
  });
});

/**
 * A hand-worked chart, Lagna Mesha:
 * Rahu Mesha; Moon Mithuna; Mars Karka; Jupiter Simha; Saturn Kanya; Sun, Mercury, Ketu Tula;
 * Venus Vrishchika.
 */
const HAND_CHART: Occupant[] = [
  { graha: "SUN", sign0: TULA },
  { graha: "MOON", sign0: MITHUNA },
  { graha: "MARS", sign0: KARKA },
  { graha: "MERCURY", sign0: TULA },
  { graha: "JUPITER", sign0: SIMHA },
  { graha: "VENUS", sign0: VRISHCHIKA },
  { graha: "SATURN", sign0: KANYA },
  { graha: "RAHU", sign0: MESHA },
  { graha: "KETU", sign0: TULA },
];

describe("hand-worked chart", () => {
  const r = drishtiOf(HAND_CHART, MESHA);

  it("every aspect: sign, house and the grahas it falls on", () => {
    const rows = r.drishti.map((d) => [d.from, d.nth, d.sign.index - 1, d.house, d.grahas]);
    expect(rows).toEqual([
      ["SUN", 7, MESHA, 1, ["RAHU"]],
      ["MOON", 7, DHANU, 9, []],
      ["MARS", 4, TULA, 7, ["SUN", "MERCURY", "KETU"]],
      ["MARS", 7, MAKARA, 10, []],
      ["MARS", 8, KUMBHA, 11, []],
      ["MERCURY", 7, MESHA, 1, ["RAHU"]],
      ["JUPITER", 5, DHANU, 9, []],
      ["JUPITER", 7, KUMBHA, 11, []],
      ["JUPITER", 9, MESHA, 1, ["RAHU"]],
      ["VENUS", 7, VRISHABHA, 2, []],
      ["SATURN", 3, VRISHCHIKA, 8, ["VENUS"]],
      ["SATURN", 7, MEENA, 12, []],
      ["SATURN", 10, MITHUNA, 3, ["MOON"]],
    ]);
    expect(r.drishti.every((d) => d.classification === "TRADITIONAL_RULE")).toBe(true);
  });

  it("Lagna Drishti", () => {
    expect(r.lagnaDrishti).toEqual(["SUN", "MERCURY", "JUPITER"]);
  });

  it("Graha-to-Graha Drishti; Rahu and Ketu receive aspects but cast none", () => {
    expect(r.grahaDrishti.map((x) => [x.from, x.to, x.nth])).toEqual([
      ["SUN", "RAHU", 7],
      ["MARS", "SUN", 4],
      ["MARS", "MERCURY", 4],
      ["MARS", "KETU", 4],
      ["MERCURY", "RAHU", 7],
      ["JUPITER", "RAHU", 9],
      ["SATURN", "VENUS", 3],
      ["SATURN", "MOON", 10],
    ]);
  });

  it("Lagnesh house: Mesha's lord Mars in Karka is the 4th", () => {
    expect(lagneshHouseOf(HAND_CHART, MESHA, "MARS")).toBe(4);
    expect(lagneshHouseOf(HAND_CHART, MITHUNA, "MOON")).toBe(1); // own sign as Lagna
    expect(lagneshHouseOf(HAND_CHART, VRISHCHIKA, "MERCURY")).toBe(12);
  });

  it("another rule table plugs in without code changes", () => {
    const withNodes = { id: "TEST", nth: { ...AGREED_ASPECTS, RAHU: [5, 7, 9], KETU: [] } };
    const t = drishtiOf(HAND_CHART, MESHA, withNodes);
    expect(t.drishti.filter((d) => d.from === "RAHU").map((d) => d.sign.index - 1)).toEqual([
      SIMHA,
      TULA,
      DHANU,
    ]);
    expect(t.grahaDrishti.filter((d) => d.from === "RAHU").map((d) => d.to)).toEqual([
      "JUPITER",
      "SUN",
      "MERCURY",
      "KETU",
    ]);
  });
});

describe("hourly rows from the engine", () => {
  let engine: Engine;
  beforeAll(async () => {
    engine = new Engine({ wasmBinary: wasmBytes(), ephemerisFiles: se1Bytes() });
    await engine.init();
  });

  const SANGAMNER: Place = {
    name: "Sangamner",
    latitude: 19.567,
    longitude: 74.211,
    timeZone: "Asia/Kolkata",
    source: "gazetteer",
  };
  const cases: Array<[Place, string]> = [
    [SANGAMNER, "2026-12-18"],
    [PLACES.find((p) => p.name === "Mumbai") as Place, "2026-12-18"],
    [PLACES.find((p) => p.name === "London") as Place, "2026-10-24"],
  ];

  it.each(cases)(
    "%s: every hour's positions equal moment() at that hour, and the day invariants hold",
    (place, localDate) => {
      const day = engine.day({ localDate, place });
      expect(day.drishtiRules).toBe("PARASHARI-WHOLE-SIGN-1");
      expectDayInvariants(day);
      const walls = day.lagnaHours.map((row) => row.at.slice(0, 19));
      for (const row of day.lagnaHours) {
        const wall = row.at.slice(0, 19);
        // A repeated fall-back hour cannot be named by wall time alone; moment() rejects it.
        if (walls.indexOf(wall) !== walls.lastIndexOf(wall)) continue;
        const m = engine.moment({ localDateTime: wall, place });
        expect(row.grahas, row.at).toEqual(m.grahas);
        expect(row.lagna).toEqual(m.lagna);
      }
    },
  );

  it("the Moon is reported with sign, exact degree, nakshatra and pada every hour", () => {
    const day = engine.day({ localDate: "2026-12-18", place: SANGAMNER });
    for (const row of day.lagnaHours) {
      const moon = row.grahas[1];
      expect(moon?.graha).toBe("MOON");
      expect(moon?.degreeInSign).toBeGreaterThanOrEqual(0);
      expect(moon?.degreeInSign).toBeLessThan(30);
      expect([1, 2, 3, 4]).toContain(moon?.pada);
    }
    // The Moon moves about half a degree an hour, so consecutive rows differ.
    const lons = day.lagnaHours.map((r) => r.grahas[1]?.longitude ?? NaN);
    for (let i = 1; i < lons.length; i++) {
      const stepDeg = ((lons[i] ?? NaN) - (lons[i - 1] ?? NaN) + 360) % 360;
      expect(stepDeg).toBeGreaterThan(0.4);
      expect(stepDeg).toBeLessThan(0.7);
    }
  });
});
