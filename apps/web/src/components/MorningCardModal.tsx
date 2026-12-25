import { useEffect, useState } from "react";
import { Check, Copy, Printer, X } from "lucide-react";
import type { KaaloraState } from "../hooks/useKaalora";
import { UI_STRINGS } from "../i18n/strings";
import { wallTime } from "../time/zoned";
import { formatLocalDate, timeWithDayText } from "../utils/format";
import { ClassificationBadge } from "./ClassificationBadge";
import { KaaloraMonogram } from "./KaaloraMonogram";
import { TimeText } from "./TimeText";
import { TithiPhaseDisc } from "./TithiPhaseDisc";

interface MorningCardModalProps {
  open: boolean;
  onClose: () => void;
  state: KaaloraState;
}

export function MorningCardModal({ open, onClose, state }: MorningCardModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const {
    dayReport,
    placeId,
    language,
    baseDate,
    timeZone,
    activeMoonSignIdx,
    activeTithiIdx,
    activeNakshatraIdx,
    activeYogaIdx,
    activeKaranaIdx,
  } = state;

  const ex = UI_STRINGS.extras;
  const t = UI_STRINGS.today;

  const tithi = dayReport.panchang.tithi[activeTithiIdx];
  const nakshatra = dayReport.panchang.nakshatra[activeNakshatraIdx];
  const yoga = dayReport.panchang.yoga[activeYogaIdx];
  const karana = dayReport.panchang.karana[activeKaranaIdx];
  const moon = dayReport.panchang.moonSign[activeMoonSignIdx];

  const rahu = dayReport.kalams.find((k) => k.kind === "RAHU_KALAM");
  const yama = dayReport.kalams.find((k) => k.kind === "YAMAGANDA");
  const guli = dayReport.kalams.find((k) => k.kind === "GULIKA_KALAM");

  const hm = (iso: string | null): string => (iso ? wallTime(iso, timeZone) : "—");
  const until = (iso: string): string => timeWithDayText(iso, baseDate, timeZone, language);
  const cleanText = dayReport.cleanWindows.map((w) => `${hm(w.start)}–${hm(w.end)}`).join(", ");
  const summaryText = [
    `KAALORA — ${UI_STRINGS.places[placeId][language]} · ${formatLocalDate(baseDate, language)} (${dayReport.panchang.vara.label[language]})`,
    `${t.sunrise[language]}: ${hm(dayReport.sun.sunrise)} | ${t.sunset[language]}: ${hm(dayReport.sun.sunset)}`,
    tithi
      ? `${t.tithi[language]}: ${tithi.value.label[language]} (${UI_STRINGS.common.until[language]} ${until(tithi.end)})`
      : "",
    nakshatra
      ? `${t.nakshatra[language]}: ${nakshatra.value.label[language]} (${UI_STRINGS.common.until[language]} ${until(nakshatra.end)})`
      : "",
    yoga
      ? `${t.yoga[language]}: ${yoga.value.label[language]} (${UI_STRINGS.common.until[language]} ${until(yoga.end)})`
      : "",
    karana
      ? `${t.karana[language]}: ${karana.value.label[language]} (${UI_STRINGS.common.until[language]} ${until(karana.end)})`
      : "",
    moon
      ? `${t.moonSign[language]}: ${moon.value.label[language]} | ${t.sunSign[language]}: ${dayReport.panchang.sunSign.label[language]}`
      : "",
    rahu ? `${UI_STRINGS.kalams.RAHU_KALAM[language]}: ${hm(rahu.start)}–${hm(rahu.end)}` : "",
    yama ? `${UI_STRINGS.kalams.YAMAGANDA[language]}: ${hm(yama.start)}–${hm(yama.end)}` : "",
    guli ? `${UI_STRINGS.kalams.GULIKA_KALAM[language]}: ${hm(guli.start)}–${hm(guli.end)}` : "",
    cleanText ? `${t.cleanHeading[language]}: ${cleanText}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="morning-card-title"
    >
      <button
        type="button"
        aria-label={UI_STRINGS.common.close[language]}
        onClick={onClose}
        className="fixed inset-0 bg-ink/60 cursor-default"
      />

      <div
        id="kaalora-morning-card"
        className="animate-k-enter relative z-10 w-full max-w-lg max-h-[92dvh] overflow-y-auto flow-sheet rounded-3xl text-ink"
      >
        {/* Bold Poster Masthead */}
        <div className="bg-saffron text-accent-contrast px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <KaaloraMonogram size={38} />
            <div>
              <h2
                id="morning-card-title"
                className="font-display text-[24px] font-semibold tracking-[0.08em] leading-none"
              >
                KAALORA
              </h2>
              <p className="text-[12px] tracking-[0.14em] opacity-90 mt-1">
                {ex.brandKicker[language]} · {UI_STRINGS.places[placeId][language].toUpperCase()}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={UI_STRINGS.common.close[language]}
            className="print:hidden flow-btn flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-accent-contrast/15 hover:bg-accent-contrast hover:text-saffron cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Highlight Banner */}
        <div className="bg-pop text-pop-ink px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="font-display text-[20px] font-semibold">
            {formatLocalDate(baseDate, language)} · {dayReport.panchang.vara.label[language]}
          </span>
          <span className="font-mono text-[13px] font-semibold tabular-nums">
            {hm(dayReport.sun.sunrise)} – {hm(dayReport.sun.sunset)}
          </span>
        </div>

        <div className="p-5 space-y-4">
          {tithi && (
            <div className="flex items-center gap-3 pb-3 border-b border-rule">
              <TithiPhaseDisc tithiIndex={tithi.value.index} size={46} />
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-ink-muted">{t.tithi[language]}</span>
                  <ClassificationBadge classification={tithi.classification} language={language} />
                </div>
                <p className="text-[22px] font-semibold text-ink leading-tight">
                  {tithi.value.label[language]}
                </p>
                <p className="text-[13px] text-ink-muted tabular-nums">
                  {UI_STRINGS.common.until[language]}{" "}
                  <TimeText
                    iso={tithi.end}
                    baseDate={baseDate}
                    timeZone={timeZone}
                    language={language}
                    sizeClass="text-[13px]"
                    noteClass="text-[12px]"
                  />
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 text-[15px]">
            <div>
              <span className="text-[12px] font-semibold text-ink-muted">{t.nakshatra[language]}</span>
              <p className="font-semibold text-ink leading-tight">{nakshatra?.value.label[language]}</p>
              <p className="text-[12px] font-mono text-ink-muted tabular-nums">
                {nakshatra && (
                  <TimeText
                    iso={nakshatra.end}
                    baseDate={baseDate}
                    timeZone={timeZone}
                    language={language}
                    sizeClass="text-[12px]"
                    noteClass="text-[11px]"
                  />
                )}
              </p>
            </div>
            <div>
              <span className="text-[12px] font-semibold text-ink-muted">{t.yoga[language]}</span>
              <p className="font-semibold text-ink leading-tight">{yoga?.value.label[language]}</p>
              <p className="text-[12px] font-mono text-ink-muted tabular-nums">
                {yoga && (
                  <TimeText
                    iso={yoga.end}
                    baseDate={baseDate}
                    timeZone={timeZone}
                    language={language}
                    sizeClass="text-[12px]"
                    noteClass="text-[11px]"
                  />
                )}
              </p>
            </div>
            <div>
              <span className="text-[12px] font-semibold text-ink-muted">{t.karana[language]}</span>
              <p className="font-semibold text-ink leading-tight">{karana?.value.label[language]}</p>
              <p className="text-[12px] font-mono text-ink-muted tabular-nums">
                {karana && (
                  <TimeText
                    iso={karana.end}
                    baseDate={baseDate}
                    timeZone={timeZone}
                    language={language}
                    sizeClass="text-[12px]"
                    noteClass="text-[11px]"
                  />
                )}
              </p>
            </div>
            <div>
              <span className="text-[12px] font-semibold text-ink-muted">
                {t.moonSign[language]} / {t.sunSign[language]}
              </span>
              <p className="font-semibold text-ink leading-tight">{moon?.value.label[language]}</p>
              <p className="text-[12px] text-ink-muted">{dayReport.panchang.sunSign.label[language]}</p>
            </div>
          </div>

          {/* 3 Kalams */}
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-rule">
            {[
              { k: rahu, label: UI_STRINGS.kalams.RAHU_KALAM[language] },
              { k: yama, label: UI_STRINGS.kalams.YAMAGANDA[language] },
              { k: guli, label: UI_STRINGS.kalams.GULIKA_KALAM[language] },
            ].map(({ k, label }) => (
              <div key={label} className="rounded-2xl flow-tint px-3 py-2">
                <div className="text-[11px] font-semibold text-ink-muted leading-tight">{label}</div>
                <div className="font-mono text-[13px] font-semibold tabular-nums text-ink mt-0.5">
                  {k ? `${hm(k.start)}–${hm(k.end)}` : "—"}
                </div>
              </div>
            ))}
          </div>

          {/* Clean windows */}
          <div className="pt-1">
            <div className="text-[11px] font-semibold text-ink-muted">{t.cleanHeading[language]}</div>
            <div className="font-mono text-[13px] font-semibold tabular-nums text-ink mt-0.5">
              {cleanText || "—"}
            </div>
          </div>

          {/* Action buttons (hidden when printing) */}
          <div className="print:hidden flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleCopy}
              className="flow-btn flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-pop text-pop-ink text-[15px] font-semibold cursor-pointer"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? ex.copied[language] : ex.copyText[language]}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flow-btn flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full flow-tint text-ink text-[15px] font-semibold hover:bg-paper-soft cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>{ex.printCard[language]}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
