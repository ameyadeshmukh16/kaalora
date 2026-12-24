/**
 * The bundled IANA time zone database (R0.8): zone lookup and the local time type at a UT instant.
 * Data comes from tzdb/tzdb.json, built from the official release by tzdb/build-tzdb.mjs.
 * The browser's Intl time zone data is never used (brief section 9: its version cannot be read).
 */
import { type LocalTimeType, parsePosixTz, type PosixTz, posixTypeAt } from "./posixTz.ts";

export type { LocalTimeType } from "./posixTz.ts";

/** Shape of tzdb.json (see tzdb/tzif-to-json.mjs). */
export interface TzdbData {
  version: string;
  build: Record<string, unknown>;
  zones: Record<string, { o: Array<[number, number, string]>; t: number[]; i: number[]; f: string }>;
  links: Record<string, string>;
}

export class UnknownZoneError extends Error {
  override name = "UnknownZoneError";
}

export class Zone {
  private readonly types: LocalTimeType[];
  private readonly times: number[];
  private readonly typeIndex: number[];
  private readonly footer: PosixTz | null;

  constructor(
    readonly name: string,
    data: TzdbData["zones"][string],
  ) {
    this.typeIndex = data.i;
    this.types = data.o.map(([utoffSeconds, isDst, abbreviation]) => ({
      utoffSeconds,
      isDst: isDst === 1,
      abbreviation,
    }));
    let acc = 0;
    this.times = data.t.map((delta, k) => (k === 0 ? (acc = delta) : (acc += delta)));
    this.footer = data.f ? parsePosixTz(data.f) : null;
  }

  /** Local time type in effect at a UT instant (seconds since 1970-01-01T00:00Z). */
  typeAt(utSeconds: number): LocalTimeType {
    const times = this.times;
    const last = times.length - 1;
    if (this.footer && (last < 0 || utSeconds >= (times[last] ?? 0)))
      return posixTypeAt(this.footer, utSeconds);
    if (last < 0 || utSeconds < (times[0] ?? 0)) return this.type(0);
    // Last transition at or before the instant.
    let lo = 0;
    let hi = last;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if ((times[mid] ?? 0) <= utSeconds) lo = mid;
      else hi = mid - 1;
    }
    return this.type(this.typeIndex[lo] ?? 0);
  }

  private type(i: number): LocalTimeType {
    const t = this.types[i];
    if (!t) throw new Error(`${this.name}: bad type index ${i}`);
    return t;
  }
}

export class Tzdb {
  private readonly cache = new Map<string, Zone>();

  private constructor(private readonly data: TzdbData) {}

  static fromData(data: TzdbData): Tzdb {
    if (!/^\d{4}[a-z]$/.test(data.version)) throw new Error(`unexpected tzdb version "${data.version}"`);
    return new Tzdb(data);
  }

  /** IANA release of the bundled data, e.g. "2026f"; goes into CalculationRecord.tzdbVersion. */
  get version(): string {
    return this.data.version;
  }

  /** Canonical zone names (links excluded), sorted. */
  zoneNames(): string[] {
    return Object.keys(this.data.zones).sort();
  }

  /** A zone by IANA name; links (e.g. "Asia/Calcutta") resolve to their canonical zone. */
  zone(name: string): Zone {
    const canonical = this.data.links[name] ?? name;
    const cached = this.cache.get(canonical);
    if (cached) return cached;
    const zoneData = this.data.zones[canonical];
    if (!zoneData) throw new UnknownZoneError(`unknown time zone "${name}" in tzdb ${this.version}`);
    const zone = new Zone(canonical, zoneData);
    this.cache.set(canonical, zone);
    return zone;
  }
}
