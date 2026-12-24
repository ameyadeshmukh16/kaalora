#!/usr/bin/env node
/**
 * Builds the bundled IANA time zone database (R0.8) from the official release, reproducibly:
 * downloads the pinned tzcode and tzdata tarballs, checks their SHA-256, then in the pinned build
 * image compiles zic from that same tzcode, runs it on the data, and converts the TZif output to
 * packages/engine/tzdb/tzdb.json (see tzif-to-json.mjs).
 *
 *   node packages/engine/tzdb/build-tzdb.mjs           # build tzdb.json
 *   node packages/engine/tzdb/build-tzdb.mjs --check   # rebuild into a temp dir and compare bytes
 *
 * Updating the release: change TZ_VERSION and both hashes (verify the .asc signatures first; see
 * SOURCE.md), rebuild, and log the update in STATUS.md.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const BUILD_IMAGE =
  "emscripten/emsdk:7.0.5@sha256:b65cf3fb6a6737d45401458342164e1e5a1f20b5917bc4dc6c445bae6a0f10c1";
const TZ_VERSION = "2026f";
const TARBALLS = {
  [`tzcode${TZ_VERSION}.tar.gz`]: "5a18da01393679ef2559214dc687563f7f3d05691f6f58b7fbc0166f3e796cd6",
  [`tzdata${TZ_VERSION}.tar.gz`]: "01b4a91cec5167ed48c11e8ab78f2048cead78ce94b0cafcad0ae8c5a3044d3d",
};
const RELEASES_URL = "https://data.iana.org/time-zones/releases/";
/** zic flags: slim TZif, so instants after the last transition follow the POSIX footer rule. */
const ZIC_FLAGS = ["-b", "slim"];
const DATA_FILES = "africa antarctica asia australasia etcetera europe northamerica southamerica backward";

const repoRoot = resolve(fileURLToPath(new URL("../../../", import.meta.url)));
const tzdbDir = join(repoRoot, "packages/engine/tzdb");
const cacheDir = process.env.KAALORA_TZ_SRC ?? join(tzdbDir, ".cache");
const check = process.argv.includes("--check");

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

async function fetchTarballs() {
  mkdirSync(cacheDir, { recursive: true });
  for (const [name, want] of Object.entries(TARBALLS)) {
    const path = join(cacheDir, name);
    if (!existsSync(path)) {
      const res = await fetch(RELEASES_URL + name);
      if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
      writeFileSync(path, Buffer.from(await res.arrayBuffer()));
    }
    const got = sha256(readFileSync(path));
    if (got !== want) throw new Error(`${name}: sha256 ${got}, expected ${want}`);
  }
}

await fetchTarballs();
const outDir = check ? mkdtempSync(join(repoRoot, ".tzdb-check-")) : tzdbDir;
try {
  const buildInfo = {
    source: `${RELEASES_URL} (IANA)`,
    tarballs: TARBALLS,
    zic: `zic from tzcode${TZ_VERSION}, flags ${ZIC_FLAGS.join(" ")}`,
    image: BUILD_IMAGE,
  };
  writeFileSync(join(outDir, ".build-info.json"), JSON.stringify(buildInfo));
  const script = [
    "set -eu",
    "mkdir -p /w/zi && cd /w",
    `tar -xzf /src/tzcode${TZ_VERSION}.tar.gz`,
    `tar -xzf /src/tzdata${TZ_VERSION}.tar.gz`,
    "make -s zic >/dev/null",
    `./zic ${ZIC_FLAGS.join(" ")} -d /w/zi ${DATA_FILES}`,
    "node /scripts/tzif-to-json.mjs /w /w/zi /out/tzdb.json /out/.build-info.json",
  ].join("\n");
  execFileSync(
    "docker",
    [
      "run",
      "--rm",
      "-v",
      `${cacheDir}:/src:ro`,
      "-v",
      `${tzdbDir}:/scripts:ro`,
      "-v",
      `${outDir}:/out`,
      BUILD_IMAGE,
      "sh",
      "-c",
      script,
    ],
    { stdio: "inherit" },
  );
  rmSync(join(outDir, ".build-info.json"));

  const built = readFileSync(join(outDir, "tzdb.json"));
  console.log(`tzdb.json ${built.length} bytes, sha256 ${sha256(built)}`);
  if (check) {
    const same = sha256(readFileSync(join(tzdbDir, "tzdb.json"))) === sha256(built);
    console.log(
      same ? "OK   tzdb.json matches the committed file" : "DIFF tzdb.json differs from the committed file",
    );
    if (!same) process.exitCode = 1;
  }
} finally {
  if (check) rmSync(outDir, { recursive: true, force: true });
}
