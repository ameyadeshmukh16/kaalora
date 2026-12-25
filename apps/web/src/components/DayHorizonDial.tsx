import { useRef } from "react";
import type { DayReport, Hora, Kalam, LagnaSpan } from "@kaalora/engine/types";
import type { Language } from "../i18n/strings";
import { UI_STRINGS } from "../i18n/strings";
import { addMinutes } from "../time/zoned";
import { formatTimeWithDay, getMinutesBetween, getSpanFraction } from "../utils/format";
import { GRAHA_SYMBOL } from "./GrahaGlyph";

interface DayHorizonDialProps {
  dayReport: DayReport;
  refInstant: string;
  activeHora?: Hora | undefined;
  activeLagna?: LagnaSpan | undefined;
  activeKalam?: Kalam | undefined;
  timeZone: string;
  language: Language;
  onChangeInstant: (iso: string) => void;
}

const CX = 160;
const CY = 160;
const R_MAIN = 121;
const R_KALAM = 99;
const R_TICK_OUT = 139;
const R_TICK_IN = 131;

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const span = Math.max(0.1, endDeg - startDeg);
  const clampedEnd = span >= 359.9 ? startDeg + 359.9 : endDeg;
  const start = polar(cx, cy, r, startDeg);
  const end = polar(cx, cy, r, clampedEnd);
  const largeArc = clampedEnd - startDeg > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function DayHorizonDial({
  dayReport,
  refInstant,
  activeHora,
  activeLagna,
  activeKalam,
  timeZone,
  language,
  onChangeInstant,
}: DayHorizonDialProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);

  const sunrise = dayReport.sun.sunrise;
  const sunset = dayReport.sun.sunset;
  const nextSunrise = dayReport.sun.nextSunrise;
  const baseDate = dayReport.query.localDate;

  if (!sunrise || !sunset || !nextSunrise) return null;

  const totalMin = getMinutesBetween(sunrise, nextSunrise);
  const dayFraction = getSpanFraction(sunset, sunrise, nextSunrise);
  const sunsetDeg = dayFraction * 360;
  const refFraction = getSpanFraction(refInstant, sunrise, nextSunrise);
  const needleDeg = refFraction * 360;
  const isDaytime = needleDeg < sunsetDeg;

  const refFormatted = formatTimeWithDay(refInstant, baseDate, timeZone, language);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = clientX - rect.left - rect.width / 2;
    const y = clientY - rect.top - rect.height / 2;
    let angle = (Math.atan2(y, x) * 180) / Math.PI + 90;
    if (angle < 0) angle += 360;
    const mins = (angle / 360) * totalMin;
    const clampedMins = Math.max(0, Math.min(totalMin - 1, mins));
    onChangeInstant(addMinutes(sunrise, clampedMins, timeZone));
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current) return;
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const needleTip = polar(CX, CY, R_MAIN, needleDeg);
  const needleBase = polar(CX, CY, 83, needleDeg);
  const sunsetPt = polar(CX, CY, R_TICK_OUT + 15, sunsetDeg);
  const sunrisePt = polar(CX, CY, R_TICK_OUT + 14, 0);

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Subtle ambient glow behind the floating dial */}
      <div className="dial-halo pointer-events-none absolute inset-0 -m-6 rounded-full" aria-hidden="true" />

      <svg
        ref={svgRef}
        viewBox="0 0 320 320"
        className="relative w-full max-w-[320px] lg:max-w-[355px] h-auto touch-none cursor-grab active:cursor-grabbing"
        role="img"
        aria-label={`24-hour Hindu day dial showing ${refFormatted.time}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <defs>
          <linearGradient id="kaalora-day-arc" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--k-sky-dawn)" />
            <stop offset="50%" stopColor="var(--k-sky-noon)" />
            <stop offset="100%" stopColor="var(--k-sky-dusk)" />
          </linearGradient>
          <linearGradient id="kaalora-night-arc" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--k-trad)" stopOpacity="0.82" />
            <stop offset="55%" stopColor="var(--k-calc)" stopOpacity="0.65" />
            <stop offset="100%" stopColor="var(--k-sky-night)" stopOpacity="0.8" />
          </linearGradient>
        </defs>

        {/* Airy outer dotted ring */}
        <circle
          cx={CX}
          cy={CY}
          r={R_TICK_OUT}
          fill="none"
          stroke="var(--k-rule-strong)"
          strokeWidth="1"
          strokeDasharray="1.5 5"
        />

        {/* Night arc */}
        <path
          d={describeArc(CX, CY, R_MAIN, sunsetDeg, 360)}
          fill="none"
          stroke="url(#kaalora-night-arc)"
          strokeWidth="15"
          strokeLinecap="round"
          opacity={0.92}
        />

        {/* Daylight arc */}
        <path
          d={describeArc(CX, CY, R_MAIN, 0, sunsetDeg)}
          fill="none"
          stroke="url(#kaalora-day-arc)"
          strokeWidth="15"
          strokeLinecap="round"
          opacity={1}
        />

        {/* 24 Hora tick marks */}
        {dayReport.horas.map((h) => {
          const frac = getSpanFraction(h.start, sunrise, nextSunrise);
          const deg = frac * 360;
          const p1 = polar(CX, CY, R_TICK_IN, deg);
          const p2 = polar(CX, CY, R_TICK_OUT, deg);
          const isCurrent = activeHora?.number === h.number;
          return (
            <line
              key={h.number}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={isCurrent ? "var(--color-saffron)" : "var(--k-ink)"}
              strokeWidth={isCurrent ? 3 : 1.2}
              strokeLinecap="round"
              opacity={isCurrent ? 1 : h.number === 1 || h.number === 13 ? 0.7 : 0.28}
            />
          );
        })}

        {/* Inner concentric Kalam track */}
        <circle
          cx={CX}
          cy={CY}
          r={R_KALAM}
          fill="none"
          stroke="var(--k-rule)"
          strokeWidth="8"
          opacity="0.55"
        />
        {dayReport.kalams.map((k) => {
          const sDeg = getSpanFraction(k.start, sunrise, nextSunrise) * 360;
          const eDeg = getSpanFraction(k.end, sunrise, nextSunrise) * 360;
          const isHit = activeKalam?.kind === k.kind;
          const color =
            k.kind === "RAHU_KALAM"
              ? "var(--color-saffron)"
              : k.kind === "YAMAGANDA"
                ? "var(--color-trad)"
                : "var(--color-calc)";
          return (
            <g key={k.kind}>
              <path
                d={describeArc(CX, CY, R_KALAM, sDeg, eDeg)}
                fill="none"
                stroke={color}
                strokeWidth={isHit ? 11 : 8}
                strokeLinecap="round"
                opacity={isHit ? 1 : 0.88}
              />
            </g>
          );
        })}

        {/* Soft open inner medallion (no heavy outline) */}
        <circle cx={CX} cy={CY} r={80} fill="var(--color-paper-card)" opacity="0.72" />

        {/* Sunrise & Sunset subtle nodes */}
        <circle
          cx={polar(CX, CY, R_MAIN, 0).x}
          cy={polar(CX, CY, R_MAIN, 0).y}
          r="4.5"
          fill="var(--k-pop)"
          stroke="var(--k-paper-card)"
          strokeWidth="2"
        />
        <circle
          cx={polar(CX, CY, R_MAIN, sunsetDeg).x}
          cy={polar(CX, CY, R_MAIN, sunsetDeg).y}
          r="4.5"
          fill="var(--k-trad)"
          stroke="var(--k-paper-card)"
          strokeWidth="2"
        />

        {/* Boundary labels */}
        <text
          x={sunrisePt.x}
          y={sunrisePt.y + 3}
          textAnchor="middle"
          className="fill-ink-muted font-mono text-[10px] font-medium"
        >
          {formatTimeWithDay(sunrise, baseDate, timeZone, language).time}
        </text>
        <text
          x={sunsetPt.x}
          y={sunsetPt.y + 6}
          textAnchor="middle"
          className="fill-ink-muted font-mono text-[10px] font-medium"
        >
          {formatTimeWithDay(sunset, baseDate, timeZone, language).time}
        </text>

        {/* Reference Time needle */}
        <line
          x1={needleBase.x}
          y1={needleBase.y}
          x2={needleTip.x}
          y2={needleTip.y}
          stroke="var(--k-ink)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Animated Surya/Chandra orb */}
        <g transform={`translate(${needleTip.x}, ${needleTip.y})`}>
          <circle
            cx="0"
            cy="0"
            r="14"
            fill={isDaytime ? "var(--color-saffron)" : "var(--color-trad)"}
            className="animate-k-pulse-ring"
          />
          {isDaytime && (
            <g className="animate-k-spin-slow">
              {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                <line
                  key={a}
                  x1="0"
                  y1="-12"
                  x2="0"
                  y2="-15.5"
                  stroke="var(--k-ink)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  opacity="0.7"
                  transform={`rotate(${a})`}
                />
              ))}
            </g>
          )}
          <circle
            cx="0"
            cy="0"
            r="11"
            fill={isDaytime ? "var(--k-pop)" : "var(--color-trad)"}
            stroke="var(--color-paper-card)"
            strokeWidth="2"
          />
          <text
            x="0"
            y="4"
            textAnchor="middle"
            className="text-[11px] font-bold pointer-events-none"
            style={{ fill: isDaytime ? "var(--k-pop-ink)" : "var(--k-accent-contrast)" }}
          >
            {isDaytime ? "☉" : "☽"}
          </text>
        </g>

        {/* Center Readout */}
        <text
          x={CX}
          y={CY - 24}
          textAnchor="middle"
          className="text-[11px] font-semibold tracking-wide"
          style={{
            fill: activeKalam ? "var(--color-saffron)" : "var(--k-ink-muted)",
          }}
        >
          {activeKalam
            ? UI_STRINGS.kalams[activeKalam.kind][language]
            : activeHora?.period === "NIGHT"
              ? UI_STRINGS.interactive.nightArc[language]
              : UI_STRINGS.interactive.dayArc[language]}
        </text>
        <text
          x={CX}
          y={CY + 9}
          textAnchor="middle"
          className="fill-ink font-display text-[36px] font-semibold tabular-nums"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {refFormatted.time}
        </text>
        {refFormatted.isNextDay && (
          <text x={CX} y={CY + 24} textAnchor="middle" className="fill-saffron text-[11px] font-semibold">
            {UI_STRINGS.common.nextDay[language]}
          </text>
        )}
        <text
          x={CX}
          y={refFormatted.isNextDay ? CY + 41 : CY + 31}
          textAnchor="middle"
          className="fill-ink text-[13px] font-semibold"
        >
          {activeHora
            ? `${GRAHA_SYMBOL[activeHora.lord]} ${UI_STRINGS.grahas[activeHora.lord][language]} · #${activeHora.number}`
            : ""}
        </text>
        <text
          x={CX}
          y={refFormatted.isNextDay ? CY + 57 : CY + 49}
          textAnchor="middle"
          className="fill-calc text-[12px] font-semibold"
        >
          {activeLagna ? activeLagna.sign.label[language] : ""}
        </text>
      </svg>

      {/* Soft unboxed color legend */}
      <div className="relative mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px] font-medium text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-saffron" aria-hidden="true" />
          {UI_STRINGS.kalams.RAHU_KALAM[language]}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-trad" aria-hidden="true" />
          {UI_STRINGS.kalams.YAMAGANDA[language]}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-calc" aria-hidden="true" />
          {UI_STRINGS.kalams.GULIKA_KALAM[language]}
        </span>
      </div>
    </div>
  );
}
