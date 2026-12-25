import { useState } from "react";
import { Info } from "lucide-react";
import type { GrahaId, MomentReport } from "@kaalora/engine/types";
import type { KaaloraState } from "../hooks/useKaalora";
import { UI_STRINGS } from "../i18n/strings";
import { formatDegreeMinute, formatLocalDate } from "../utils/format";
import { ClassificationBadge } from "../components/ClassificationBadge";
import { EphemerisRuler } from "../components/EphemerisRuler";
import { GrahaGlyph } from "../components/GrahaGlyph";
import { PlaceSwitcher } from "../components/PlaceSwitcher";
import { TimeText } from "../components/TimeText";

interface AnyTimeScreenProps {
  state: KaaloraState;
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

export function AnyTimeScreen({ state }: AnyTimeScreenProps) {
  const {
    places,
    placeId,
    setPlaceId,
    language,
    timeZone,
    momentReport,
    momentError,
    anyDate,
    setAnyDate,
    anyHour,
    setAnyHour,
    anyMinute,
    setAnyMinute,
    anyTimeFormatted,
    resetAnyTime,
  } = state;

  const a = UI_STRINGS.anyTime;
  const c = UI_STRINGS.common;

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-4">
      {/* Open unboxed control bar */}
      <section className="shrink-0 pb-3 border-b border-rule">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-3">
            <h1 className="font-display text-[28px] sm:text-[32px] font-semibold leading-none text-ink">
              {a.heading[language]}
            </h1>
            <p className="mt-1 text-[12px] text-ink-muted tabular-nums">
              {formatLocalDate(anyDate, language)}, {anyTimeFormatted} · {c.timeZoneNote[language]} {timeZone}
            </p>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="any-date" className="block text-[12px] font-medium text-ink-muted mb-1">
              {c.date[language]}
            </label>
            <input
              id="any-date"
              type="date"
              value={anyDate}
              onChange={(e) => setAnyDate(e.target.value)}
              className="w-full min-h-[46px] rounded-full flow-surface px-4 text-[15px] font-medium tabular-nums text-ink border-0 focus:ring-2 focus:ring-saffron"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 lg:col-span-3">
            <div>
              <label htmlFor="any-hour" className="block text-[12px] font-medium text-ink-muted mb-1">
                {a.hourLabel[language]}
              </label>
              <select
                id="any-hour"
                value={anyHour}
                onChange={(e) => setAnyHour(e.target.value)}
                className="w-full min-h-[46px] rounded-full flow-surface px-4 text-[15px] font-medium tabular-nums text-ink border-0 focus:ring-2 focus:ring-saffron"
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="any-minute" className="block text-[12px] font-medium text-ink-muted mb-1">
                {a.minuteLabel[language]}
              </label>
              <select
                id="any-minute"
                value={anyMinute}
                onChange={(e) => setAnyMinute(e.target.value)}
                className="w-full min-h-[46px] rounded-full flow-surface px-4 text-[15px] font-medium tabular-nums text-ink border-0 focus:ring-2 focus:ring-saffron"
              >
                {MINUTES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="lg:col-span-3">
            <PlaceSwitcher
              places={places}
              activePlace={placeId}
              onChange={setPlaceId}
              language={language}
              fullWidth
            />
          </div>
        </div>

        {/* A wall time in a DST gap or overlap is rejected by the engine, not guessed */}
        {momentError && (
          <div
            role="status"
            className="mt-3 rounded-2xl bg-saffron-soft px-4 py-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2">
              <Info className="h-4 w-4 text-saffron shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[13px] text-ink leading-snug">
                <strong className="text-saffron-deep">{a.invalidTimeTitle[language]}:</strong>{" "}
                {a.invalidTimeBody[language]}
              </p>
            </div>
            <button
              type="button"
              onClick={resetAnyTime}
              className="flow-btn min-h-[44px] px-4 rounded-full bg-saffron text-[13px] font-semibold text-accent-contrast hover:bg-saffron-deep whitespace-nowrap cursor-pointer shrink-0"
            >
              {a.returnToNow[language]}
            </button>
          </div>
        )}
      </section>

      {momentReport && (
        <MomentView report={momentReport} anyDate={anyDate} timeZone={timeZone} language={language} />
      )}
    </div>
  );
}

interface MomentViewProps {
  report: MomentReport;
  anyDate: string;
  timeZone: string;
  language: KaaloraState["language"];
}

/** The engine's MomentReport for the entered wall time. */
function MomentView({ report: momentReport, anyDate, timeZone, language }: MomentViewProps) {
  const [selectedMarker, setSelectedMarker] = useState<GrahaId | "LAGNA">("MOON");
  const [mobilePanel, setMobilePanel] = useState<"summary" | "grahas">("summary");
  const a = UI_STRINGS.anyTime;
  const c = UI_STRINGS.common;
  const t = UI_STRINGS.today;
  // Times are shown relative to the entered date; a Hora that began the day before says so.
  const baseDate = anyDate;
  const summaryItems = [
    {
      label: a.horaLabel[language],
      value: `${UI_STRINGS.grahas[momentReport.hora.lord][language]}`,
      sub: (
        <span className="inline-flex flex-wrap items-baseline gap-x-1 text-[13px] text-ink-muted tabular-nums">
          <span>#{momentReport.hora.number} ·</span>
          <TimeText
            iso={momentReport.hora.start}
            baseDate={baseDate}
            timeZone={timeZone}
            language={language}
            showPrevDay
            sizeClass="text-[13px] font-medium text-ink"
          />
          <span aria-hidden="true">–</span>
          <TimeText
            iso={momentReport.hora.end}
            baseDate={baseDate}
            timeZone={timeZone}
            language={language}
            sizeClass="text-[13px] font-medium text-ink"
          />
        </span>
      ),
      classification: momentReport.hora.classification,
      onClick: undefined,
    },
    {
      label: a.lagnaLabel[language],
      value: momentReport.lagna.sign.label[language],
      sub: (
        <span className="text-[13px] text-ink-muted tabular-nums">
          {formatDegreeMinute(momentReport.lagna.degreeInSign)} ·{" "}
          {UI_STRINGS.grahas[momentReport.lagna.lord][language]}
        </span>
      ),
      classification: "CALCULATED" as const,
      onClick: () => setSelectedMarker("LAGNA"),
    },
    {
      label: t.tithi[language],
      value: momentReport.tithi.label[language],
      classification: "CALCULATED" as const,
    },
    {
      label: t.nakshatra[language],
      value: momentReport.nakshatra.label[language],
      classification: "CALCULATED" as const,
    },
    {
      label: t.yoga[language],
      value: momentReport.yoga.label[language],
      classification: "CALCULATED" as const,
    },
    {
      label: t.karana[language],
      value: momentReport.karana.label[language],
      classification: "CALCULATED" as const,
    },
    {
      label: t.moonSign[language],
      value: momentReport.moonSign.label[language],
      classification: "CALCULATED" as const,
      onClick: () => setSelectedMarker("MOON"),
    },
  ];

  const renderMotion = (motion: "DIRECT" | "RETROGRADE" | "STATIONARY") => {
    if (motion === "RETROGRADE") {
      return (
        <span className="inline-flex items-center gap-1 font-semibold text-saffron">
          <span className="font-mono text-[11px] bg-saffron-soft rounded-full px-1.5 py-0.5 leading-tight">
            {c.retrogradeShort[language]}
          </span>
          <span className="text-[13px]">{c.retrograde[language]}</span>
        </span>
      );
    }
    if (motion === "STATIONARY") {
      return <span className="text-[13px] text-ink-muted">{c.stationary[language]}</span>;
    }
    return <span className="text-[13px] text-ink-muted">{c.direct[language]}</span>;
  };

  return (
    <>
      {/* Interactive 0°-360° Sidereal Longitude Ephemeris Ruler */}
      <section className="shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <h2 className="text-[13px] font-semibold text-ink">{a.rulerHeading[language]}</h2>
          <span className="text-[12px] text-ink-muted hidden sm:inline">{a.rulerHint[language]}</span>
        </div>
        <EphemerisRuler
          momentReport={momentReport}
          selectedGraha={selectedMarker}
          onSelect={setSelectedMarker}
          language={language}
        />
      </section>

      {/* Mobile switcher: Summary | 9 Grahas */}
      <div role="tablist" className="lg:hidden shrink-0 grid grid-cols-2 gap-1 rounded-full flow-tint p-1">
        {(
          [
            { id: "summary", label: a.viewSummary[language] },
            { id: "grahas", label: a.viewGrahas[language] },
          ] as const
        ).map((tab) => {
          const active = mobilePanel === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMobilePanel(tab.id)}
              className={`flow-btn min-h-[44px] rounded-full px-3 text-[14px] font-semibold whitespace-nowrap cursor-pointer ${
                active ? "bg-saffron text-accent-contrast" : "text-ink-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Freeflow Two-Column Deck: Open Summary + 9 Grahas Table */}
      <div className="flex-1 min-h-0 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 lg:items-start">
        {/* Moment Summary (hairline-divided, zero boxes) */}
        <section
          className={`${
            mobilePanel === "summary" ? "grid" : "hidden"
          } lg:grid lg:col-span-5 grid-cols-1 sm:grid-cols-2 sm:gap-x-6 divide-y divide-rule sm:divide-y-0`}
        >
          {summaryItems.map((item, i) => {
            const isSpan2 = i === 0 || i === 1;
            const cls = `py-2.5 text-left sm:border-b sm:border-rule ${
              isSpan2 ? "sm:col-span-2" : ""
            } ${item.onClick ? "flow-btn rounded-xl hover:bg-saffron-soft/60 px-2 -mx-2 cursor-pointer" : ""}`;

            const inner = (
              <>
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className="text-[12px] font-semibold text-ink-muted">{item.label}</span>
                  <ClassificationBadge classification={item.classification} language={language} />
                </div>
                <p className="font-display text-[19px] font-semibold text-ink leading-tight">{item.value}</p>
                {item.sub && <div className="mt-0.5">{item.sub}</div>}
              </>
            );

            return item.onClick ? (
              <button key={item.label} type="button" onClick={item.onClick} className={cls}>
                {inner}
              </button>
            ) : (
              <div key={item.label} className={cls}>
                {inner}
              </div>
            );
          })}
        </section>

        {/* 9 Grahas Open Ledger */}
        <section
          className={`${
            mobilePanel === "grahas" ? "block" : "hidden"
          } lg:block lg:col-span-7 overflow-hidden`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <h2 className="text-[16px] font-semibold text-ink">{a.grahaTableHeading[language]}</h2>
            <ClassificationBadge classification="CALCULATED" language={language} />
          </div>

          {/* Mobile compact list */}
          <div className="divide-y divide-rule sm:hidden">
            {momentReport.grahas.map((g) => {
              const isSel = selectedMarker === g.graha;
              return (
                <button
                  key={g.graha}
                  type="button"
                  onClick={() => setSelectedMarker(g.graha)}
                  className={`w-full py-2.5 px-2.5 text-left rounded-xl transition-colors cursor-pointer ${
                    isSel ? "bg-saffron-soft" : ""
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <GrahaGlyph graha={g.graha} size="sm" />
                      <span className="text-[18px] font-semibold text-ink">
                        {UI_STRINGS.grahas[g.graha][language]}
                      </span>
                      {g.motion === "RETROGRADE" && renderMotion(g.motion)}
                    </div>
                    <span className="text-[18px] font-semibold tabular-nums text-ink">
                      {formatDegreeMinute(g.degreeInSign)}
                    </span>
                  </div>
                  <div className="text-[14px] text-ink-muted">
                    {g.sign.label[language]} · {g.nakshatra.label[language]} ({a.colPada[language]} {g.pada})
                  </div>
                </button>
              );
            })}
          </div>

          {/* Desktop open table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-rule-strong text-[12px] font-medium text-ink-muted">
                  <th scope="col" className="py-2 pr-2">
                    {a.colGraha[language]}
                  </th>
                  <th scope="col" className="py-2 px-2">
                    {a.colSign[language]}
                  </th>
                  <th scope="col" className="py-2 px-2 text-right whitespace-nowrap">
                    {a.colDegree[language]}
                  </th>
                  <th scope="col" className="py-2 px-2">
                    {a.colNakshatra[language]}
                  </th>
                  <th scope="col" className="py-2 px-2 text-center">
                    {a.colPada[language]}
                  </th>
                  <th scope="col" className="py-2 pl-2">
                    {a.colMotion[language]}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {momentReport.grahas.map((g) => {
                  const isSel = selectedMarker === g.graha;
                  return (
                    <tr
                      key={g.graha}
                      onClick={() => setSelectedMarker(g.graha)}
                      className={`cursor-pointer transition-colors ${
                        isSel ? "bg-saffron-soft" : "hover:bg-paper-soft/55"
                      }`}
                    >
                      <td className="py-2 pr-2 text-[16px] font-semibold text-ink whitespace-nowrap">
                        <span className="inline-flex items-center gap-2">
                          <GrahaGlyph graha={g.graha} size="sm" />
                          <span>{UI_STRINGS.grahas[g.graha][language]}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-[15px] text-ink whitespace-nowrap">
                        {g.sign.label[language]}
                      </td>
                      <td className="py-2.5 px-2 text-right text-[16px] font-semibold tabular-nums text-ink whitespace-nowrap">
                        {formatDegreeMinute(g.degreeInSign)}
                      </td>
                      <td className="py-2.5 px-2 text-[15px] text-ink whitespace-nowrap">
                        {g.nakshatra.label[language]}
                      </td>
                      <td className="py-2.5 px-2 text-center text-[15px] tabular-nums text-ink">{g.pada}</td>
                      <td className="py-2.5 pl-2 whitespace-nowrap">{renderMotion(g.motion)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
