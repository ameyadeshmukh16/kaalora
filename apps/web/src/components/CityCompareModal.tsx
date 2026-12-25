import { useEffect, useMemo } from "react";
import { X } from "lucide-react";
import { LocalTimeError } from "@kaalora/engine/time/local";
import type { DayReport, Kalam, LagnaSpan, MomentReport } from "@kaalora/engine/types";
import { PLACES } from "../engine/places";
import type { KaaloraState } from "../hooks/useKaalora";
import { UI_STRINGS } from "../i18n/strings";
import { wallOf, wallTime } from "../time/zoned";
import {
  angleDiffDeg,
  formatDegreeMinute,
  formatInstantDelta,
  formatSignedDegreeMinute,
} from "../utils/format";
import { ClassificationBadge } from "./ClassificationBadge";

interface CityCompareModalProps {
  open: boolean;
  onClose: () => void;
  state: KaaloraState;
}

/** Engine reports for one place: the same Hindu date and the same instant as the main view. */
interface PlaceReports {
  day: DayReport;
  moment: MomentReport | null;
  timeZone: string;
}

const KALAM_KINDS: Array<Kalam["kind"]> = ["RAHU_KALAM", "YAMAGANDA", "GULIKA_KALAM"];
const SIX_HOURS_MS = 6 * 3600_000;

/** The span of `others` with the same sign that starts closest to `span` (within six hours). */
function sameSignSpan(span: LagnaSpan, others: LagnaSpan[]): LagnaSpan | undefined {
  const t = Date.parse(span.start);
  return others
    .filter((o) => o.sign.id === span.sign.id && Math.abs(Date.parse(o.start) - t) < SIX_HOURS_MS)
    .sort((x, y) => Math.abs(Date.parse(x.start) - t) - Math.abs(Date.parse(y.start) - t))[0];
}

