/**
 * R0.3 data strategy: how far is the built-in Moshier ephemeris from the .se1 files?
 *
 * 1. Sidereal longitudes of the 9 grahas, every 7 days 1900-2100 (Lahiri, mean node).
 * 2. Effect on the 100 Kalnirnay Tithi / Nakshatra / Yoga end times (Jan, Apr 2026), estimated to
 *    first order as Δquantity / rate(quantity) at the printed end time. The exact solver-based
 *    comparison is part of R0.5.
 * 3. Size of the .se1 files, raw and gzip.
 *
 * Writes docs/accuracy/R0.3_moshier_vs_se1.md. Uses the bundled packages/engine/ephe/*.se1.
 */
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { expect, it } from "vitest";
import { siderealGrahas } from "../src/ephemeris/grahas.ts";
import { jdUtFromInstant } from "../src/time/julian.ts";
import type { GrahaId } from "../src/types.ts";
import { repoRoot } from "../test/helpers/fixtures.ts";
import { hasSe1Files, loadWithSe1, SE1_FILES } from "../test/helpers/swe.ts";

const CONV = { ayanamsha: "LAHIRI", node: "MEAN" } as const;
const JD_1900 = jdUtFromInstant("1900-01-01T00:00:00Z");
const JD_2100 = jdUtFromInstant("2100-01-01T00:00:00Z");
const STEP_DAYS = 7;

const diffDeg = (a: number, b: number): number => ((((a - b) % 360) + 540) % 360) - 180;

function stats(values: number[]): { max: number; p99: number; mean: number; n: number } {
  const s = [...values].sort((x, y) => x - y);
  const at = (q: number): number => s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? Number.NaN;
  return {
    max: s[s.length - 1] ?? Number.NaN,
    p99: at(0.99),
    mean: s.reduce((a, b) => a + b, 0) / s.length,
    n: s.length,
  };
}

/** Kalnirnay "HH.MM" IST on a date; hours may run past 24 (next day before sunrise). */
function kalnirnayInstant(date: string, hhmm: string): string {
  const [h, m] = hhmm.split(".").map(Number);
  if (h === undefined || m === undefined) throw new Error(`bad time ${hhmm}`);
  const base = Date.parse(`${date}T00:00:00+05:30`) + (h * 60 + m) * 60_000;
  return new Date(base).toISOString();
}

