import type { DayReport } from "@kaalora/engine/types";
import type { Language } from "../i18n/strings";
import { UI_STRINGS } from "../i18n/strings";
import { addMinutes, wallTime } from "../time/zoned";
import { getMinutesBetween, getSpanFraction } from "../utils/format";

interface DayScrubberProps {
  dayReport: DayReport;
  refInstant: string;
  timeZone: string;
  language: Language;
  onChangeInstant: (iso: string) => void;
}

/**
 * Fluid horizontal sky-cycle scrubber covering Sunrise -> Sunset -> Next Sunrise.
 * Plots Daylight sky track, Night band, and the 3 Kalam bands proportionally with zero astronomy math.
 */
export function DayScrubber({
  dayReport,
  refInstant,
  timeZone,
  language,
  onChangeInstant,
}: DayScrubberProps) {
  const { sunrise, sunset, nextSunrise } = dayReport.sun;
  if (!sunrise || !sunset || !nextSunrise) return null;

  const totalMin = Math.round(getMinutesBetween(sunrise, nextSunrise));
  const currentMin = Math.round(getSpanFraction(refInstant, sunrise, nextSunrise) * totalMin);
  const sunsetPct = getSpanFraction(sunset, sunrise, nextSunrise) * 100;
  const thumbPct = totalMin > 0 ? (currentMin / totalMin) * 100 : 0;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-ink-muted">
        <span>{wallTime(sunrise, timeZone)}</span>
        <span className="font-sans text-[12px] font-medium text-ink-faint">
          {UI_STRINGS.interactive.scrubHint[language]}
        </span>
        <span>{wallTime(nextSunrise, timeZone)}</span>
      </div>

      <div className="relative h-10 flex items-center">
        {/* Track background */}
        <div className="relative h-4 w-full rounded-full overflow-hidden bg-trad-soft">
          {/* Daylight horizon track */}
          <div
            className="absolute inset-y-0 left-0 sky-track-day opacity-90"
            style={{ width: `${sunsetPct}%` }}
            aria-hidden="true"
          />

          {/* Kalam bands overlaid cleanly along bottom */}
          {dayReport.kalams.map((k) => {
            const left = getSpanFraction(k.start, sunrise, nextSunrise) * 100;
            const width =
              (getSpanFraction(k.end, sunrise, nextSunrise) -
                getSpanFraction(k.start, sunrise, nextSunrise)) *
              100;
            const bg =
              k.kind === "RAHU_KALAM" ? "bg-saffron" : k.kind === "YAMAGANDA" ? "bg-trad" : "bg-calc";
            return (
              <div
                key={k.kind}
                className={`absolute bottom-0 h-1.5 ${bg}`}
                style={{ left: `${left}%`, width: `${width}%` }}
                title={UI_STRINGS.kalams[k.kind][language]}
                aria-hidden="true"
              />
            );
          })}

          {/* Sunset divider tick */}
          <div
            className="absolute inset-y-0 w-[2px] bg-paper-card/80"
            style={{ left: `${sunsetPct}%` }}
            aria-hidden="true"
          />
        </div>

        {/* Glowing circular thumb */}
        <div
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-6 w-6 rounded-full bg-saffron ring-[3px] ring-paper-card shadow-md transition-[left] duration-75"
          style={{ left: `${thumbPct}%` }}
          aria-hidden="true"
        />

        {/* Accessible native range input overlay */}
        <input
          type="range"
          min={0}
          max={totalMin}
          step={1}
          value={currentMin}
          aria-label={UI_STRINGS.today.refTimeLabel[language]}
          onChange={(e) => {
            const nextMins = Number(e.target.value);
            onChangeInstant(addMinutes(sunrise, nextMins, timeZone));
          }}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>
    </div>
  );
}
