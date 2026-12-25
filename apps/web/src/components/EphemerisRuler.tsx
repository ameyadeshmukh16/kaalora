import type { GrahaId, GrahaPosition, MomentReport } from "@kaalora/engine/types";
import type { Language } from "../i18n/strings";
import { UI_STRINGS } from "../i18n/strings";
import { formatDegreeMinute } from "../utils/format";
import { GRAHA_SYMBOL } from "./GrahaGlyph";

interface EphemerisRulerProps {
  momentReport: MomentReport;
  selectedGraha: GrahaId | "LAGNA";
  onSelect: (id: GrahaId | "LAGNA") => void;
  language: Language;
}

const SIGN_SHORT = ["Ar", "Ta", "Ge", "Ca", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];

/**
 * Fluid linear 0°-360° sidereal longitude ruler plotting fixture longitudes directly.
 * Deliberately linear (not a D1/D9 kundali chart) so it behaves like an open ephemeris horizon.
 */
export function EphemerisRuler({ momentReport, selectedGraha, onSelect, language }: EphemerisRulerProps) {
  const markers: Array<{
    id: GrahaId | "LAGNA";
    symbol: string;
    longitude: number;
    retro: boolean;
    row: number;
  }> = [];

  const raw = [
    {
      id: "LAGNA" as const,
      symbol: UI_STRINGS.anyTime.lagnaShort[language],
      longitude: momentReport.lagna.longitude,
      retro: false,
    },
    ...momentReport.grahas.map((g: GrahaPosition) => ({
      id: g.graha,
      symbol: GRAHA_SYMBOL[g.graha],
      longitude: g.longitude,
      retro: g.motion === "RETROGRADE",
    })),
  ].sort((a, b) => a.longitude - b.longitude);

  const lastLonPerRow = [-999, -999, -999];
  for (const item of raw) {
    let row = 0;
    for (let r = 0; r < 3; r++) {
      if (item.longitude - (lastLonPerRow[r] ?? -999) >= 23) {
        row = r;
        break;
      }
      row = r;
    }
    lastLonPerRow[row] = item.longitude;
    markers.push({ ...item, row });
  }

  const selectedObj =
    selectedGraha === "LAGNA"
      ? {
          symbol: UI_STRINGS.anyTime.lagnaShort[language],
          title: UI_STRINGS.anyTime.lagnaLabel[language],
          sign: momentReport.lagna.sign.label[language],
          deg: formatDegreeMinute(momentReport.lagna.degreeInSign),
          lon: `${momentReport.lagna.longitude.toFixed(2)}°`,
          detail: `${UI_STRINGS.horaScreen.lagnaLordLabel[language]}: ${UI_STRINGS.grahas[momentReport.lagna.lord][language]}`,
          retro: false,
        }
      : (() => {
          const g = momentReport.grahas.find((x) => x.graha === selectedGraha);
          if (!g) return null;
          return {
            symbol: GRAHA_SYMBOL[g.graha],
            title: UI_STRINGS.grahas[g.graha][language],
            sign: g.sign.label[language],
            deg: formatDegreeMinute(g.degreeInSign),
            lon: `${g.longitude.toFixed(2)}°`,
            detail: `${g.nakshatra.label[language]} · ${UI_STRINGS.anyTime.colPada[language]} ${g.pada} · ${g.speedDegPerDay.toFixed(2)}°/d`,
            retro: g.motion === "RETROGRADE",
          };
        })();

  return (
    <div className="space-y-2.5">
      <div className="flow-surface rounded-2xl px-3.5 pt-3.5 pb-2.5">
        <div className="relative h-[108px] w-full">
          {/* 12 equal 30° sign bands with subtle alternating mineral washes */}
          <div className="absolute inset-x-0 bottom-0 top-[76px] grid grid-cols-12 rounded-full overflow-hidden">
            {SIGN_SHORT.map((s, idx) => (
              <div
                key={s}
                className={`flex items-center justify-center font-mono text-[11px] font-medium tabular-nums ${
                  idx % 3 === 0
                    ? "bg-saffron-soft/70 text-saffron-deep"
                    : idx % 3 === 1
                      ? "bg-calc-soft/70 text-calc"
                      : "bg-trad-soft/70 text-trad"
                }`}
              >
                {s}
              </div>
            ))}
          </div>

          {/* Graha & Lagna pins */}
          {markers.map((m) => {
            const pct = (m.longitude / 360) * 100;
            const isSel = selectedGraha === m.id;
            const isLagna = m.id === "LAGNA";
            const topPx = m.row === 0 ? 48 : m.row === 1 ? 24 : 0;

            return (
              <div
                key={m.id}
                className="absolute bottom-[32px] -translate-x-1/2"
                style={{ left: `${Math.max(3.5, Math.min(96.5, pct))}%`, top: `${topPx}px` }}
              >
                <div
                  className={`absolute left-1/2 -translate-x-1/2 top-[24px] bottom-0 w-[1.5px] transition-colors ${
                    isSel ? "bg-saffron" : isLagna ? "bg-calc" : "bg-rule-strong"
                  }`}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={() => onSelect(m.id)}
                  aria-pressed={isSel}
                  className={`flow-btn relative z-10 flex h-[25px] min-w-[29px] items-center justify-center rounded-full px-1.5 text-[13px] font-semibold leading-none cursor-pointer ${
                    isSel
                      ? "bg-saffron text-accent-contrast scale-110 shadow-sm"
                      : isLagna
                        ? "bg-calc-soft text-calc hover:scale-105"
                        : m.retro
                          ? "bg-trad-soft text-trad hover:scale-105"
                          : "bg-paper-card text-ink hover:bg-pop hover:text-pop-ink hover:scale-105"
                  }`}
                >
                  {m.symbol}
                  {m.retro && (
                    <span className="ml-[1px] text-[9px] font-mono">
                      {UI_STRINGS.common.retrogradeShort[language]}
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Unboxed inline readout for selected marker */}
      {selectedObj && (
        <div
          key={selectedGraha}
          className="animate-k-enter flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1"
        >
          <div className="flex flex-wrap items-center gap-x-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-saffron text-accent-contrast text-[13px] font-semibold">
              {selectedObj.symbol}
            </span>
            <span className="text-[17px] font-semibold text-ink">{selectedObj.title}</span>
            {selectedObj.retro && (
              <span className="text-[12px] font-semibold text-saffron">
                {UI_STRINGS.common.retrograde[language]}
              </span>
            )}
            <span className="text-[14px] text-ink-muted">{selectedObj.sign}</span>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-3 text-[14px] tabular-nums">
            <span className="font-semibold text-[16px] text-ink">{selectedObj.deg}</span>
            <span className="font-mono text-[12px] text-ink-faint">{selectedObj.lon}</span>
            <span className="text-[13px] text-ink-muted">{selectedObj.detail}</span>
          </div>
        </div>
      )}
    </div>
  );
}
