#!/usr/bin/env node
/**
 * Converts zic output (TZif, RFC 8536) into the compact JSON the engine bundles.
 * Runs inside the pinned build container (see build-tzdb.mjs); deterministic for the same inputs.
 *
 *   node tzif-to-json.mjs <tzdb source dir> <zic output dir> <out.json> <build-info.json>
 *
 * Per zone the JSON keeps exactly what TZif says:
 *   o: local time types [utoffSeconds, isDst (0|1), abbreviation]; type 0 applies before the first transition
 *   t: transition times, UT seconds since 1970, delta-encoded (first absolute, then differences)
 *   i: type index in effect from each transition
 *   f: POSIX TZ footer for instants after the last transition ("" if none)
 * Links (aliases) map to their canonical zone.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [srcDir, zicDir, outPath, buildInfoPath] = process.argv.slice(2);
const DATA_FILES = [
  "africa",
  "antarctica",
  "asia",
  "australasia",
  "etcetera",
  "europe",
  "northamerica",
  "southamerica",
  "backward",
];

function parseTzif(buf) {
  const magic = buf.toString("latin1", 0, 4);
  if (magic !== "TZif") throw new Error("not TZif");
  const version = buf[4];
  if (version < 0x32) throw new Error("TZif v1 only; need v2+ for 64-bit times and the footer");
  const counts = (off) => {
    const c = [0, 1, 2, 3, 4, 5].map((k) => buf.readUInt32BE(off + 20 + 4 * k));
    const [isutcnt, isstdcnt, leapcnt, timecnt, typecnt, charcnt] = c;
    return { isutcnt, isstdcnt, leapcnt, timecnt, typecnt, charcnt };
  };
  const v1 = counts(0);
  let p = 44 + v1.timecnt * 5 + v1.typecnt * 6 + v1.charcnt + v1.leapcnt * 8 + v1.isstdcnt + v1.isutcnt;
  const c = counts(p);
  if (c.leapcnt !== 0) throw new Error("leap-second TZif not expected");
  p += 44;
  const times = [];
  for (let k = 0; k < c.timecnt; k++) times.push(Number(buf.readBigInt64BE(p + 8 * k)));
  p += 8 * c.timecnt;
  const idx = [...buf.subarray(p, p + c.timecnt)];
  p += c.timecnt;
  const rawTypes = [];
  for (let k = 0; k < c.typecnt; k++) {
    rawTypes.push({ utoff: buf.readInt32BE(p), isdst: buf[p + 4], desig: buf[p + 5] });
    p += 6;
  }
  const chars = buf.subarray(p, p + c.charcnt);
  p += c.charcnt + c.isstdcnt + c.isutcnt;
  const abbr = (start) => {
    let end = start;
    while (chars[end] !== 0) end++;
    return chars.toString("latin1", start, end);
  };
  const types = rawTypes.map((t) => [t.utoff, t.isdst ? 1 : 0, abbr(t.desig)]);
  if (buf[p] !== 0x0a) throw new Error("missing footer");
  const footerEnd = buf.indexOf(0x0a, p + 1);
  const footer = buf.toString("latin1", p + 1, footerEnd);
  return { types, times, idx, footer };
}

/** Zone and Link names from the tzdb source files (zic also accepts the abbreviations Z and L). */
function namesFromSources() {
  const zones = new Set();
  const links = new Map();
  for (const f of DATA_FILES) {
    for (const raw of readFileSync(join(srcDir, f), "latin1").split("\n")) {
      const line = raw.replace(/#.*/, "");
      const z = /^Z(?:one?)?\s+(\S+)/.exec(line);
      if (z) zones.add(z[1]);
      const l = /^L(?:ink?)?\s+(\S+)\s+(\S+)/.exec(line);
      if (l) links.set(l[2], l[1]);
    }
  }
  const canonical = (name) => {
    let n = name;
    for (let hops = 0; links.has(n); hops++) {
      if (hops > 10) throw new Error(`link loop at ${name}`);
      n = links.get(n);
    }
    return n;
  };
  const resolvedLinks = {};
  for (const name of [...links.keys()].sort()) {
    const target = canonical(name);
    if (!zones.has(target)) throw new Error(`link ${name} -> ${target}: no such zone`);
    resolvedLinks[name] = target;
  }
  return { zones: [...zones].sort(), links: resolvedLinks };
}

const { zones, links } = namesFromSources();
const out = {};
for (const name of zones) {
  const { types, times, idx, footer } = parseTzif(readFileSync(join(zicDir, name)));
  const t = times.map((v, k) => (k === 0 ? v : v - times[k - 1]));
  out[name] = { o: types, t, i: idx, f: footer };
}

const version = readFileSync(join(srcDir, "version"), "latin1").trim();
const build = JSON.parse(readFileSync(buildInfoPath, "utf-8"));
const json = { version, build, zones: out, links };
writeFileSync(outPath, JSON.stringify(json) + "\n");
console.log(`tzdb ${version}: ${zones.length} zones, ${Object.keys(links).length} links`);
