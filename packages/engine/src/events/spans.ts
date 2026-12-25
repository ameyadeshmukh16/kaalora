/**
 * Spans of constant index covering a window, extended to their true start and end (R1.2).
 * Spans are half-open [start, end) and contiguous: each end is the next start.
 */
import { changesBetween, type IndexFn, nextChange, previousChange, SolverError } from "./solver.ts";

export interface RawSpan {
  index: number; // 0-based cycle index
  startJdUt: number;
  endJdUt: number;
}

/** Longest span searched for in either direction; above every Panchang element's longest span. */
const MAX_SPAN_DAYS = 3;

/** Every span that touches [fromJdUt, untilJdUt), the first starting at or before fromJdUt. */
export function spansCovering(
  f: IndexFn,
  fromJdUt: number,
  untilJdUt: number,
  stepMinutes: number,
): RawSpan[] {
  const opts = { stepMinutes };
  const start = previousChange(f, fromJdUt, fromJdUt - MAX_SPAN_DAYS, opts);
  if (!start) throw new SolverError(`no span start within ${MAX_SPAN_DAYS} days before jdUt ${fromJdUt}`);
  // Changes strictly inside the window; one exactly at untilJdUt starts a span outside it.
  const inside = changesBetween(f, fromJdUt, untilJdUt, opts).filter((c) => c.jdUt < untilJdUt);
  const boundaries = [start, ...inside];
  const last = boundaries[boundaries.length - 1] ?? start;
  const end = nextChange(f, Math.max(last.jdUt, untilJdUt), untilJdUt + MAX_SPAN_DAYS, opts);
  if (!end) throw new SolverError(`no span end within ${MAX_SPAN_DAYS} days after jdUt ${untilJdUt}`);
  return boundaries.map((b, i) => ({
    index: b.after,
    startJdUt: b.jdUt,
    endJdUt: boundaries[i + 1]?.jdUt ?? end.jdUt,
  }));
}
