import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Sunrise, Sunset } from "lucide-react";
import type { Named, Span } from "@kaalora/engine/types";
import type { KaaloraState } from "../hooks/useKaalora";
import { UI_STRINGS } from "../i18n/strings";
import { wallTime } from "../time/zoned";
import { formatDuration, formatLocalDate, getMinutesBetween, isInstantInSpan } from "../utils/format";
import { ClassificationBadge } from "../components/ClassificationBadge";
import { GrahaGlyph } from "../components/GrahaGlyph";
import { PlaceSelect } from "../components/PlaceSelect";
import { TimeText } from "../components/TimeText";
import { TithiPhaseDisc } from "../components/TithiPhaseDisc";

interface TodayScreenProps {
  state: KaaloraState;
}

interface PanchangItemProps<T extends Named> {
  label: string;
  spans: Span<T>[];
  activeIdx: number;
  baseDate: string;
  timeZone: string;
  language: KaaloraState["language"];
  labelColorClass: string;
  leadingGraphic?: ReactNode;
}

function PanchangItem<T extends Named>({
  label,
  spans,
  activeIdx,
  baseDate,
  timeZone,
  language,
  labelColorClass,
  leadingGraphic,
}: PanchangItemProps<T>) {
  const current = spans[activeIdx];
  const next = activeIdx + 1 < spans.length ? spans[activeIdx + 1] : undefined;
  const c = UI_STRINGS.common;

  if (!current) return null;

  return (
    <div className="flex flex-col justify-between gap-2 py-3 sm:py-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className={`text-[13px] font-semibold tracking-wide ${labelColorClass}`}>{label}</span>
        <ClassificationBadge classification={current.classification} language={language} />
      </div>

      <div className="flex items-center gap-3">
        {leadingGraphic}
        <div className="min-w-0">
          <p className="font-display text-[22px] sm:text-[24px] font-semibold leading-tight text-ink">
            {current.value.label[language]}
          </p>
          <p className="mt-0.5 text-[14px] text-ink-muted tabular-nums">
            {c.until[language]}{" "}
            <TimeText
              iso={current.end}
              baseDate={baseDate}
              timeZone={timeZone}
              language={language}
              sizeClass="text-[16px] font-semibold text-ink"
              noteClass="text-[12px] text-ink-muted"
            />
          </p>
        </div>
      </div>

      {next && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-[13px] text-ink-muted">
          <span className="truncate">
            <span className="text-ink-faint">{c.next[language]}:</span>{" "}
            <span className="font-medium text-ink">{next.value.label[language]}</span>
          </span>
          <TimeText
            iso={next.end}
            baseDate={baseDate}
            timeZone={timeZone}
            language={language}
            sizeClass="text-[14px] font-semibold text-ink"
            noteClass="text-[11px] text-ink-muted"
          />
        </div>
      )}
    </div>
  );
}