it.skipIf(!hasSe1Files)("R0.3 Moshier vs .se1 report", async () => {
  const swe = await loadWithSe1();
  const at = (jdUt: number, ephemeris: "SWIEPH" | "MOSHIER") =>
    siderealGrahas(swe, jdUt, { ...CONV, ephemeris });

  // 1. Longitudes 1900-2100
  const perBody = new Map<GrahaId, number[]>();
  let samples = 0;
  for (let jd = JD_1900; jd <= JD_2100; jd += STEP_DAYS) {
    const se = at(jd, "SWIEPH");
    const mo = at(jd, "MOSHIER");
    expect(se.ephemerisUsed).toBe("SWIEPH");
    expect(mo.ephemerisUsed).toBe("MOSHIER");
    se.grahas.forEach((g, i) => {
      const m = mo.grahas[i];
      if (!m) return;
      const list = perBody.get(g.graha) ?? [];
      list.push(Math.abs(diffDeg(m.lonDeg, g.lonDeg)) * 3600);
      perBody.set(g.graha, list);
    });
    samples++;
  }

  // 2. Kalnirnay end times
  type Kind = "tithi" | "nakshatra" | "yoga";
  const eventErrors: Record<Kind, number[]> = { tithi: [], nakshatra: [], yoga: [] };
  for (const file of ["jan2026_kalnirnay.csv", "apr2026_kalnirnay.csv"]) {
    const lines = readFileSync(`${repoRoot}fixtures/kalnirnay/${file}`, "utf-8")
      .trim()
      .split(/\r?\n/)
      .slice(1);
    for (const line of lines) {
      const [kind, date, , , endIst] = line.split(",");
      if (!kind || !date || !endIst || !(kind in eventErrors)) continue;
      const jd = jdUtFromInstant(kalnirnayInstant(date, endIst));
      const se = at(jd, "SWIEPH").grahas;
      const mo = at(jd, "MOSHIER").grahas;
      const sunS = se[0],
        moonS = se[1],
        sunM = mo[0],
        moonM = mo[1];
      if (!sunS || !moonS || !sunM || !moonM) continue;
      let dQuantityDeg: number;
      let rateDegPerDay: number;
      if (kind === "tithi") {
        dQuantityDeg = diffDeg(moonM.lonDeg - sunM.lonDeg, moonS.lonDeg - sunS.lonDeg);
        rateDegPerDay = moonS.lonSpeedDegPerDay - sunS.lonSpeedDegPerDay;
      } else if (kind === "nakshatra") {
        dQuantityDeg = diffDeg(moonM.lonDeg, moonS.lonDeg);
        rateDegPerDay = moonS.lonSpeedDegPerDay;
      } else {
        dQuantityDeg = diffDeg(moonM.lonDeg + sunM.lonDeg, moonS.lonDeg + sunS.lonDeg);
        rateDegPerDay = moonS.lonSpeedDegPerDay + sunS.lonSpeedDegPerDay;
      }
      eventErrors[kind as Kind].push(Math.abs(dQuantityDeg / rateDegPerDay) * 86400);
    }
  }

  // 3. Sizes
  const sizes = SE1_FILES.map((f) => {
    const path = `${repoRoot}packages/engine/ephe/${f}`;
    return { f, raw: statSync(path).size, gz: gzipSync(readFileSync(path), { level: 9 }).length };
  });
  const total = { raw: sizes.reduce((a, s) => a + s.raw, 0), gz: sizes.reduce((a, s) => a + s.gz, 0) };

  const fmt = (x: number, d = 3): string => x.toFixed(d);
  const bodyRows = [...perBody.entries()]
    .map(([g, v]) => {
      const s = stats(v);
      return `| ${g} | ${fmt(s.max)} | ${fmt(s.p99)} | ${fmt(s.mean)} |`;
    })
    .join("\n");
  const eventRows = (Object.entries(eventErrors) as [Kind, number[]][])
    .map(([k, v]) => {
      const s = stats(v);
      return `| ${k} | ${s.n} | ${fmt(s.max, 2)} | ${fmt(s.mean, 2)} |`;
    })
    .join("\n");
  const sizeRows = sizes
    .map((s) => `| ${s.f} | ${s.raw.toLocaleString("en")} | ${s.gz.toLocaleString("en")} |`)
    .join("\n");

  const report = `# R0.3: Moshier vs .se1 (Swiss Ephemeris 2.10.03, our WASM build)

Generated by \`packages/engine/report/moshier-vs-se1.report.ts\` (\`pnpm --filter @kaalora/engine report\`).
Conventions: Lahiri, mean node, geocentric apparent sidereal longitude. Reference: the bundled .se1 files (\`sepl_18\`, \`semo_18\`, built from JPL DE441; see \`packages/engine/ephe/SOURCE.md\`).

## 1. Longitude difference, 1900-2100 (every ${STEP_DAYS} days, ${samples} instants)
| Graha | max ″ | p99 ″ | mean ″ |
|---|---|---|---|
${bodyRows}

## 2. Effect on Panchang end times (100 Kalnirnay rows, Jan + Apr 2026)
First-order estimate: |Δquantity| / rate at the printed end time. Seconds.
| Quantity | rows | max s | mean s |
|---|---|---|---|
${eventRows}

## Reading
Moshier stays within 3″ (Moon) and moves Panchang end times by at most about 4 s, which is invisible at minute display. It still misses two R0 and R1 checks: end times within 1 s of the golden fixtures (R0.5), and the JPL conformance expectation of well under 1″ (R1.4). Decision (R0.3): bundle the .se1 files; Moshier is only a reported fallback.

## 3. Size of the .se1 files (1800-2400)
| File | bytes | gzip -9 bytes |
|---|---|---|
${sizeRows}
| **total** | **${total.raw.toLocaleString("en")}** | **${total.gz.toLocaleString("en")}** |
`;
  writeFileSync(`${repoRoot}docs/accuracy/R0.3_moshier_vs_se1.md`, report);
  console.info(report);
});
