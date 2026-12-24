/**
 * Sidereal longitudes and speeds of the 9 grahas (brief section 6).
 * Geocentric, apparent, true equinox of date (Swiss Ephemeris defaults), then sidereal by the
 * selected ayanamsha. Ketu = Rahu + 180°.
 */
import type { AyanamshaId, GrahaId, NodeType } from "../types.ts";
import { SE_BODY, SEFLG, SID_MODE } from "./constants.ts";
import type { EphemerisSource, SwissEph } from "./swe.ts";

export const GRAHA_ORDER: readonly GrahaId[] = [
  "SUN",
  "MOON",
  "MARS",
  "MERCURY",
  "JUPITER",
  "VENUS",
  "SATURN",
  "RAHU",
  "KETU",
];

const PLANET_BODY = {
  SUN: SE_BODY.SUN,
  MOON: SE_BODY.MOON,
  MARS: SE_BODY.MARS,
  MERCURY: SE_BODY.MERCURY,
  JUPITER: SE_BODY.JUPITER,
  VENUS: SE_BODY.VENUS,
  SATURN: SE_BODY.SATURN,
} as const;

export interface GrahaOptions {
  ayanamsha: AyanamshaId;
  node: NodeType;
  /** Requested ephemeris; the result reports what was actually used. */
  ephemeris: "SWIEPH" | "MOSHIER";
}

export interface RawGraha {
  graha: GrahaId;
  lonDeg: number; // sidereal, [0, 360)
  lonSpeedDegPerDay: number;
}

export interface GrahaPositions {
  grahas: RawGraha[]; // GRAHA_ORDER
  ephemerisUsed: EphemerisSource;
}

export function normalizeDeg(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

export function siderealGrahas(swe: SwissEph, jdUt: number, opts: GrahaOptions): GrahaPositions {
  swe.setSiderealMode(SID_MODE[opts.ayanamsha]);
  const ephFlag = opts.ephemeris === "SWIEPH" ? SEFLG.SWIEPH : SEFLG.MOSEPH;
  const flags = ephFlag | SEFLG.SPEED | SEFLG.SIDEREAL;

  const used = new Set<EphemerisSource>();
  const calc = (graha: GrahaId, body: number): RawGraha => {
    const p = swe.calcUt(jdUt, body, flags);
    used.add(p.ephemerisUsed);
    return { graha, lonDeg: normalizeDeg(p.lonDeg), lonSpeedDegPerDay: p.lonSpeedDegPerDay };
  };

  const planets = (Object.keys(PLANET_BODY) as (keyof typeof PLANET_BODY)[]).map((g) =>
    calc(g, PLANET_BODY[g]),
  );
  const rahu = calc("RAHU", opts.node === "TRUE" ? SE_BODY.TRUE_NODE : SE_BODY.MEAN_NODE);
  const ketu: RawGraha = {
    graha: "KETU",
    lonDeg: normalizeDeg(rahu.lonDeg + 180),
    lonSpeedDegPerDay: rahu.lonSpeedDegPerDay,
  };

  const byId = new Map<GrahaId, RawGraha>([...planets, rahu, ketu].map((g) => [g.graha, g]));
  const grahas = GRAHA_ORDER.map((g) => {
    const r = byId.get(g);
    if (!r) throw new Error(`missing ${g}`);
    return r;
  });
  // If any body fell back to Moshier, report Moshier: the record must not overstate the source.
  const ephemerisUsed: EphemerisSource = used.has("MOSHIER")
    ? "MOSHIER"
    : used.has("SWIEPH")
      ? "SWIEPH"
      : "JPL";
  return { grahas, ephemerisUsed };
}
