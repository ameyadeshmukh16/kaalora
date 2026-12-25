import type { GrahaId, GrahaPosition, LagnaHour } from "@kaalora/engine/types";
import type { Language } from "../i18n/strings";
import { UI_STRINGS } from "../i18n/strings";
import { formatDegreeMinuteSecond, formatHouse, formatOrdinal } from "../utils/format";
import { ClassificationBadge } from "./ClassificationBadge";
import { GrahaGlyph } from "./GrahaGlyph";
import { TimeText } from "./TimeText";

interface HourAnalysisProps {
  row: LagnaHour;
  baseDate: string;
  timeZone: string;
  language: Language;
}

/** The grahas the hourly analysis lists by position (agreed contents of R2.5). */
const LISTED: readonly GrahaId[] = ["MOON", "JUPITER", "SATURN", "MARS"];

/**
 * The minimum hourly analysis for one row of DayReport.lagnaHours (R2.5): positions, the Lagnesh
 * house, Lagna Drishti, Graha-to-Graha Drishti and the signs and houses each graha aspects. Renders
 * engine output only.
 */
export function HourAnalysis({ row, baseDate, timeZone, language }: HourAnalysisProps) {
  const h = UI_STRINGS.horaScreen;
  const grahaName = (g: GrahaId): string => UI_STRINGS.grahas[g][language];
  const listed = LISTED.map((g) => row.grahas.find((x) => x.graha === g)).filter(
    (g): g is GrahaPosition => g !== undefined,
  );

  return (
    <div className="rounded-xl border border-rule bg-paper-card p-3 sm:p-4 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-[16px] font-semibold text-ink inline-flex flex-wrap items-baseline gap-x-2">
            {h.analysisHeading[language]}
            <TimeText
              iso={row.at}
              baseDate={baseDate}
              timeZone={timeZone}
              language={language}
              sizeClass="text-[16px] font-semibold text-calc"
              noteClass="text-[11px] text-ink-muted"
            />
          </h3>
          <p className="text-[12px] text-ink-muted">{h.analysisHelp[language]}</p>
        </div>
      </div>

      {/* Positions */}
      <section className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-[13px] font-semibold text-ink">{h.positionsHeading[language]}</h4>
          <ClassificationBadge classification="CALCULATED" language={language} />
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-[13px] tabular-nums">
          <div className="flex items-baseline justify-between gap-3 border-b border-rule py-1">
            <dt className="font-semibold text-ink">{h.colLagna[language]}</dt>
            <dd className="text-right">
              {row.lagna.sign.label[language]}{" "}
              <span className="font-mono text-[12px] text-ink-muted">
                {formatDegreeMinuteSecond(row.lagna.degreeInSign)}
              </span>
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3 border-b border-rule py-1">
            <dt className="font-semibold text-ink">{h.lagneshIn[language]}</dt>
            <dd className="text-right">
              {grahaName(row.lagna.lord)} · {formatHouse(row.lagneshHouse, language)}
            </dd>
          </div>
          {listed.map((g) => (
            <div
              key={g.graha}
              className="flex items-baseline justify-between gap-3 border-b border-rule py-1"
            >
              <dt className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <GrahaGlyph graha={g.graha} size="sm" />
                {grahaName(g.graha)}
                {g.motion === "RETROGRADE" && (
                  <span className="text-[11px] font-medium text-ink-muted">
                    ({UI_STRINGS.common.retrogradeShort[language]})
                  </span>
                )}
              </dt>
              <dd className="text-right">
                {g.sign.label[language]}{" "}
                <span className="font-mono text-[12px] text-ink-muted">
                  {formatDegreeMinuteSecond(g.degreeInSign)}
                </span>
                {g.graha === "MOON" && (
                  <span className="block text-[12px] text-ink-muted">
                    {g.nakshatra.label[language]} · {UI_STRINGS.anyTime.colPada[language]} {g.pada}
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Lagna Drishti */}
        <section className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[13px] font-semibold text-ink">{h.lagnaDrishtiHeading[language]}</h4>
            <ClassificationBadge classification="TRADITIONAL_RULE" language={language} />
          </div>
          <p className="text-[12px] text-ink-muted">{h.lagnaDrishtiHelp[language]}</p>
          {row.lagnaDrishti.length === 0 ? (
            <p className="text-[13px] text-ink-faint">{h.noDrishti[language]}</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {row.drishti
                .filter((d) => d.house === 1)
                .map((d) => (
                  <li
                    key={`${d.from}-${d.nth}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rule px-2.5 py-1 text-[13px] text-ink"
                  >
                    <GrahaGlyph graha={d.from} size="sm" />
                    {grahaName(d.from)}
                    <span className="text-ink-muted">
                      ({formatOrdinal(d.nth, language)} {h.aspectWord[language]})
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </section>

        {/* Graha-to-Graha Drishti */}
        <section className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[13px] font-semibold text-ink">{h.grahaDrishtiHeading[language]}</h4>
            <ClassificationBadge classification="TRADITIONAL_RULE" language={language} />
          </div>
          <p className="text-[12px] text-ink-muted">{h.grahaDrishtiHelp[language]}</p>
          {row.grahaDrishti.length === 0 ? (
            <p className="text-[13px] text-ink-faint">{h.noDrishti[language]}</p>
          ) : (
            <ul className="space-y-1 text-[13px]">
              {row.grahaDrishti.map((x) => (
                <li
                  key={`${x.from}-${x.to}-${x.nth}`}
                  className="flex flex-wrap items-center gap-1.5 text-ink"
                >
                  <GrahaGlyph graha={x.from} size="sm" />
                  <span className="font-semibold">{grahaName(x.from)}</span>
                  <span className="text-ink-muted" aria-hidden="true">
                    →
                  </span>
                  <GrahaGlyph graha={x.to} size="sm" />
                  <span className="font-semibold">{grahaName(x.to)}</span>
                  <span className="text-ink-muted">
                    ({formatOrdinal(x.nth, language)} {h.aspectWord[language]})
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Every aspect cast: sign and house received */}
      <section className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-[13px] font-semibold text-ink">{h.drishtiCastHeading[language]}</h4>
          <ClassificationBadge classification="TRADITIONAL_RULE" language={language} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] tabular-nums">
            <tbody className="divide-y divide-rule">
              {row.drishti.map((d) => (
                <tr key={`${d.from}-${d.nth}`}>
                  <td className="py-1 pr-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                      <GrahaGlyph graha={d.from} size="sm" />
                      {grahaName(d.from)}
                    </span>
                  </td>
                  <td className="py-1 pr-3 whitespace-nowrap text-ink-muted">
                    {formatOrdinal(d.nth, language)}
                  </td>
                  <td className="py-1 pr-3 text-ink">{d.sign.label[language]}</td>
                  <td className="py-1 pr-3 text-ink">
                    <span className="whitespace-nowrap">{formatHouse(d.house, language)}</span>
                    {d.grahas.length > 0 && (
                      <span className="sm:hidden block text-[12px] text-ink-muted">
                        {d.grahas.map(grahaName).join(", ")}
                      </span>
                    )}
                  </td>
                  <td className="hidden sm:table-cell py-1 text-ink-muted">
                    {d.grahas.map(grahaName).join(", ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-ink-muted">{h.drishtiRulesNote[language]}</p>
      </section>
    </div>
  );
}
