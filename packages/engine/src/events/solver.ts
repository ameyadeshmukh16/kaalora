/**
 * Event solver (R0.5): finds when a cycle index (tithi, nakshatra, lagna sign, ...) changes.
 * Pure: works on any index function of a UT Julian day, so it is tested without the ephemeris.
 *
 * Method: step forward on a grid until the index differs, bisect that bracket to the requested
 * precision, then verify that the index 1 s before the result is the old value and 1 s after is the
 * new one. A failed check throws instead of returning a doubtful time.
 *
 * The step must be shorter than the shortest span of the index, or a span can be stepped over.
 * Callers choose it per cycle (`CYCLE_STEP_MINUTES`); the dense-sampling test guards the choice.
 */

/** Integer cycle index at a UT Julian day. */
export type IndexFn = (jdUt: number) => number;

export interface IndexChange {
  /** First instant (to the solver precision) at which the index has its new value. */
  jdUt: number;
  before: number;
  after: number;
}

export interface SearchOptions {
  stepMinutes: number;
  /** Width of the final bracket; the result is at most this much after the true change. */
  precisionSeconds?: number;
}

export class SolverError extends Error {
  override name = "SolverError";
}

const SECONDS_PER_DAY = 86400;
const MINUTES_PER_DAY = 1440;
const VERIFY_SECONDS = 1;
export const DEFAULT_PRECISION_SECONDS = 0.1;

/**
 * Bisects [loJdUt, hiJdUt], where f(lo) != f(hi), down to `precisionSeconds`.
 * Returns the upper end of the final bracket: the earliest point known to carry the new value.
 */
export function bisectChange(
  f: IndexFn,
  loJdUt: number,
  hiJdUt: number,
  precisionSeconds = DEFAULT_PRECISION_SECONDS,
): number {
  const before = f(loJdUt);
  if (f(hiJdUt) === before) throw new SolverError("bisectChange: no change in bracket");
  let lo = loJdUt;
  let hi = hiJdUt;
  while ((hi - lo) * SECONDS_PER_DAY > precisionSeconds) {
    const mid = (lo + hi) / 2;
    if (f(mid) === before) lo = mid;
    else hi = mid;
  }
  return hi;
}

/** First change of f strictly after `fromJdUt` and no later than `untilJdUt`, or null if none. */
export function nextChange(
  f: IndexFn,
  fromJdUt: number,
  untilJdUt: number,
  options: SearchOptions,
): IndexChange | null {
  if (!(options.stepMinutes > 0)) throw new SolverError("stepMinutes must be > 0");
  const stepDays = options.stepMinutes / MINUTES_PER_DAY;
  const precisionSeconds = options.precisionSeconds ?? DEFAULT_PRECISION_SECONDS;
  const before = f(fromJdUt);
  let lo = fromJdUt;
  while (lo < untilJdUt) {
    const hi = Math.min(lo + stepDays, untilJdUt);
    if (f(hi) !== before) {
      const jdUt = bisectChange(f, lo, hi, precisionSeconds);
      return verified(f, jdUt, before);
    }
    lo = hi;
  }
  return null;
}

/**
 * Last change of f at or before `fromJdUt` and after `sinceJdUt`: the start of the span that contains
 * `fromJdUt`. Null if f is constant over the window.
 */
export function previousChange(
  f: IndexFn,
  fromJdUt: number,
  sinceJdUt: number,
  options: SearchOptions,
): IndexChange | null {
  if (!(options.stepMinutes > 0)) throw new SolverError("stepMinutes must be > 0");
  const stepDays = options.stepMinutes / MINUTES_PER_DAY;
  const precisionSeconds = options.precisionSeconds ?? DEFAULT_PRECISION_SECONDS;
  const current = f(fromJdUt);
  let hi = fromJdUt;
  while (hi > sinceJdUt) {
    const lo = Math.max(hi - stepDays, sinceJdUt);
    const atLo = f(lo);
    if (atLo !== current) {
      const change = verified(f, bisectChange(f, lo, hi, precisionSeconds), atLo);
      if (change.after !== current) throw new SolverError(`two changes within one step before jdUt ${hi}`);
      return change;
    }
    hi = lo;
  }
  return null;
}

/** Every change of f in (fromJdUt, untilJdUt], in time order. */
export function changesBetween(
  f: IndexFn,
  fromJdUt: number,
  untilJdUt: number,
  options: SearchOptions,
): IndexChange[] {
  const out: IndexChange[] = [];
  let from = fromJdUt;
  for (;;) {
    const change = nextChange(f, from, untilJdUt, options);
    if (!change) return out;
    out.push(change);
    from = change.jdUt;
  }
}

function verified(f: IndexFn, jdUt: number, before: number): IndexChange {
  const verifyDays = VERIFY_SECONDS / SECONDS_PER_DAY;
  const after = f(jdUt);
  const atMinus = f(jdUt - verifyDays);
  const atPlus = f(jdUt + verifyDays);
  if (atMinus !== before || atPlus !== after || after === before) {
    throw new SolverError(
      `change at jdUt ${jdUt} failed verification: ` +
        `-1 s ${atMinus} (want ${before}), 0 s ${after}, +1 s ${atPlus} (want ${after})`,
    );
  }
  return { jdUt, before, after };
}
