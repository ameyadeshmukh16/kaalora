import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import type { GrahaId, Hora, LagnaHour } from "@kaalora/engine/types";
import type { KaaloraState } from "../hooks/useKaalora";
import { UI_STRINGS } from "../i18n/strings";
import {
  activeSpanIndex,
  formatDegreeMinute,
  formatDuration,
  formatHouse,
  getSpanDurationMinutes,
  getSpanFraction,
  isInstantInSpan,
} from "../utils/format";
import { LotusDivider } from "../components/Ornaments";
import { ClassificationBadge } from "../components/ClassificationBadge";
import { DayScrubber } from "../components/DayScrubber";
import { GrahaGlyph } from "../components/GrahaGlyph";
import { HourAnalysis } from "../components/HourAnalysis";
import { PlaceSelect } from "../components/PlaceSelect";
import { TimeText } from "../components/TimeText";

interface HoraLagnaScreenProps {
  state: KaaloraState;
}

type HoraPeriodTab = "DAY" | "NIGHT";
type MobileTab = "DAY" | "NIGHT" | "LAGNA";

export function HoraLagnaScreen({ state }: HoraLagnaScreenProps) {
  const {
    placeId,
    setPlaceId,
    language,
    dayReport,
    baseDate,
    timeZone,
    refInstant,
    setRefFromIso,
    activeHora,
    activeLagna,
  } = state;

  const [desktopPeriod, setDesktopPeriod] = useState<HoraPeriodTab>(
    activeHora?.period === "NIGHT" ? "NIGHT" : "DAY",
  );
  const [mobileTab, setMobileTab] = useState<MobileTab>(activeHora?.period === "NIGHT" ? "NIGHT" : "DAY");

  const hStr = UI_STRINGS.horaScreen;
  const c = UI_STRINGS.common;
  const ix = UI_STRINGS.interactive;

  const dayHoras = dayReport.horas.filter((h) => h.period === "DAY");
  const nightHoras = dayReport.horas.filter((h) => h.period === "NIGHT");

  const activeHoraPct = activeHora
    ? Math.round(getSpanFraction(refInstant, activeHora.start, activeHora.end) * 100)
    : 0;
  const activeLagnaPct = activeLagna
    ? Math.round(getSpanFraction(refInstant, activeLagna.start, activeLagna.end) * 100)
    : 0;

  const renderHoraGrid = (items: Hora[]) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
      {items.map((hora) => {
        const active = isInstantInSpan(refInstant, hora.start, hora.end);
        const duration = getSpanDurationMinutes(hora.start, hora.end);
        return (
          <button
            key={hora.number}
            type="button"
            onClick={() => setRefFromIso(hora.start)}
            aria-pressed={active}
            className={`flow-btn min-h-[84px] rounded-2xl px-3.5 py-2.5 text-left cursor-pointer flex flex-col justify-between gap-1 ${
              active ? "bg-pop text-pop-ink ring-2 ring-saffron" : "flow-surface hover:bg-paper-soft/80"
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span
                className={`font-mono text-[12px] font-medium tabular-nums ${
                  active ? "text-saffron-deep font-semibold" : "text-ink-faint"
                }`}
              >
                {String(hora.number).padStart(2, "0")}
              </span>
              <span className="text-[11px] text-ink-muted tabular-nums">
                {active ? (
                  <span className="font-semibold text-saffron-deep">{c.current[language]}</span>
                ) : (
                  `${duration}m`
                )}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <GrahaGlyph graha={hora.lord} size="sm" />
              <p className="text-[17px] font-semibold text-ink leading-tight truncate">
                {UI_STRINGS.grahas[hora.lord][language]}
              </p>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-1 tabular-nums">
              <TimeText
                iso={hora.start}
                baseDate={baseDate}
                timeZone={timeZone}
                language={language}
                sizeClass="text-[14px] font-medium text-ink"
                noteClass="text-[10px] text-ink-muted"
              />
              <span className="text-ink-faint text-[12px]" aria-hidden="true">
                –
              </span>
              <TimeText
                iso={hora.end}
                baseDate={baseDate}
                timeZone={timeZone}
                language={language}
                sizeClass="text-[14px] font-medium text-ink"
                noteClass="text-[10px] text-ink-muted"
              />
            </div>
          </button>
        );
      })}
    </div>
  );

  const renderLagnaList = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 sm:gap-x-6 divide-y divide-rule sm:divide-y-0">
      {dayReport.lagnaSpans.map((span, idx) => {
        const active = isInstantInSpan(refInstant, span.start, span.end);
        const duration = getSpanDurationMinutes(span.start, span.end);
        const handleSelect = () => {
          const startMs = Date.parse(span.start);
          const sunriseMs = dayReport.sun.sunrise ? Date.parse(dayReport.sun.sunrise) : startMs;
          setRefFromIso(startMs < sunriseMs && dayReport.sun.sunrise ? dayReport.sun.sunrise : span.start);
        };

        return (
          <button
            key={`${span.sign.id}-${idx}`}
            type="button"
            onClick={handleSelect}
            aria-pressed={active}
            className={`flow-btn min-h-[58px] px-3 py-2 text-left cursor-pointer flex flex-col justify-between gap-0.5 rounded-xl sm:border-b sm:border-rule ${
              active ? "bg-calc-soft text-ink" : "hover:bg-paper-soft/55"
            }`}
          >
            <div className="flex items-baseline justify-between gap-2">
              <span
                className={`text-[16px] font-semibold leading-tight truncate ${active ? "text-calc" : "text-ink"}`}
              >
                {span.sign.label[language]}
              </span>
              <span className="text-[11px] font-medium text-ink-muted shrink-0 tabular-nums">
                {active ? (
                  <span className="font-semibold text-calc">{c.current[language]}</span>
                ) : (
                  formatDuration(duration)
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-[12px]">
              <span className="text-ink-muted">{UI_STRINGS.grahas[span.lord][language]}</span>
              <span className="inline-flex flex-wrap items-baseline gap-x-1 tabular-nums">
                <TimeText
                  iso={span.start}
                  baseDate={baseDate}
                  timeZone={timeZone}
                  language={language}
                  showPrevDay
                  sizeClass="text-[13px] font-medium text-ink"
                  noteClass="text-[10px] text-ink-muted"
                />
                <span className="text-ink-faint" aria-hidden="true">
                  –
                </span>
                <TimeText
                  iso={span.end}
                  baseDate={baseDate}
                  timeZone={timeZone}
                  language={language}
                  sizeClass="text-[13px] font-medium text-ink"
                  noteClass="text-[10px] text-ink-muted"
                />
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );

  // Each row holds from its hour until the next row (the last until the next sunrise).
  const lagnaHourSpans = dayReport.lagnaHours.map((row, i) => ({
    start: row.at,
    end: dayReport.lagnaHours[i + 1]?.at ?? dayReport.sun.nextSunrise ?? row.at,
  }));
  const activeLagnaHour = activeSpanIndex(lagnaHourSpans, refInstant);

  const grahaName = (g: GrahaId): string => UI_STRINGS.grahas[g][language];
  const positionOf = (row: LagnaHour, g: GrahaId) => row.grahas.find((x) => x.graha === g);
  const signDegree = (row: LagnaHour, g: GrahaId, withNakshatra = false) => {
    const p = positionOf(row, g);
    if (!p) return null;
    return (
      <>
        <span className="text-ink">{p.sign.label[language]}</span>{" "}
        <span className="font-mono text-[11px] text-ink-muted whitespace-nowrap">
          {formatDegreeMinute(p.degreeInSign)}
          {p.motion === "RETROGRADE" ? ` ${UI_STRINGS.common.retrogradeShort[language]}` : ""}
        </span>
        {withNakshatra && (
          <span className="block text-[11px] text-ink-muted">
            {p.nakshatra.label[language]} · {UI_STRINGS.anyTime.colPada[language]} {p.pada}
          </span>
        )}
      </>
    );
  };
  const grahaList = (grahas: GrahaId[]) =>
    grahas.length === 0 ? (
      <span className="text-ink-faint">—</span>
    ) : (
      <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
        {grahas.map((g) => (
          <span key={g} className="inline-flex items-center gap-1 text-ink">
            <GrahaGlyph graha={g} size="sm" />
            {grahaName(g)}
          </span>
        ))}
      </span>
    );
  const selectedHour = dayReport.lagnaHours[activeLagnaHour >= 0 ? activeLagnaHour : 0];

  const th = "px-3 py-2 font-semibold";
  const renderLagnaHours = () => (
    <div className="overflow-x-auto rounded-xl border border-rule bg-paper-card">
      <table className="w-full text-left text-[13px] tabular-nums">
        <thead className="bg-paper-soft text-[11px] uppercase tracking-wide text-ink-muted">
          <tr>
            <th scope="col" className={th}>
              {hStr.colTime[language]}
            </th>
            <th scope="col" className={th}>
              {hStr.colLagna[language]}
            </th>
            <th scope="col" className={`hidden lg:table-cell ${th}`}>
              {hStr.colLagnesh[language]}
            </th>
            <th scope="col" className={`hidden lg:table-cell ${th}`}>
              {grahaName("MOON")}
            </th>
            <th scope="col" className={`hidden lg:table-cell ${th}`}>
              {grahaName("JUPITER")}
            </th>
            <th scope="col" className={`hidden lg:table-cell ${th}`}>
              {grahaName("SATURN")}
            </th>
            <th scope="col" className={`hidden lg:table-cell ${th}`}>
              {grahaName("MARS")}
            </th>
            <th scope="col" className={`hidden lg:table-cell ${th}`}>
              {hStr.colGrahasInLagna[language]}
            </th>
            <th scope="col" className={`hidden lg:table-cell ${th}`}>
              {hStr.colLagnaDrishti[language]}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {dayReport.lagnaHours.map((row, idx) => {
            const active = idx === activeLagnaHour;
            return (
              <tr
                key={row.at}
                onClick={() => setRefFromIso(row.at)}
                aria-current={active ? "time" : undefined}
                className={`cursor-pointer align-top ${active ? "bg-calc-soft" : "hover:bg-paper-soft/55"}`}
              >
                <td className="px-3 py-1.5 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setRefFromIso(row.at);
                    }}
                    className="cursor-pointer text-left"
                  >
                    <TimeText
                      iso={row.at}
                      baseDate={baseDate}
                      timeZone={timeZone}
                      language={language}
                      sizeClass={`text-[13px] font-medium ${active ? "text-calc" : "text-ink"}`}
                      noteClass="text-[10px] text-ink-muted"
                    />
                  </button>
                </td>
                <td className="px-3 py-1.5">
                  <span className={`font-semibold ${active ? "text-calc" : "text-ink"}`}>
                    {row.lagna.sign.label[language]}
                  </span>{" "}
                  <span className="font-mono text-[11px] text-ink-muted whitespace-nowrap">
                    {formatDegreeMinute(row.lagna.degreeInSign)}
                  </span>
                  {/* Phones and tablets: the other columns as lines under the Lagna */}
                  <span className="lg:hidden block text-[12px] text-ink-muted">
                    {grahaName(row.lagna.lord)} · {formatHouse(row.lagneshHouse, language)}
                    {row.grahasInLagna.length > 0 && (
                      <>
                        {` · ${hStr.inLagna[language]}: `}
                        <span className="text-ink">{row.grahasInLagna.map(grahaName).join(", ")}</span>
                      </>
                    )}
                  </span>
                  <span className="lg:hidden block text-[12px] text-ink-muted">
                    {grahaName("MOON")}: {positionOf(row, "MOON")?.sign.label[language]}{" "}
                    {formatDegreeMinute(positionOf(row, "MOON")?.degreeInSign ?? 0)} ·{" "}
                    {positionOf(row, "MOON")?.nakshatra.label[language]}{" "}
                    {UI_STRINGS.anyTime.colPada[language]} {positionOf(row, "MOON")?.pada}
                  </span>
                  <span className="lg:hidden block text-[12px] text-ink-muted">
                    {(["JUPITER", "SATURN", "MARS"] as const)
                      .map((g) => {
                        const p = positionOf(row, g);
                        return p
                          ? `${grahaName(g)} ${p.sign.label[language]} ${formatDegreeMinute(p.degreeInSign)}`
                          : "";
                      })
                      .join(" · ")}
                  </span>
                  {row.lagnaDrishti.length > 0 && (
                    <span className="lg:hidden block text-[12px] text-ink-muted">
                      {hStr.colLagnaDrishti[language]}:{" "}
                      <span className="text-ink">{row.lagnaDrishti.map(grahaName).join(", ")}</span>
                    </span>
                  )}
                </td>
                <td className="hidden lg:table-cell px-3 py-1.5 whitespace-nowrap">
                  <span className="text-ink">{grahaName(row.lagna.lord)}</span>
                  <span className="block text-[11px] text-ink-muted">
                    {formatHouse(row.lagneshHouse, language)}
                  </span>
                </td>
                <td className="hidden lg:table-cell px-3 py-1.5">{signDegree(row, "MOON", true)}</td>
                <td className="hidden lg:table-cell px-3 py-1.5">{signDegree(row, "JUPITER")}</td>
                <td className="hidden lg:table-cell px-3 py-1.5">{signDegree(row, "SATURN")}</td>
                <td className="hidden lg:table-cell px-3 py-1.5">{signDegree(row, "MARS")}</td>
                <td className="hidden lg:table-cell px-3 py-1.5">{grahaList(row.grahasInLagna)}</td>
                <td className="hidden lg:table-cell px-3 py-1.5">{grahaList(row.lagnaDrishti)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-4 lg:gap-5">
      {/* Open unboxed header */}
      <section className="shrink-0 flex flex-col gap-2.5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-[28px] sm:text-[32px] font-semibold leading-none text-ink">
            {hStr.heading[language]}
          </h1>
          <p className="mt-1 text-[14px] text-ink-muted">{ix.tapToJump[language]}</p>
        </div>

        <div className="w-full sm:w-auto sm:min-w-[400px]">
          <PlaceSelect activePlace={placeId} onChange={setPlaceId} language={language} fullWidth />
        </div>
      </section>

      <LotusDivider />

      {/* Open live Hora & Lagna spotlight + scrubber */}
      <section className="shrink-0 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center pb-3 border-b border-rule">
        {/* Active Hora */}
        <div className="lg:col-span-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-trad">{ix.activeHora[language]}</span>
            <ClassificationBadge classification="TRADITIONAL_RULE" language={language} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[20px] font-semibold text-ink">
              {activeHora && <GrahaGlyph graha={activeHora.lord} size="sm" />}
              <span>{activeHora ? UI_STRINGS.grahas[activeHora.lord][language] : "—"}</span>
            </span>
            {activeHora && (
              <span className="font-mono text-[12px] font-medium text-ink-muted tabular-nums">
                #{activeHora.number} · {activeHoraPct}%
              </span>
            )}
          </div>
          <div className="h-1.5 w-full rounded-full bg-trad-soft overflow-hidden">
            <div
              className="h-full rounded-full bg-trad transition-[width] duration-150"
              style={{ width: `${activeHoraPct}%` }}
            />
          </div>
        </div>

        {/* Active Lagna */}
        <div className="lg:col-span-4 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-calc">{ix.activeLagna[language]}</span>
            <ClassificationBadge classification="CALCULATED" language={language} />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[20px] font-semibold text-ink truncate">
              {activeLagna ? activeLagna.sign.label[language] : "—"}
            </span>
            {activeLagna && (
              <span className="text-[12px] font-medium text-ink-muted whitespace-nowrap tabular-nums">
                {UI_STRINGS.grahas[activeLagna.lord][language]} · {activeLagnaPct}%
              </span>
            )}
          </div>
          <div className="h-1.5 w-full rounded-full bg-calc-soft overflow-hidden">
            <div
              className="h-full rounded-full bg-calc transition-[width] duration-150"
              style={{ width: `${activeLagnaPct}%` }}
            />
          </div>
        </div>

        {/* Inline Day Scrubber */}
        <div className="lg:col-span-5">
          <DayScrubber
            dayReport={dayReport}
            refInstant={refInstant}
            timeZone={timeZone}
            language={language}
            onChangeInstant={setRefFromIso}
          />
        </div>
      </section>

      {/* Mobile 3-way sub-tabs */}
      <div
        role="tablist"
        aria-label={hStr.heading[language]}
        className="lg:hidden shrink-0 grid grid-cols-3 gap-1 rounded-full flow-tint p-1"
      >
        {(
          [
            { id: "DAY", label: ix.tabDayHoras[language] },
            { id: "NIGHT", label: ix.tabNightHoras[language] },
            { id: "LAGNA", label: ix.tabLagna[language] },
          ] as const
        ).map((tab) => {
          const active = mobileTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMobileTab(tab.id)}
              className={`flow-btn min-h-[44px] rounded-full px-2 text-[14px] font-semibold whitespace-nowrap cursor-pointer ${
                active ? "bg-saffron text-accent-contrast" : "text-ink-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Freeflow Desktop 2-column layout */}
      <div className="shrink-0 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 lg:items-start">
        {/* Horas Grid */}
        <section className={`${mobileTab === "LAGNA" ? "hidden" : "block"} lg:block lg:col-span-6 space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="hidden lg:inline-flex rounded-full flow-tint p-1">
              {(["DAY", "NIGHT"] as const).map((period) => {
                const active = desktopPeriod === period;
                return (
                  <button
                    key={period}
                    type="button"
                    onClick={() => setDesktopPeriod(period)}
                    aria-pressed={active}
                    className={`flow-btn min-h-[44px] inline-flex items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold whitespace-nowrap cursor-pointer ${
                      active ? "bg-trad text-accent-contrast" : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {period === "DAY" ? (
                      <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    {period === "DAY" ? ix.tabDayHoras[language] : ix.tabNightHoras[language]}
                  </button>
                );
              })}
            </div>
            <h2 className="lg:hidden text-[15px] font-semibold text-ink">
              {mobileTab === "NIGHT" ? hStr.nightHoras[language] : hStr.dayHoras[language]}
            </h2>
            <ClassificationBadge classification="TRADITIONAL_RULE" language={language} />
          </div>

          <div className="hidden lg:block">
            {renderHoraGrid(desktopPeriod === "DAY" ? dayHoras : nightHoras)}
          </div>
          <div className="lg:hidden">{renderHoraGrid(mobileTab === "NIGHT" ? nightHoras : dayHoras)}</div>
        </section>

        {/* Lagna Open List */}
        <section className={`${mobileTab === "LAGNA" ? "block" : "hidden"} lg:block lg:col-span-6 space-y-2`}>
          <div className="flex flex-wrap items-center justify-between gap-2 min-h-[44px]">
            <h2 className="text-[17px] font-semibold text-ink">{hStr.lagnaHeading[language]}</h2>
            <ClassificationBadge classification="CALCULATED" language={language} />
          </div>

          {renderLagnaList()}
        </section>
      </div>

      {/* Hourly Lagna table with the hour analysis (engine: DayReport.lagnaHours, R2.5) */}
      <section className={`${mobileTab === "LAGNA" ? "block" : "hidden"} lg:block space-y-2`}>
        <div className="flex flex-wrap items-center justify-between gap-2 min-h-[44px]">
          <div>
            <h2 className="text-[17px] font-semibold text-ink">{hStr.lagnaHoursHeading[language]}</h2>
            <p className="text-[12px] text-ink-muted">{hStr.lagnaHoursHelp[language]}</p>
          </div>
          <ClassificationBadge classification="CALCULATED" language={language} />
        </div>
        {selectedHour && (
          <HourAnalysis row={selectedHour} baseDate={baseDate} timeZone={timeZone} language={language} />
        )}
        {renderLagnaHours()}
      </section>
    </div>
  );
}
