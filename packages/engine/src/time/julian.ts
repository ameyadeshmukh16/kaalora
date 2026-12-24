/** Julian day <-> ISO instant. Inside the engine all instants are Julian days (UT). */

const JD_UNIX_EPOCH = 2440587.5;
const MS_PER_DAY = 86_400_000;
const EXPLICIT_OFFSET = /(Z|[+-]\d{2}:\d{2})$/;

/** UT Julian day of an ISO instant. The instant must carry an explicit offset ("Z" or "+05:30"). */
export function jdUtFromInstant(iso: string): number {
  if (!EXPLICIT_OFFSET.test(iso)) {
    throw new Error(`instant needs an explicit offset: ${iso}`);
  }
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) throw new Error(`invalid instant: ${iso}`);
  return ms / MS_PER_DAY + JD_UNIX_EPOCH;
}

/** UTC ISO instant ("...Z") of a UT Julian day, to the millisecond. */
export function instantFromJdUt(jdUt: number): string {
  return new Date(Math.round((jdUt - JD_UNIX_EPOCH) * MS_PER_DAY)).toISOString();
}
