# Bundled time zone database

`tzdb.json` is the IANA time zone database, release **2026f** (2026-10-27), compiled for the engine by `build-tzdb.mjs`. The engine reads its version at runtime (`BUNDLED_TZDB.version`) and puts it in `CalculationRecord.tzdbVersion`. The browser's `Intl` time zone data is never used for conversions.

## Source
| File | SHA-256 | From |
|---|---|---|
| tzdata2026f.tar.gz (483,310 B) | `01b4a91cec5167ed48c11e8ab78f2048cead78ce94b0cafcad0ae8c5a3044d3d` | https://data.iana.org/time-zones/releases/ |
| tzcode2026f.tar.gz (329,832 B) | `5a18da01393679ef2559214dc687563f7f3d05691f6f58b7fbc0166f3e796cd6` | same |

Both `.asc` signatures were checked on 2026-12-24: a good signature from RSA key `7E37 92A9 D8AC F7D6 33BC 1588 ED97 E90E 62AA 7E34` (Paul Eggert, tz coordinator; the key was fetched from keys.openpgp.org). The release files do not print that fingerprint, so it was not cross-checked against an IANA page. The pinned SHA-256 values are what the build enforces.

Licence: the tz code and data are in the public domain (`LICENSE` in the release).

## Build
`node packages/engine/tzdb/build-tzdb.mjs` downloads both tarballs into `tzdb/.cache/` (gitignored; set `KAALORA_TZ_SRC` to use another folder) and checks their hashes. It then runs these steps in the digest-pinned build image that also builds the WASM:
1. Build `zic` from tzcode 2026f.
2. Compile the main data files (`africa antarctica asia australasia etcetera europe northamerica southamerica backward`) with `zic -b slim`. `backzone` is not used; that matches the default IANA build.
3. Convert the TZif output (RFC 8536) to JSON with `tzif-to-json.mjs`.

The output is byte-reproducible: `--check` rebuilds it and compares, and CI runs that check (`tzdb-reproducible`). Result: 344 zones and 253 links, 244,050 B (SHA-256 `bb91e47e…af18aa79`).

## Format
For each zone the JSON holds:
- `o`: the local time types as `[utoffSeconds, isDst, abbreviation]`. Type 0 applies before the first transition.
- `t`: the transitions, in UT seconds since 1970, delta-encoded.
- `i`: the type that starts at each transition.
- `f`: the TZif POSIX footer, which governs instants after the last transition, e.g. `EST5EDT,M3.2.0,M11.1.0`.

`links` maps each alias to its canonical zone, e.g. `Asia/Calcutta` → `Asia/Kolkata`.

## Updating
To move to a new release:
1. Download it and verify its signatures.
2. Change `TZ_VERSION` and both hashes in `build-tzdb.mjs`, then rebuild.
3. Review the NEWS entries and the ICU cross-check in `test/tzdb.test.ts`, which lists the zones that differ from Node's ICU data.
4. Log the update in STATUS.

An update changes results for the zones that changed, so it is a logged decision, like the ephemeris files.
