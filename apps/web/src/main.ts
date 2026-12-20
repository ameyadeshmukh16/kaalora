/**
 * R0 debug page: loads the Swiss Ephemeris WASM, computes the 9 grahas for the golden-fixture
 * instant, and shows timings, the difference from the golden fixture and an output hash for the
 * cross-browser check (R0.6). Rendering only; all numbers come from the engine.
 */
import { siderealGrahas } from "@kaalora/engine/ephemeris/grahas";
import { SwissEph } from "@kaalora/engine/ephemeris/swe";
import { jdUtFromInstant } from "@kaalora/engine/time/julian";
import wasmUrl from "@kaalora/engine/wasm/swisseph.wasm?url";
import golden from "../../../fixtures/golden/mumbai_2026-12-18.json";

const INSTANT = "2026-12-18T14:30:00+05:30";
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

const esc = (s: string): string =>
  s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c] ?? c);

async function run(): Promise<void> {
  const t0 = performance.now();
  const swe = await SwissEph.load({ locateFile: () => wasmUrl });
  const loadMs = performance.now() - t0;

  const t1 = performance.now();
  const result = siderealGrahas(swe, jdUtFromInstant(INSTANT), {
    ayanamsha: "LAHIRI",
    node: "MEAN",
    ephemeris: "MOSHIER",
  });
  const computeMs = performance.now() - t1;

  const exact = result.grahas.map(
    (g) => `${g.graha}:${g.lonDeg.toPrecision(17)}:${g.lonSpeedDegPerDay.toPrecision(17)}`,
  );
  const hash = fnv1a(exact.join("|"));

  let maxArcsec = 0;
  const rows = result.grahas
    .map((g, i) => {
      const ref = golden.momentReport.grahas[i]?.longitude ?? Number.NaN;
      const dArcsec = Math.abs(((((g.lonDeg - ref) % 360) + 540) % 360) - 180) * 3600;
      maxArcsec = Math.max(maxArcsec, dArcsec);
      return `<tr><td>${g.graha}</td><td>${g.lonDeg.toFixed(6)}</td><td>${g.lonSpeedDegPerDay.toFixed(6)}</td><td>${dArcsec.toFixed(3)}</td></tr>`;
    })
    .join("");

  const pass = maxArcsec <= 5;
  out.innerHTML = `
    <dl>
      <dt>Swiss Ephemeris</dt><dd class="mono">${esc(swe.version())}</dd>
      <dt>Ephemeris used</dt><dd class="mono">${result.ephemerisUsed}</dd>
      <dt>WASM load + init</dt><dd class="mono">${loadMs.toFixed(1)} ms</dd>
      <dt>9 grahas compute</dt><dd class="mono">${computeMs.toFixed(2)} ms</dd>
      <dt>Output hash</dt><dd class="mono"><strong>${hash}</strong></dd>
      <dt>Max Δ vs golden</dt><dd class="mono ${pass ? "ok" : "bad"}">${maxArcsec.toFixed(3)}″ (tolerance 5″ Moshier) ${pass ? "PASS" : "FAIL"}</dd>
      <dt>User agent</dt><dd class="mono">${esc(navigator.userAgent)}</dd>
    </dl>
    <table>
      <thead><tr><th>Graha</th><th>Sidereal lon °</th><th>Speed °/day</th><th>Δ golden ″</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

run().catch((err: unknown) => {
  out.innerHTML = `<p class="bad">Failed: ${esc(String(err))}</p>`;
});
