# Bundled Swiss Ephemeris data files (decision R0.3, 2026-12-20)

| File | Covers | Bytes | SHA-256 | Upstream commit | Header |
|---|---|---|---|---|---|
| `sepl_18.se1` | planets, 1800-2400 | 864,591 | `9F057B316B1890A7F9340D0BF92DB96EDBAB4939DBCC54762B62F6A70A059EB0` | aloistr/swisseph `bab4682` (2026-11-21) | SWISSEPH 3, based on JPL DE441 |
| `semo_18.se1` | Moon, 1800-2400 | 1,304,771 | `1CA07BD67C24374D77226180C20A4F9996CBA013697894810518E7EB582CA4F7` | aloistr/swisseph `cae9ecd` (2026-05-29) | SWISSEPH 3, based on JPL DE441 |

- Source: https://github.com/aloistr/swisseph/tree/master/ephe (Astrodienst's download page points there).
- Licence: part of Swiss Ephemeris, used under AGPL-3.0 like the library (see `../native/swisseph/LICENSE`).
- Read by Swiss Ephemeris 2.10.03 (our WASM build). Upstream states the DE441 rebuild remains compatible with Swiss Ephemeris 2.
- Why DE441, not the DE431 files of the 2.10 line: the golden fixtures were generated with these files (they match to 0.0015″; DE431 matches to 0.0028″). They also come from the same JPL solution as Horizons (R1.4). DE431 and DE441 differ by at most 0.031″ for 1900-2100. Evidence: `docs/accuracy/R0.3_de431_vs_de441.md`.
- Outside 1800-2400 Swiss Ephemeris falls back to Moshier; the engine reports `MOSHIER` in that case.
- Changing these files is a logged decision; regenerate the golden fixtures only with `reference/generate_fixture.py`.