export function TodayScreen({ state }: TodayScreenProps) {
  const {
    places,
    placeId,
    setPlaceId,
    language,
    dayReport,
    baseDate,
    timeZone,
    shiftDay,
    goToNow,
    refClock,
    setRefClock,
    refIsNextDay,
    setRefIsNextDay,
    refInstant,
    isRefInDay,
    activeTithiIdx,
    activeNakshatraIdx,
    activeYogaIdx,
    activeKaranaIdx,
    activeMoonSignIdx,
  } = state;

  const t = UI_STRINGS.today;
  const c = UI_STRINGS.common;
  const ix = UI_STRINGS.interactive;

  const sunriseTime = dayReport.sun.sunrise ? wallTime(dayReport.sun.sunrise, timeZone) : null;
  const sunsetTime = dayReport.sun.sunset ? wallTime(dayReport.sun.sunset, timeZone) : null;
  const daylightDuration =
    dayReport.sun.sunrise && dayReport.sun.sunset
      ? formatDuration(getMinutesBetween(dayReport.sun.sunrise, dayReport.sun.sunset))
      : null;

  const kalamOrder = ["RAHU_KALAM", "YAMAGANDA", "GULIKA_KALAM"] as const;
  const orderedKalams = kalamOrder
    .map((kind) => dayReport.kalams.find((k) => k.kind === kind))
    .filter((k): k is NonNullable<typeof k> => Boolean(k));

  const moonSpan = dayReport.panchang.moonSign[activeMoonSignIdx];
  const activeTithi = dayReport.panchang.tithi[activeTithiIdx];

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-4 lg:gap-5">
      {/* Date, weekday, sun times and place */}
      <section className="shrink-0 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between pb-3 border-b border-rule">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <button
              type="button"
              onClick={() => shiftDay(-1)}
              aria-label={c.prevDayNav[language]}
              title={c.prevDayNav[language]}
              className="flow-btn flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full flow-tint text-ink hover:bg-paper-soft cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="font-display text-[28px] sm:text-[32px] font-semibold leading-none text-ink">
              {formatLocalDate(baseDate, language)}
            </h1>
            <button
              type="button"
              onClick={() => shiftDay(1)}
              aria-label={c.nextDayNav[language]}
              title={c.nextDayNav[language]}
              className="flow-btn flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full flow-tint text-ink hover:bg-paper-soft cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="text-[18px] font-semibold text-saffron">
              {dayReport.panchang.vara.label[language]}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-ink-muted tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-mono">
              <Sunrise className="h-4 w-4 text-saffron shrink-0" aria-hidden="true" />
              {sunriseTime ?? c.noRise[language]}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono">
              <Sunset className="h-4 w-4 text-trad shrink-0" aria-hidden="true" />
              {sunsetTime ?? c.noSet[language]}
            </span>
            {daylightDuration && (
              <span className="font-mono text-[13px] text-ink-faint">{daylightDuration}</span>
            )}
            <span className="text-[12px] text-ink-faint">
              {c.timeZoneNote[language]} {timeZone}
            </span>
          </div>
        </div>

        <PlaceSelect places={places} activePlace={placeId} onChange={setPlaceId} language={language} />
      </section>

      {/* Reference time: the day is shown at this moment (default: now) */}
      <section className="shrink-0 flex flex-wrap items-center gap-2 text-[14px] text-ink-muted">
        <label htmlFor="ref-time" className="font-medium">
          {t.showingAt[language]}
        </label>
        <input
          id="ref-time"
          type="time"
          aria-label={ix.enterTime[language]}
          value={refClock}
          onChange={(e) => {
            if (e.target.value) setRefClock(e.target.value);
          }}
          className="min-h-[44px] rounded-full flow-surface px-4 text-[17px] font-semibold tabular-nums text-ink border-0 focus:ring-2 focus:ring-saffron"
        />
        <button
          type="button"
          onClick={() => setRefIsNextDay((v) => !v)}
          aria-pressed={refIsNextDay}
          className={`flow-btn min-h-[44px] rounded-full px-3 text-[13px] font-medium cursor-pointer ${
            refIsNextDay ? "bg-trad-soft text-trad font-semibold" : "text-ink-muted hover:text-ink"
          }`}
        >
          {t.afterMidnightToggle[language]}
        </button>
        <button
          type="button"
          onClick={goToNow}
          className="flow-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full flow-tint px-4 text-[14px] font-semibold text-ink whitespace-nowrap cursor-pointer hover:bg-paper-soft"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{c.now[language]}</span>
        </button>
        {!isRefInDay && (
          <p className="w-full rounded-full bg-saffron-soft px-4 py-1.5 text-[13px] font-medium text-saffron-deep">
            {t.refTimeOutOfRange[language]}
          </p>
        )}
      </section>

      <div className="flex-1 min-h-0 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-10">
        {/* Panchang and signs */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 sm:gap-x-8 divide-y divide-rule sm:divide-y-0">
            <div className="sm:border-b sm:border-rule">
              <PanchangItem
                label={t.tithi[language]}
                spans={dayReport.panchang.tithi}
                activeIdx={activeTithiIdx}
                baseDate={baseDate}
                timeZone={timeZone}
                language={language}
                labelColorClass="text-saffron-deep"
                leadingGraphic={
                  activeTithi ? <TithiPhaseDisc tithiIndex={activeTithi.value.index} size={40} /> : null
                }
              />
            </div>
            <div className="sm:border-b sm:border-rule">
              <PanchangItem
                label={t.nakshatra[language]}
                spans={dayReport.panchang.nakshatra}
                activeIdx={activeNakshatraIdx}
                baseDate={baseDate}
                timeZone={timeZone}
                language={language}
                labelColorClass="text-calc"
              />
            </div>
            <div>
              <PanchangItem
                label={t.yoga[language]}
                spans={dayReport.panchang.yoga}
                activeIdx={activeYogaIdx}
                baseDate={baseDate}
                timeZone={timeZone}
                language={language}
                labelColorClass="text-trad"
              />
            </div>
            <div>
              <PanchangItem
                label={t.karana[language]}
                spans={dayReport.panchang.karana}
                activeIdx={activeKaranaIdx}
                baseDate={baseDate}
                timeZone={timeZone}
                language={language}
                labelColorClass="text-ink-muted"
              />
            </div>
          </div>

          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-8 pt-3 border-t border-rule">
            <div className="flex items-center gap-3">
              <GrahaGlyph graha="MOON" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-ink-muted">{t.moonSign[language]}</span>
                  <ClassificationBadge
                    classification={moonSpan?.classification ?? "CALCULATED"}
                    language={language}
                  />
                </div>
                <p className="text-[19px] font-semibold text-ink leading-tight">
                  {moonSpan?.value.label[language] ?? "—"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <GrahaGlyph graha="SUN" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-ink-muted">{t.sunSign[language]}</span>
                  <ClassificationBadge classification="CALCULATED" language={language} />
                </div>
                <p className="text-[19px] font-semibold text-ink leading-tight">
                  {dayReport.panchang.sunSign.label[language]}
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Time bands: the three kalams, then the clean windows between them */}
        <div className="lg:col-span-5 flex flex-col gap-5 lg:border-l lg:border-rule lg:pl-8">
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-ink">{t.kalamHeading[language]}</h2>
              <ClassificationBadge classification="TRADITIONAL_RULE" language={language} />
            </div>
            <div className="grid grid-cols-1 gap-2">
              {orderedKalams.map((kalam) => {
                const isActive = isInstantInSpan(refInstant, kalam.start, kalam.end);
                const tintCls =
                  kalam.kind === "RAHU_KALAM"
                    ? "bg-saffron-soft text-saffron-deep"
                    : kalam.kind === "YAMAGANDA"
                      ? "bg-trad-soft text-trad"
                      : "bg-calc-soft text-calc";
                return (
                  <div
                    key={kalam.kind}
                    className={`rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3 ${
                      isActive ? "bg-pop text-pop-ink ring-2 ring-saffron" : tintCls
                    }`}
                  >
                    <div className="flex flex-col">
                      <span className="text-[14px] font-semibold">
                        {UI_STRINGS.kalams[kalam.kind][language]}
                      </span>
                      {isActive && <span className="text-[12px] font-medium">{t.inBandNow[language]}</span>}
                    </div>
                    <span className="font-mono text-[18px] font-semibold tabular-nums text-ink">
                      {wallTime(kalam.start, timeZone)}–{wallTime(kalam.end, timeZone)}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-semibold text-ink">{t.cleanHeading[language]}</h2>
                <p className="text-[12px] text-ink-muted">{t.cleanHelp[language]}</p>
              </div>
              <ClassificationBadge classification="TRADITIONAL_RULE" language={language} />
            </div>
            <ul className="divide-y divide-rule rounded-2xl flow-surface">
              {dayReport.cleanWindows.map((w) => {
                const isActive = isInstantInSpan(refInstant, w.start, w.end);
                return (
                  <li
                    key={w.start}
                    className={`flex items-center justify-between gap-3 px-4 py-2.5 ${
                      isActive ? "bg-calc-soft rounded-2xl" : ""
                    }`}
                  >
                    <span className="font-mono text-[17px] font-semibold tabular-nums text-ink">
                      {wallTime(w.start, timeZone)}–{wallTime(w.end, timeZone)}
                    </span>
                    <span className="text-[13px] text-ink-muted tabular-nums">
                      {isActive ? (
                        <span className="font-semibold text-calc">{t.inBandNow[language]}</span>
                      ) : (
                        formatDuration(getMinutesBetween(w.start, w.end))
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
