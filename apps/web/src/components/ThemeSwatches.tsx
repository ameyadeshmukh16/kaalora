import { SunMoon } from "lucide-react";
import type { DayPhase, ThemeId } from "../hooks/useKaalora";
import { THEME_IDS } from "../hooks/useKaalora";
import type { Language } from "../i18n/strings";
import { UI_STRINGS } from "../i18n/strings";

interface ThemeMeta {
  bg: string;
  accent: string;
  pop: string;
  calc: string;
}

const THEME_SWATCHES: Record<ThemeId, ThemeMeta> = {
  marigold: { bg: "#FFF3D8", accent: "#E63B00", pop: "#FFC700", calc: "#006B7D" },
  peacock: { bg: "#E0F9FD", accent: "#006989", pop: "#D0F000", calc: "#E0245E" },
  lotus: { bg: "#FFE5EE", accent: "#C80D52", pop: "#FFB703", calc: "#067A59" },
  twilight: { bg: "#0A1024", accent: "#FFB703", pop: "#FF4D6D", calc: "#00D4FF" },
};

interface ThemeSwatchesProps {
  activeTheme: ThemeId;
  onSelect: (theme: ThemeId) => void;
  language: Language;
  variant?: "cards" | "compact";
  autoTheme?: boolean;
  dayPhase?: DayPhase;
  onToggleAuto?: () => void;
}

export function ThemeSwatches({
  activeTheme,
  onSelect,
  language,
  variant = "cards",
  autoTheme = false,
  dayPhase = "noon",
  onToggleAuto,
}: ThemeSwatchesProps) {
  if (variant === "compact") {
    return (
      <div
        role="group"
        aria-label={UI_STRINGS.themes.heading[language]}
        className="inline-flex items-center gap-1 rounded-full flow-tint p-1"
      >
        {THEME_IDS.map((id) => {
          const meta = THEME_SWATCHES[id];
          const active = !autoTheme && id === activeTheme;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              aria-pressed={active}
              title={UI_STRINGS.themes[id][language]}
              aria-label={UI_STRINGS.themes[id][language]}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-transform cursor-pointer ${
                active ? "ring-2 ring-ink scale-105 bg-paper-card" : "hover:scale-105"
              }`}
            >
              <span
                className="h-5 w-5 rounded-full"
                style={{
                  background: `conic-gradient(${meta.accent} 0deg 120deg, ${meta.pop} 120deg 240deg, ${meta.calc} 240deg 360deg)`,
                }}
              />
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div role="group" aria-label={UI_STRINGS.themes.heading[language]} className="grid grid-cols-2 gap-3">
        {THEME_IDS.map((id) => {
          const meta = THEME_SWATCHES[id];
          const active = !autoTheme && id === activeTheme;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              aria-pressed={active}
              className={`flow-btn min-h-[76px] rounded-2xl p-3.5 text-left cursor-pointer flex flex-col justify-between gap-2.5 ${
                active ? "bg-saffron-soft ring-2 ring-saffron" : "flow-surface hover:bg-paper-soft/80"
              }`}
            >
              <div className="flex items-center -space-x-1.5" aria-hidden="true">
                <span
                  className="h-6 w-6 rounded-full ring-2 ring-paper-card"
                  style={{ backgroundColor: meta.bg }}
                />
                <span
                  className="h-6 w-6 rounded-full ring-2 ring-paper-card"
                  style={{ backgroundColor: meta.accent }}
                />
                <span
                  className="h-6 w-6 rounded-full ring-2 ring-paper-card"
                  style={{ backgroundColor: meta.pop }}
                />
                <span
                  className="h-6 w-6 rounded-full ring-2 ring-paper-card"
                  style={{ backgroundColor: meta.calc }}
                />
              </div>
              <span
                className={`text-[15px] font-semibold leading-tight ${active ? "text-saffron-deep" : "text-ink"}`}
              >
                {UI_STRINGS.themes[id][language]}
              </span>
            </button>
          );
        })}
      </div>

      {onToggleAuto && (
        <button
          type="button"
          onClick={onToggleAuto}
          aria-pressed={autoTheme}
          className={`flow-btn w-full min-h-[56px] rounded-2xl px-4 py-3 text-left flex items-center justify-between gap-3 cursor-pointer ${
            autoTheme ? "bg-pop text-pop-ink" : "flow-surface text-ink hover:bg-paper-soft/80"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <SunMoon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-[15px] font-semibold leading-tight">
                {UI_STRINGS.themes.auto[language]}
              </div>
              <div className="text-[12px] opacity-80 leading-snug">
                {UI_STRINGS.themes.autoHelp[language]}
              </div>
            </div>
          </div>
          {autoTheme && (
            <span className="shrink-0 rounded-full bg-paper-card/85 px-2.5 py-0.5 text-[11px] font-semibold text-ink whitespace-nowrap">
              {UI_STRINGS.themes.phases[dayPhase][language]}
            </span>
          )}
        </button>
      )}
    </div>
  );
}
