import type { KaaloraState } from "../hooks/useKaalora";
import { UI_STRINGS } from "../i18n/strings";
import { ClassificationBadge } from "../components/ClassificationBadge";
import { ThemeSwatches } from "../components/ThemeSwatches";

interface SettingsScreenProps {
  state: KaaloraState;
}

export function SettingsScreen({ state }: SettingsScreenProps) {
  const { language, setLanguage, theme, setTheme, autoTheme, setAutoTheme, dayPhase, dayReport } = state;
  const s = UI_STRINGS.settings;
  const conv = dayReport.record.conventions;

  const conventionRows = [
    {
      label: s.ayanamsha[language],
      value: s.conventionValues.ayanamsha[conv.ayanamsha][language],
      code: conv.ayanamsha,
    },
    {
      label: s.node[language],
      value: s.conventionValues.node[conv.node][language],
      code: conv.node,
    },
    {
      label: s.sunriseModel[language],
      value: s.conventionValues.sunrise[conv.sunrise][language],
      code: conv.sunrise,
    },
    {
      label: s.ruleSetVersion[language],
      value: conv.ruleSetVersion,
      code: undefined,
    },
  ];

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-5">
      {/* Open editorial header */}
      <section className="shrink-0 pb-3 border-b border-rule">
        <h1 className="font-display text-[28px] sm:text-[32px] font-semibold leading-none text-ink">
          {s.heading[language]}
        </h1>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12 lg:items-start">
        {/* Left column: Palette & Language */}
        <div className="space-y-7 lg:col-span-6">
          <section className="space-y-3.5">
            <div>
              <h2 className="font-display text-[22px] font-semibold text-ink">
                {UI_STRINGS.themes.heading[language]}
              </h2>
              <p className="mt-0.5 text-[14px] text-ink-muted leading-snug">
                {UI_STRINGS.themes.help[language]}
              </p>
            </div>

            <ThemeSwatches
              activeTheme={theme}
              onSelect={setTheme}
              language={language}
              variant="cards"
              autoTheme={autoTheme}
              dayPhase={dayPhase}
              onToggleAuto={() => setAutoTheme((v) => !v)}
            />
          </section>

          <section className="space-y-3 pt-5 border-t border-rule">
            <div>
              <h2 className="font-display text-[22px] font-semibold text-ink">
                {s.languageHeading[language]}
              </h2>
              <p className="mt-0.5 text-[14px] text-ink-muted leading-snug">{s.languageHelp[language]}</p>
            </div>

            <div
              role="group"
              aria-label={s.languageHeading[language]}
              className="inline-flex w-full rounded-full flow-tint p-1"
            >
              <button
                type="button"
                onClick={() => setLanguage("en")}
                aria-pressed={language === "en"}
                className={`flow-btn flex-1 min-h-[48px] rounded-full px-4 text-[17px] font-semibold cursor-pointer ${
                  language === "en" ? "bg-pop text-pop-ink" : "text-ink-muted hover:text-ink"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage("mr")}
                aria-pressed={language === "mr"}
                className={`flow-btn flex-1 min-h-[48px] rounded-full px-4 text-[17px] font-semibold cursor-pointer ${
                  language === "mr" ? "bg-pop text-pop-ink" : "text-ink-muted hover:text-ink"
                }`}
              >
                मराठी
              </button>
            </div>

            <p className="text-[13px] text-ink-muted leading-snug">
              <strong className="font-semibold text-ink">{s.reviewNoteTitle[language]}:</strong>{" "}
              {s.reviewNoteBody[language]}
            </p>
          </section>
        </div>

        {/* Right column: Conventions & Provenance Legend */}
        <div className="space-y-7 lg:col-span-6">
          <section>
            <h2 className="font-display text-[22px] font-semibold text-ink">
              {s.conventionsHeading[language]}
            </h2>
            <p className="mt-0.5 text-[14px] text-ink-muted leading-snug mb-3">
              {s.conventionsSubheading[language]}
            </p>

            <dl className="divide-y divide-rule border-t border-rule">
              {conventionRows.map((row) => (
                <div key={row.label} className="py-3 space-y-0.5">
                  <dt className="text-[12px] font-semibold text-ink-muted">{row.label}</dt>
                  <dd className="text-[17px] font-semibold text-ink leading-snug">{row.value}</dd>
                  {row.code && <p className="font-mono text-[12px] text-ink-faint">{row.code}</p>}
                </div>
              ))}
            </dl>
          </section>

          <section className="space-y-3 pt-5 border-t border-rule">
            <h2 className="font-display text-[22px] font-semibold text-ink">{s.legendHeading[language]}</h2>
            <div className="space-y-3.5">
              <div>
                <ClassificationBadge classification="CALCULATED" language={language} />
                <p className="mt-1.5 text-[14px] text-ink-muted leading-snug">{s.legendCalc[language]}</p>
              </div>
              <div className="pt-3 border-t border-rule">
                <ClassificationBadge classification="TRADITIONAL_RULE" language={language} />
                <p className="mt-1.5 text-[14px] text-ink-muted leading-snug">{s.legendTrad[language]}</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
