import { useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  Pause,
  Play,
  RotateCcw,
  Sunrise,
  Sunset,
} from "lucide-react";
import type { Named, Span } from "@kaalora/engine/types";
import type { KaaloraState } from "../hooks/useKaalora";
import { UI_STRINGS } from "../i18n/strings";
import { wallTime } from "../time/zoned";
import { formatDuration, formatLocalDate, getMinutesBetween, isInstantInSpan } from "../utils/format";
import { ClassificationBadge } from "../components/ClassificationBadge";
import { DayHorizonDial } from "../components/DayHorizonDial";
import { DayScrubber } from "../components/DayScrubber";
import { GrahaGlyph } from "../components/GrahaGlyph";
import { PlaceSwitcher } from "../components/PlaceSwitcher";
import { TimeText } from "../components/TimeText";
import { TithiPhaseDisc } from "../components/TithiPhaseDisc";

interface TodayScreenProps {
  state: KaaloraState;
}

type MobileTodayView = "panchang" | "dial" | "kalams";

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
  const [mobileView, setMobileView] = useState<MobileTodayView>("panchang");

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
    isPlayingDay,
    togglePlayDay,
    setRefFromIso,
    activeHora,
    activeLagna,
    activeKalam,
    activeTithiIdx,
    activeNakshatraIdx,
    activeYogaIdx,
    activeKaranaIdx,
    activeMoonSignIdx,
    openCompare,
    openMorningCard,
  } = state;

  const t = UI_STRINGS.today;
  const c = UI_STRINGS.common;
  const ix = UI_STRINGS.interactive;
  const ex = UI_STRINGS.extras;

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

  const renderManualTimeBar = (compact?: boolean) => (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <input
          id={compact ? "ref-time-mobile" : "ref-time-desktop"}
          type="time"
          aria-label={ix.enterTime[language]}
          value={refClock}
          onChange={(e) => {
            if (e.target.value) setRefClock(e.target.value);
          }}
          className="min-h-[48px] rounded-full flow-surface px-4 text-[18px] font-semibold tabular-nums text-ink border-0 focus:ring-2 focus:ring-saffron"
        />

        <button
          type="button"
          onClick={togglePlayDay}
          aria-pressed={isPlayingDay}
          className={`flow-btn inline-flex min-h-[48px] items-center gap-2 rounded-full px-5 text-[14px] font-semibold whitespace-nowrap cursor-pointer ${
            isPlayingDay ? "bg-saffron text-accent-contrast" : "bg-pop text-pop-ink"
          }`}
        >
          {isPlayingDay ? <Pause className="h-4 w-4 shrink-0" /> : <Play className="h-4 w-4 shrink-0" />}
          <span>{isPlayingDay ? ix.pauseDay[language] : ix.playDay[language]}</span>
        </button>

        <button
          type="button"
          onClick={goToNow}
          className="flow-btn inline-flex min-h-[48px] items-center gap-1.5 rounded-full flow-surface px-4 text-[14px] font-semibold text-ink whitespace-nowrap cursor-pointer hover:bg-paper-soft/80"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{c.now[language]}</span>
        </button>
      </div>

      {!compact && (
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[13px]">
          {sunriseTime && (
            <button
              type="button"
              onClick={() => setRefFromIso(dayReport.sun.sunrise)}
              className="min-h-[40px] font-medium tabular-nums text-ink-muted hover:text-saffron underline-offset-4 hover:underline cursor-pointer"
            >
              {t.sunrise[language]} {sunriseTime}
            </button>
          )}
          <span aria-hidden="true" className="text-rule-strong">
            ·
          </span>
          {sunsetTime && (
            <button
              type="button"
              onClick={() => setRefFromIso(dayReport.sun.sunset)}
              className="min-h-[40px] font-medium tabular-nums text-ink-muted hover:text-saffron underline-offset-4 hover:underline cursor-pointer"
            >
              {t.sunset[language]} {sunsetTime}
            </button>
          )}
          <span aria-hidden="true" className="text-rule-strong">
            ·
          </span>
          <button
            type="button"
            onClick={() => setRefIsNextDay((v) => !v)}
            aria-pressed={refIsNextDay}
            className={`min-h-[40px] font-medium cursor-pointer transition-colors ${
              refIsNextDay
                ? "text-trad font-semibold underline underline-offset-4"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {t.afterMidnightToggle[language]}
          </button>
        </div>
      )}

      {!isRefInDay && (
        <p className="rounded-full bg-saffron-soft px-4 py-1.5 text-center text-[13px] font-medium text-saffron-deep">
          {t.refTimeOutOfRange[language]}
        </p>
      )}
    </div>
  );

  const renderKalams = () => {
    return (
      <div className="space-y-2.5 pt-3 border-t border-rule">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[14px] font-semibold text-ink">{t.kalamHeading[language]}</h2>
          <span className="text-[12px] text-ink-muted">{ix.tapToJump[language]}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {orderedKalams.map((kalam) => {
            const isActive = isInstantInSpan(refInstant, kalam.start, kalam.end);
            const tintCls =
              kalam.kind === "RAHU_KALAM"
                ? "bg-saffron-soft text-saffron-deep"
                : kalam.kind === "YAMAGANDA"
                  ? "bg-trad-soft text-trad"
                  : "bg-calc-soft text-calc";
            return (
              <button
                key={kalam.kind}
                type="button"
                onClick={() => setRefFromIso(kalam.start)}
                aria-pressed={isActive}
                className={`flow-btn rounded-2xl px-4 py-3 text-left cursor-pointer flex flex-col gap-1 ${
                  isActive ? "bg-pop text-pop-ink ring-2 ring-saffron" : tintCls
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[13px] font-semibold">
                  <span>{UI_STRINGS.kalams[kalam.kind][language]}</span>
                  <span className="font-mono text-[11px] opacity-80">
                    {isActive ? t.inBandNow[language] : `${kalam.segment}/8`}
                  </span>
                </div>
                <div className="font-mono text-[18px] font-semibold tabular-nums text-ink">
                  {wallTime(kalam.start, timeZone)}–{wallTime(kalam.end, timeZone)}
                </div>
                <div className="mt-0.5">
                  <ClassificationBadge classification={kalam.classification} language={language} />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-4 lg:gap-5">
      {/* Open unboxed editorial header */}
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

        <div className="flex flex-wrap items-center gap-2">
          <PlaceSwitcher places={places} activePlace={placeId} onChange={setPlaceId} language={language} />
          <button
            type="button"
            onClick={openCompare}
            className="flow-btn min-h-[44px] inline-flex items-center gap-1.5 rounded-full flow-tint px-4 text-[13px] font-semibold text-ink hover:bg-paper-soft whitespace-nowrap cursor-pointer"
          >
            <ArrowLeftRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{ex.compareBtn[language]}</span>
          </button>
          <button
            type="button"
            onClick={openMorningCard}
            className="flow-btn min-h-[44px] inline-flex items-center gap-1.5 rounded-full bg-saffron px-4 text-[13px] font-semibold text-accent-contrast hover:bg-saffron-deep whitespace-nowrap cursor-pointer"
          >
            <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{ex.morningCardBtn[language]}</span>
          </button>
        </div>
      </section>

      {/* Mobile scrubber + manual time + open underline tabs */}
      <div className="lg:hidden space-y-3 shrink-0">
        <div className="space-y-2.5">
          <DayScrubber
            dayReport={dayReport}
            refInstant={refInstant}
            timeZone={timeZone}
            language={language}
            onChangeInstant={setRefFromIso}
          />
          {renderManualTimeBar(true)}
        </div>

        <div
          role="tablist"
          aria-label={t.panchangHeading[language]}
          className="grid grid-cols-3 gap-1 rounded-full flow-tint p-1"
        >
          {(
            [
              { id: "panchang", label: ix.tabPanchang[language] },
              { id: "dial", label: ix.tabDial[language] },
              { id: "kalams", label: ix.tabKalams[language] },
            ] as const
          ).map((tab) => {
            const active = mobileView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobileView(tab.id)}
                className={`flow-btn min-h-[44px] rounded-full px-2 text-[13px] font-semibold whitespace-nowrap cursor-pointer ${
                  active ? "bg-saffron text-accent-contrast" : "text-ink-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Freeflow Two-Column Open Composition */}
      <div className="flex-1 min-h-0 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-10 lg:items-center">
        {/* Left Hero: Dial floating openly on the ambient canvas */}
        <section
          className={`${
            mobileView === "dial" ? "flex" : "hidden"
          } lg:flex lg:col-span-5 flex-col items-center justify-center gap-4`}
        >
          <div className="flex items-center gap-2.5">
            <span className="font-display text-[17px] font-semibold text-ink">
              {ix.tabDial[language]} · {UI_STRINGS.places[placeId][language]}
            </span>
            <ClassificationBadge classification="TRADITIONAL_RULE" language={language} />
          </div>

          <DayHorizonDial
            dayReport={dayReport}
            refInstant={refInstant}
            activeHora={activeHora}
            activeLagna={activeLagna}
            activeKalam={activeKalam}
            timeZone={timeZone}
            language={language}
            onChangeInstant={setRefFromIso}
          />

          <div className="w-full pt-1">{renderManualTimeBar(false)}</div>
        </section>

        {/* Right Editorial Flow: Open hairline-divided Panchang readings + Kalams */}
        <div
          className={`${
            mobileView === "dial" ? "hidden" : "flex"
          } lg:flex lg:col-span-7 flex-col justify-between gap-4`}
        >
          {/* 2x2 Open Panchang Readings */}
          <div
            className={`${
              mobileView === "panchang" ? "grid" : "hidden"
            } lg:grid grid-cols-1 sm:grid-cols-2 sm:gap-x-8 divide-y divide-rule sm:divide-y-0`}
          >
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

          {/* Open Solar & Lunar Signs line */}
          <section
            className={`${
              mobileView === "panchang" ? "grid" : "hidden"
            } lg:grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-8 pt-3 border-t border-rule`}
          >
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

          {/* Kalams OR Clean Daytime Windows */}
          <section className={`${mobileView === "kalams" ? "block" : "hidden"} lg:block`}>
            {renderKalams()}
          </section>
        </div>
      </div>
    </div>
  );
}
