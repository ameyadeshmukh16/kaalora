import { useEffect } from "react";
import { X } from "lucide-react";
import type { KaaloraState } from "../hooks/useKaalora";
import { UI_STRINGS } from "../i18n/strings";
import { formatCoords, formatRecordTimestamp } from "../utils/format";

interface CalculationRecordSheetProps {
  open: boolean;
  mode: "day" | "moment";
  onModeChange: (mode: "day" | "moment") => void;
  state: KaaloraState;
  onClose: () => void;
}

interface RawRow {
  label: string;
  value: string;
}

/** Engine values exactly as returned (brief: unrounded values on every screen). */
function rawRows(state: KaaloraState, mode: "day" | "moment"): RawRow[] {
  const { language: lang } = state;
  const t = UI_STRINGS.today;
  if (mode === "moment") {
    const m = state.momentReport;
    if (!m) return [];
    return [
      ...m.grahas.flatMap((g) => [
        { label: `${UI_STRINGS.grahas[g.graha][lang]} λ`, value: `${g.longitude}°` },
        { label: `${UI_STRINGS.grahas[g.graha][lang]} λ′`, value: `${g.speedDegPerDay}°/d` },
      ]),
      { label: `${UI_STRINGS.anyTime.lagnaLabel[lang]} λ`, value: `${m.lagna.longitude}°` },
      {
        label: `${UI_STRINGS.anyTime.horaLabel[lang]} #${m.hora.number}`,
        value: `${m.hora.start} → ${m.hora.end}`,
      },
    ];
  }
  const d = state.dayReport;
  const span = (label: string, s: { start: string; end: string } | undefined): RawRow[] =>
    s ? [{ label, value: `${s.start} → ${s.end}` }] : [];
  const p = d.panchang;
  return [
    { label: t.sunrise[lang], value: d.sun.sunrise ?? "—" },
    { label: t.sunset[lang], value: d.sun.sunset ?? "—" },
    { label: t.nextSunrise[lang], value: d.sun.nextSunrise ?? "—" },
    ...span(t.tithi[lang], p.tithi[state.activeTithiIdx]),
    ...span(t.nakshatra[lang], p.nakshatra[state.activeNakshatraIdx]),
    ...span(t.yoga[lang], p.yoga[state.activeYogaIdx]),
    ...span(t.karana[lang], p.karana[state.activeKaranaIdx]),
    ...span(t.moonSign[lang], p.moonSign[state.activeMoonSignIdx]),
    ...span(UI_STRINGS.anyTime.horaLabel[lang], state.activeHora),
    ...span(UI_STRINGS.anyTime.lagnaLabel[lang], state.activeLagna),
  ];
}

