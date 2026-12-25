/**
 * R0 debug page: loads the Swiss Ephemeris WASM, computes the 9 grahas for the golden-fixture
 * instant, sun events and two solver events (R0.4, R0.5), and shows timings, offline state (R0.7),
 * the difference from the golden fixture and an output hash for the
 * cross-browser check (R0.6). Rendering only; all numbers come from the engine.
 */
import { CYCLE_STEP_MINUTES, lagnaSignIndexFn, tithiIndexFn } from "@kaalora/engine/events/cycles";
import { nextChange } from "@kaalora/engine/events/solver";
import { siderealGrahas } from "@kaalora/engine/ephemeris/grahas";
import { SwissEph } from "@kaalora/engine/ephemeris/swe";
import { sunEvents } from "@kaalora/engine/panchang/sun";
import { BUNDLED_TZDB } from "@kaalora/engine/time/bundledTzdb";
import { instantFromJdUt, jdUtFromInstant } from "@kaalora/engine/time/julian";
import { jdUtFromLocal } from "@kaalora/engine/time/local";
import type { Place } from "@kaalora/engine/types";
import wasmUrl from "@kaalora/engine/wasm/swisseph.wasm?url";
import semoUrl from "@kaalora/engine/ephe/semo_18.se1?url";
import seplUrl from "@kaalora/engine/ephe/sepl_18.se1?url";
import golden from "../../../../fixtures/golden/mumbai_2026-12-18.json";

/** Fetches the bundled .se1 files; returns {} (Moshier fallback) if any is unavailable. */
async function fetchEphemerisFiles(): Promise<Record<string, Uint8Array>> {
  try {
    const entries = await Promise.all(
      [
        ["sepl_18.se1", seplUrl],
        ["semo_18.se1", semoUrl],
      ].map(async ([name, url]) => {
        const res = await fetch(url as string);
        if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
        return [name as string, new Uint8Array(await res.arrayBuffer())] as const;
      }),
    );
    return Object.fromEntries(entries);
  } catch {
    return {};
  }
}

/** The golden moment as a user would enter it: wall time in the place's zone (R0.8 tzdb). */
const LOCAL_DATE_TIME = "2026-12-18T14:30";
const out = document.getElementById("out") as HTMLElement;

/** FNV-1a 32-bit over the exact doubles; works in insecure (LAN http) contexts, unlike crypto.subtle. */
function fnv1a(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/**
 * Whether this page load came through the service worker, and the browser's network state.
 * Service workers need a secure context (HTTPS or localhost); plain LAN http has none.
 */
function offlineStatus(): string {
  const network = navigator.onLine ? "network: online" : "network: offline";
  if (!window.isSecureContext) return `no service worker (insecure context); ${network}`;
  if (!("serviceWorker" in navigator)) return `service workers unsupported; ${network}`;
  const sw = navigator.serviceWorker.controller
    ? "served by service worker (works offline)"
    : "service worker installing; reload once to go offline-ready";
  return `${sw}; ${network}`;
}

const esc = (s: string): string =>
  s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c] ?? c);