export function CityCompareModal({ open, onClose, state }: CityCompareModalProps) {
  const { engine, baseDate, refInstant, language } = state;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const reports = useMemo((): { m: PlaceReports; s: PlaceReports } | null => {
    if (!open) return null;
    const forPlace = (place: (typeof PLACES)["mumbai"]): PlaceReports => {
      const day = engine.day({ localDate: baseDate, place });
      let moment: MomentReport | null = null;
      try {
        moment = engine.moment({ localDateTime: wallOf(refInstant, place.timeZone).slice(0, 19), place });
      } catch (e) {
        if (!(e instanceof LocalTimeError)) throw e;
      }
      return { day, moment, timeZone: place.timeZone };
    };
    return { m: forPlace(PLACES.mumbai), s: forPlace(PLACES.sangamner) };
  }, [open, engine, baseDate, refInstant]);

  if (!open || !reports) return null;

  const ex = UI_STRINGS.extras;
  const { m, s } = reports;
  const range = (r: PlaceReports, k: { start: string; end: string } | undefined): string =>
    k ? `${wallTime(k.start, r.timeZone)}–${wallTime(k.end, r.timeZone)}` : "—";
  const at = (r: PlaceReports, iso: string | null): string => (iso ? wallTime(iso, r.timeZone) : "—");

  const rows: Array<{
    label: string;
    mumbaiVal: string;
    sangamnerVal: string;
    delta: string;
    classification: "CALCULATED" | "TRADITIONAL_RULE";
  }> = [
    {
      label: UI_STRINGS.today.sunrise[language],
      mumbaiVal: at(m, m.day.sun.sunrise),
      sangamnerVal: at(s, s.day.sun.sunrise),
      delta: formatInstantDelta(m.day.sun.sunrise, s.day.sun.sunrise),
      classification: "CALCULATED",
    },
    {
      label: UI_STRINGS.today.sunset[language],
      mumbaiVal: at(m, m.day.sun.sunset),
      sangamnerVal: at(s, s.day.sun.sunset),
      delta: formatInstantDelta(m.day.sun.sunset, s.day.sun.sunset),
      classification: "CALCULATED",
    },
    ...KALAM_KINDS.map((kind) => {
      const km = m.day.kalams.find((k) => k.kind === kind);
      const ks = s.day.kalams.find((k) => k.kind === kind);
      return {
        label: UI_STRINGS.kalams[kind][language],
        mumbaiVal: range(m, km),
        sangamnerVal: range(s, ks),
        delta: formatInstantDelta(km?.start ?? null, ks?.start ?? null),
        classification: "TRADITIONAL_RULE" as const,
      };
    }),
  ];
  if (m.moment && s.moment) {
    const hm = m.moment.hora;
    const hs = s.moment.hora;
    rows.push({
      label: ex.horaAtRef[language],
      mumbaiVal: `#${hm.number} ${UI_STRINGS.grahas[hm.lord][language]} ${range(m, hm)}`,
      sangamnerVal: `#${hs.number} ${UI_STRINGS.grahas[hs.lord][language]} ${range(s, hs)}`,
      delta: formatInstantDelta(hm.start, hs.start),
      classification: "TRADITIONAL_RULE",
    });
    const lm = m.moment.lagna;
    const ls = s.moment.lagna;
    rows.push({
      label: ex.momentLagnaLon[language],
      mumbaiVal: `${lm.sign.label[language]} ${formatDegreeMinute(lm.degreeInSign)}`,
      sangamnerVal: `${ls.sign.label[language]} ${formatDegreeMinute(ls.degreeInSign)}`,
      delta: formatSignedDegreeMinute(angleDiffDeg(ls.longitude, lm.longitude)),
      classification: "CALCULATED",
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-cities-title"
    >
      <button
        type="button"
        aria-label={UI_STRINGS.common.close[language]}
        onClick={onClose}
        className="fixed inset-0 bg-ink/55 cursor-default"
      />

      <div className="animate-k-enter relative z-10 w-full max-w-2xl max-h-[90dvh] overflow-y-auto flow-sheet rounded-t-3xl sm:rounded-3xl text-ink">
        <div className="flex items-center justify-between gap-3 bg-saffron text-accent-contrast px-6 py-4">
          <div>
            <h2 id="compare-cities-title" className="font-display text-[22px] font-semibold leading-tight">
              {ex.compareTitle[language]}
            </h2>
            <p className="text-[13px] opacity-90">{ex.compareSub[language]}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={UI_STRINGS.common.close[language]}
            className="flow-btn flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-accent-contrast/15 hover:bg-accent-contrast hover:text-saffron cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-rule text-[13px] font-semibold text-ink-muted">
                <th className="py-2 pr-2">{ex.colMetric[language]}</th>
                <th className="py-2 px-2">{UI_STRINGS.places.mumbai[language]}</th>
                <th className="py-2 px-2">{UI_STRINGS.places.sangamner[language]}</th>
                <th className="py-2 pl-2 text-right">{ex.colDiff[language]}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule/40">
              {rows.map((r) => (
                <tr key={r.label}>
                  <td className="py-3 pr-2">
                    <div className="font-semibold text-[15px] text-ink">{r.label}</div>
                    <ClassificationBadge
                      classification={r.classification}
                      language={language}
                      className="mt-0.5"
                    />
                  </td>
                  <td className="py-3 px-2 font-mono text-[14px] tabular-nums text-ink whitespace-nowrap">
                    {r.mumbaiVal}
                  </td>
                  <td className="py-3 px-2 font-mono text-[14px] tabular-nums text-ink whitespace-nowrap">
                    {r.sangamnerVal}
                  </td>
                  <td className="py-3 pl-2 text-right whitespace-nowrap">
                    <span className="inline-block rounded-full bg-pop px-2.5 py-0.5 font-mono text-[13px] font-semibold tabular-nums text-pop-ink">
                      {r.delta}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4">
            <h3 className="text-[14px] font-semibold text-ink mb-2">{ex.lagnaSpansCompare[language]}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {m.day.lagnaSpans.slice(0, 6).map((mSpan) => {
                const sSpan = sameSignSpan(mSpan, s.day.lagnaSpans);
                if (!sSpan) return null;
                return (
                  <div
                    key={`${mSpan.sign.id}-${mSpan.start}`}
                    className="rounded-2xl flow-tint px-3.5 py-2.5 flex items-center justify-between gap-2 text-[13px] tabular-nums"
                  >
                    <div>
                      <div className="font-semibold text-ink">{mSpan.sign.label[language]}</div>
                      <div className="font-mono text-[12px] text-ink-muted">
                        {wallTime(mSpan.start, m.timeZone)} vs {wallTime(sSpan.start, s.timeZone)}
                      </div>
                    </div>
                    <span className="font-mono text-[12px] font-semibold text-saffron shrink-0">
                      {formatInstantDelta(mSpan.start, sSpan.start)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