export function CalculationRecordSheet({
  open,
  mode,
  onModeChange,
  state,
  onClose,
}: CalculationRecordSheetProps) {
  const { language } = state;
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const record = mode === "moment" ? state.momentReport?.record : state.dayReport.record;
  const s = UI_STRINGS.record;
  const raw = rawRows(state, mode);

  const rows: Array<{ label: string; value: string; mono?: boolean }> = !record
    ? []
    : [
        { label: s.engineVersion[language], value: record.engineVersion, mono: true },
        { label: s.swissEphVersion[language], value: record.swissEphVersion, mono: true },
        { label: s.ephemeris[language], value: record.ephemeris, mono: true },
        { label: s.tzdbVersion[language], value: record.tzdbVersion, mono: true },
      ];

  if (record?.utcInstant) {
    rows.push({
      label: s.utcInstant[language],
      value: formatRecordTimestamp(record.utcInstant),
      mono: true,
    });
  }
  if (typeof record?.deltaTSeconds === "number") {
    rows.push({
      label: s.deltaT[language],
      value: String(record.deltaTSeconds),
      mono: true,
    });
  }

  if (record) {
    rows.push({
      label: s.computedAt[language],
      value: formatRecordTimestamp(record.computedAt),
      mono: true,
    });
  }

  const conventionRows: Array<{ label: string; value: string }> = !record
    ? []
    : [
        {
          label: UI_STRINGS.settings.ayanamsha[language],
          value: `${UI_STRINGS.settings.conventionValues.ayanamsha[record.conventions.ayanamsha][language]} (${record.conventions.ayanamsha})`,
        },
        {
          label: UI_STRINGS.settings.node[language],
          value: `${UI_STRINGS.settings.conventionValues.node[record.conventions.node][language]} (${record.conventions.node})`,
        },
        {
          label: UI_STRINGS.settings.sunriseModel[language],
          value: `${UI_STRINGS.settings.conventionValues.sunrise[record.conventions.sunrise][language]} (${record.conventions.sunrise})`,
        },
        {
          label: UI_STRINGS.settings.ruleSetVersion[language],
          value: record.conventions.ruleSetVersion,
        },
      ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="calc-record-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label={UI_STRINGS.common.close[language]}
        onClick={onClose}
        className="fixed inset-0 bg-ink/45 transition-opacity cursor-default"
      />

      {/* Sheet */}
      <div className="animate-k-enter relative z-10 w-full max-w-xl max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl flow-sheet text-ink">
        {/* Grab handle on mobile */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <div className="h-1 w-10 rounded-full bg-rule-strong" />
        </div>

        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-calc text-accent-contrast px-6 py-4">
          <h2 id="calc-record-title" className="font-display text-[22px] font-semibold leading-tight">
            {s.title[language]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={UI_STRINGS.common.close[language]}
            className="flow-btn flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-accent-contrast/15 hover:bg-accent-contrast hover:text-calc cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-6">
          {/* Switch between day and moment records */}
          <div role="tablist" aria-label={s.title[language]} className="flex rounded-full flow-tint p-1">
            {(["day", "moment"] as const).map((tab) => {
              const active = mode === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onModeChange(tab)}
                  className={`flow-btn flex-1 min-h-[46px] rounded-full px-3 text-[15px] font-semibold whitespace-nowrap cursor-pointer ${
                    active ? "bg-saffron text-accent-contrast" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {tab === "day" ? s.dayRecord[language] : s.momentRecord[language]}
                </button>
              );
            })}
          </div>

          {!record && <p className="text-[15px] text-ink-muted">{s.noMoment[language]}</p>}

          {/* Engine & Ephemeris */}
          <section aria-label={s.engineVersion[language]}>
            <dl className="divide-y divide-rule border-y border-rule">
              {rows.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-1 gap-0.5 py-3 sm:grid-cols-[180px_1fr] sm:gap-4"
                >
                  <dt className="text-[14px] text-ink-muted">{row.label}</dt>
                  <dd
                    className={`text-[15px] text-ink break-words tabular-nums ${row.mono ? "font-mono" : ""}`}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Ephemeris data files actually loaded (identified by SHA-256) */}
          {record && record.ephemerisFiles.length > 0 && (
            <section>
              <h3 className="text-[15px] font-semibold text-ink mb-2">{s.ephemerisFiles[language]}</h3>
              <dl className="divide-y divide-rule border-y border-rule">
                {record.ephemerisFiles.map((f) => (
                  <div key={f.name} className="py-2.5 space-y-0.5">
                    <dt className="font-mono text-[14px] text-ink">{f.name}</dt>
                    <dd className="text-[13px] text-ink-muted">{f.source}</dd>
                    <dd className="font-mono text-[11px] text-ink-faint break-all">sha256 {f.sha256}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {/* Place */}
          {record && (
            <section>
              <h3 className="text-[15px] font-semibold text-ink mb-2">{s.place[language]}</h3>
              <dl className="divide-y divide-rule border-y border-rule">
                <div className="grid grid-cols-1 gap-0.5 py-2.5 sm:grid-cols-[180px_1fr] sm:gap-4">
                  <dt className="text-[14px] text-ink-muted">{s.place[language]}</dt>
                  <dd className="text-[15px] text-ink">{record.place.name}</dd>
                </div>
                <div className="grid grid-cols-1 gap-0.5 py-2.5 sm:grid-cols-[180px_1fr] sm:gap-4">
                  <dt className="text-[14px] text-ink-muted">{s.coordinates[language]}</dt>
                  <dd className="font-mono text-[14px] text-ink tabular-nums">
                    {formatCoords(record.place.latitude, record.place.longitude)}
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-0.5 py-2.5 sm:grid-cols-[180px_1fr] sm:gap-4">
                  <dt className="text-[14px] text-ink-muted">{s.elevation[language]}</dt>
                  <dd className="font-mono text-[14px] text-ink tabular-nums">
                    {record.place.elevationM ?? 0} m
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-0.5 py-2.5 sm:grid-cols-[180px_1fr] sm:gap-4">
                  <dt className="text-[14px] text-ink-muted">{s.timeZone[language]}</dt>
                  <dd className="font-mono text-[14px] text-ink">{record.place.timeZone}</dd>
                </div>
                <div className="grid grid-cols-1 gap-0.5 py-2.5 sm:grid-cols-[180px_1fr] sm:gap-4">
                  <dt className="text-[14px] text-ink-muted">{s.placeSource[language]}</dt>
                  <dd className="font-mono text-[14px] text-ink">{record.place.source}</dd>
                </div>
              </dl>
            </section>
          )}

          {/* Conventions */}
          {record && (
            <section>
              <h3 className="text-[15px] font-semibold text-ink mb-2">{s.conventions[language]}</h3>
              <dl className="divide-y divide-rule border-y border-rule">
                {conventionRows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-1 gap-0.5 py-2.5 sm:grid-cols-[180px_1fr] sm:gap-4"
                  >
                    <dt className="text-[14px] text-ink-muted">{row.label}</dt>
                    <dd className="text-[15px] text-ink break-words">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {/* Unrounded values */}
          {raw.length > 0 && (
            <section>
              <h3 className="text-[15px] font-semibold text-ink mb-1">{s.rawValues[language]}</h3>
              <p className="text-[13px] text-ink-muted mb-2">{s.rawValuesHelp[language]}</p>
              <dl className="divide-y divide-rule border-y border-rule">
                {raw.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-1 gap-0.5 py-2 sm:grid-cols-[150px_1fr] sm:gap-4"
                  >
                    <dt className="text-[13px] text-ink-muted">{row.label}</dt>
                    <dd className="font-mono text-[12px] text-ink break-all tabular-nums">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>

        <div className="sticky bottom-0 border-t border-rule bg-paper-card px-5 py-3 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="flow-btn w-full min-h-[48px] rounded-full flow-tint text-[16px] font-semibold text-ink hover:bg-paper-soft cursor-pointer"
          >
            {UI_STRINGS.common.close[language]}
          </button>
        </div>
      </div>
    </div>
  );
}