async function run(): Promise<void> {
  const t0 = performance.now();
  const ephemerisFiles = await fetchEphemerisFiles();
  const swe = await SwissEph.load({ locateFile: () => wasmUrl, ephemerisFiles });
  const loadMs = performance.now() - t0;

  const t1 = performance.now();
  const place = golden.dayReport.query.place as Place;
  const moment = jdUtFromLocal(BUNDLED_TZDB, place.timeZone, LOCAL_DATE_TIME);
  const result = siderealGrahas(swe, moment.jdUt, {
    ayanamsha: "LAHIRI",
    node: "MEAN",
    ephemeris: "SWIEPH",
  });
  const computeMs = performance.now() - t1;

  // R0.4: sun events for the fixture day (search from local midnight, Mumbai, SUN-LIMB-NOREFR).
  const sun = sunEvents(
    swe,
    jdUtFromLocal(BUNDLED_TZDB, place.timeZone, `${golden.dayReport.query.localDate}T00:00`).jdUt,
    place,
    "SUN-LIMB-NOREFR",
  );
  const sunRows: Array<[string, number | null, string | null]> = [
    ["Sunrise", sun.sunriseJdUt, golden.dayReport.sun.sunrise],
    ["Sunset", sun.sunsetJdUt, golden.dayReport.sun.sunset],
    ["Next sunrise", sun.nextSunriseJdUt, golden.dayReport.sun.nextSunrise],
  ];

  // R0.5: first tithi change and first lagna-sign change after sunrise, searched for up to 2 days.
  const from = sun.sunriseJdUt ?? moment.jdUt;
  const tithiEnd = nextChange(tithiIndexFn(swe, "LAHIRI"), from, from + 2, {
    stepMinutes: CYCLE_STEP_MINUTES.tithi,
  });
  const lagnaChange = nextChange(lagnaSignIndexFn(swe, place, "LAHIRI"), from, from + 2, {
    stepMinutes: CYCLE_STEP_MINUTES.lagnaSign,
  });
  const eventRows: Array<[string, number | null, string | null]> = [
    ...sunRows,
    ["Tithi end", tithiEnd?.jdUt ?? null, golden.dayReport.panchang.tithi[0]?.end ?? null],
    ["Lagna change", lagnaChange?.jdUt ?? null, golden.dayReport.lagnaSpans[0]?.end ?? null],
  ];

  const exact = [
    ...result.grahas.map(
      (g) => `${g.graha}:${g.lonDeg.toPrecision(17)}:${g.lonSpeedDegPerDay.toPrecision(17)}`,
    ),
    ...eventRows.map(([label, jd]) => `${label}:${jd === null ? "null" : jd.toPrecision(17)}`),
  ];
  const hash = fnv1a(exact.join("|"));
  const eventHtml = eventRows
    .map(([label, jd, ref]) => {
      const d = jd === null || ref === null ? Number.NaN : (jd - jdUtFromInstant(ref)) * 86400;
      return `<tr><td>${label}</td><td>${jd === null ? "none" : esc(instantFromJdUt(jd))}</td><td>${d.toFixed(2)}</td></tr>`;
    })
    .join("");

  let maxArcsec = 0;
  const rows = result.grahas
    .map((g, i) => {
      const ref = golden.momentReport.grahas[i]?.longitude ?? Number.NaN;
      const dArcsec = Math.abs(((((g.lonDeg - ref) % 360) + 540) % 360) - 180) * 3600;
      maxArcsec = Math.max(maxArcsec, dArcsec);
      return `<tr><td>${g.graha}</td><td>${g.lonDeg.toFixed(6)}</td><td>${g.lonSpeedDegPerDay.toFixed(6)}</td><td>${dArcsec.toFixed(3)}</td></tr>`;
    })
    .join("");

  // Tolerance follows the ephemeris actually used (R0.2): 1″ with .se1 files, 5″ with Moshier.
  const toleranceArcsec = result.ephemerisUsed === "SWIEPH" ? 1 : 5;
  const pass = maxArcsec <= toleranceArcsec;
  out.innerHTML = `
    <dl>
      <dt>tzdb (bundled)</dt><dd class="mono">${esc(BUNDLED_TZDB.version)}: ${esc(LOCAL_DATE_TIME)} ${esc(place.timeZone)} = ${esc(moment.instant)} (${esc(moment.utcInstant)})</dd>
      <dt>Swiss Ephemeris</dt><dd class="mono">${esc(swe.version())}</dd>
      <dt>Ephemeris used</dt><dd class="mono">${result.ephemerisUsed}</dd>
      <dt>WASM load + init</dt><dd class="mono">${loadMs.toFixed(1)} ms</dd>
      <dt>9 grahas compute</dt><dd class="mono">${computeMs.toFixed(2)} ms</dd>
      <dt>Output hash</dt><dd class="mono"><strong>${hash}</strong></dd>
      <dt>Max Δ vs golden</dt><dd class="mono ${pass ? "ok" : "bad"}">${maxArcsec.toFixed(4)}″ (tolerance ${toleranceArcsec}″ ${result.ephemerisUsed}) ${pass ? "PASS" : "FAIL"}</dd>
      <dt>.se1 files loaded</dt><dd class="mono">${esc(swe.ephemerisFiles.join(", ") || "none (Moshier fallback)")}</dd>
      <dt>Offline (R0.7)</dt><dd class="mono">${esc(offlineStatus())}</dd>
      <dt>User agent</dt><dd class="mono">${esc(navigator.userAgent)}</dd>
    </dl>
    <table>
      <thead><tr><th>Graha</th><th>Sidereal lon °</th><th>Speed °/day</th><th>Δ golden ″</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <table>
      <thead><tr><th>Event (SUN-LIMB-NOREFR)</th><th>UTC</th><th>Δ golden s</th></tr></thead>
      <tbody>${eventHtml}</tbody>
    </table>`;
}

run().catch((err: unknown) => {
  out.innerHTML = `<p class="bad">Failed: ${esc(String(err))}</p>`;
});
