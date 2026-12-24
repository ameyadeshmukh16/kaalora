/**
 * POSIX TZ rule strings as found in TZif footers (RFC 8536 section 3.3), e.g. "EST5EDT,M3.2.0,M11.1.0".
 * They give the local time type for instants after a zone's last listed transition.
 * Supports the RFC 8536 extensions: angle-bracket names and transition times from -167 to 167 hours.
 */
import {
  daysFromCivil,
  daysInMonth,
  isLeapYear,
  SECONDS_PER_DAY,
  weekdayOfDays,
  civilFromDays,
} from "./civil.ts";

export interface LocalTimeType {
  utoffSeconds: number; // east positive
  isDst: boolean;
  abbreviation: string;
}

type RuleDate =
  | { kind: "J"; day: number } // Jn: 1..365, Feb 29 never counted
  | { kind: "N"; day: number } // n: 0..365, Feb 29 counted
  | { kind: "M"; month: number; week: number; weekday: number }; // Mm.w.d

interface RulePoint {
  date: RuleDate;
  timeSeconds: number; // local wall time of the change
}

export interface PosixTz {
  std: LocalTimeType;
  dst?: LocalTimeType;
  start?: RulePoint; // change to DST, in local standard time
  end?: RulePoint; // change back, in local daylight time
}

const DEFAULT_RULE_TIME_SECONDS = 2 * 3600;

class Reader {
  constructor(
    private readonly s: string,
    public pos = 0,
  ) {}
  done(): boolean {
    return this.pos >= this.s.length;
  }
  peek(): string {
    return this.s[this.pos] ?? "";
  }
  match(re: RegExp): string | null {
    const m = re.exec(this.s.slice(this.pos));
    if (!m || m.index !== 0) return null;
    this.pos += m[0].length;
    return m[0];
  }
  fail(what: string): never {
    throw new Error(`bad POSIX TZ "${this.s}" at ${this.pos}: ${what}`);
  }
}

function readName(r: Reader): string {
  const quoted = r.match(/^<[^>]+>/);
  if (quoted) return quoted.slice(1, -1);
  return r.match(/^[A-Za-z]{3,}/) ?? r.fail("name");
}

/** [+-]hh[:mm[:ss]] in seconds. */
function readHms(r: Reader, maxHours: number): number | null {
  const text = r.match(/^[+-]?\d{1,3}(:\d{1,2}){0,2}/);
  if (text === null) return null;
  const sign = text.startsWith("-") ? -1 : 1;
  const [h = 0, m = 0, s = 0] = text.replace(/^[+-]/, "").split(":").map(Number);
  if (h > maxHours || m > 59 || s > 59) r.fail("time out of range");
  return sign * (h * 3600 + m * 60 + s);
}

function readRulePoint(r: Reader): RulePoint {
  let date: RuleDate;
  if (r.match(/^J/)) {
    date = { kind: "J", day: Number(r.match(/^\d+/) ?? r.fail("Jn")) };
  } else if (r.match(/^M/)) {
    const m = r.match(/^\d+\.\d\.\d/) ?? r.fail("Mm.w.d");
    const [month = 0, week = 0, weekday = 0] = m.split(".").map(Number);
    if (month < 1 || month > 12 || week < 1 || week > 5 || weekday > 6) r.fail("Mm.w.d range");
    date = { kind: "M", month, week, weekday };
  } else {
    date = { kind: "N", day: Number(r.match(/^\d+/) ?? r.fail("rule date")) };
  }
  let timeSeconds = DEFAULT_RULE_TIME_SECONDS;
  if (r.match(/^\//)) timeSeconds = readHms(r, 167) ?? r.fail("rule time");
  return { date, timeSeconds };
}

export function parsePosixTz(text: string): PosixTz {
  const r = new Reader(text);
  const stdName = readName(r);
  const stdPosix = readHms(r, 24) ?? r.fail("std offset");
  const std: LocalTimeType = { utoffSeconds: -stdPosix, isDst: false, abbreviation: stdName };
  if (r.done()) return { std };

  const dstName = readName(r);
  const dstPosix = r.peek() === "," ? null : readHms(r, 24);
  const dst: LocalTimeType = {
    utoffSeconds: dstPosix === null ? std.utoffSeconds + 3600 : -dstPosix,
    isDst: true,
    abbreviation: dstName,
  };
  // TZif footers always state the rules when there is a DST name (RFC 8536 3.3).
  if (!r.match(/^,/)) r.fail("DST without rules");
  const start = readRulePoint(r);
  if (!r.match(/^,/)) r.fail("end rule");
  const end = readRulePoint(r);
  if (!r.done()) r.fail("trailing text");
  return { std, dst, start, end };
}

/** Days since 1970-01-01 of a rule date in `year`. */
function ruleDays(date: RuleDate, year: number): number {
  const jan1 = daysFromCivil(year, 1, 1);
  switch (date.kind) {
    case "J":
      return jan1 + date.day - 1 + (isLeapYear(year) && date.day >= 60 ? 1 : 0);
    case "N":
      return jan1 + date.day;
    case "M": {
      const first = daysFromCivil(year, date.month, 1);
      let day = first + ((date.weekday - weekdayOfDays(first) + 7) % 7) + 7 * (date.week - 1);
      const last = first + daysInMonth(year, date.month) - 1;
      while (day > last) day -= 7; // week 5 means the last such weekday
      return day;
    }
  }
}

/** Local time type at a UT instant (seconds since 1970) under the rule. */
export function posixTypeAt(tz: PosixTz, utSeconds: number): LocalTimeType {
  const { std, dst, start, end } = tz;
  if (!dst || !start || !end) return std;
  const year = civilFromDays(Math.floor((utSeconds + std.utoffSeconds) / SECONDS_PER_DAY)).year;
  // Changes in UT for the neighbouring years; at equal times the change back sorts first, so a
  // year-round DST rule (end of one year = start of the next) stays in DST.
  const changes: Array<{ ut: number; toDst: boolean }> = [];
  for (const y of [year - 1, year, year + 1]) {
    changes.push({
      ut: ruleDays(start.date, y) * SECONDS_PER_DAY + start.timeSeconds - std.utoffSeconds,
      toDst: true,
    });
    changes.push({
      ut: ruleDays(end.date, y) * SECONDS_PER_DAY + end.timeSeconds - dst.utoffSeconds,
      toDst: false,
    });
  }
  changes.sort((a, b) => a.ut - b.ut || Number(a.toDst) - Number(b.toDst));
  let inDst = false;
  for (const c of changes) {
    if (c.ut > utSeconds) break;
    inDst = c.toDst;
  }
  return inDst ? dst : std;
}
