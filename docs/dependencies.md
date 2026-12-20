# Dependencies and licences

KAALORA is AGPL-3.0. Every dependency must have a licence compatible with that. Add a row when you add a dependency.

## Runtime (shipped)
| Package | Version | Licence | Why |
|---|---|---|---|
| Swiss Ephemeris (C source, vendored, compiled to WASM) | 2.10.03 | AGPL-3.0 (dual licence; AGPL chosen) | Ephemeris, houses, rise/set |

## Development only (not shipped)
| Package | Version | Licence | Why |
|---|---|---|---|
| emscripten/emsdk (Docker image, digest-pinned in `native/build-wasm.mjs`) | 7.0.5 | MIT / University of Illinois NCSA (Emscripten); compiler output is not encumbered | Compiles Swiss Ephemeris to WASM |
| vite | 8.4.4 | MIT | Debug page and later the PWA build (`apps/web`) |
| typescript | 6.0.3 | Apache-2.0 | Type checking. Pinned below 6.1 because typescript-eslint 8.76 supports `<6.1.0` |
| vitest | 5.1.2 | MIT | Tests |
| eslint, @eslint/js | 10.17.0, 10.0.1 | MIT | Lint |
| typescript-eslint | 8.76.0 | MIT | Lint rules for TS |
| prettier | 3.10.3 | MIT | Formatting |
| @types/node | 26.6.12 | MIT | Node types for tests |

## Reference scripts (Python, not shipped)
| Package | Version | Licence | Why |
|---|---|---|---|
| pyswisseph | 2.10.3.2 | AGPL-3.0 | Golden fixture generator. Verified in a Python 3.12 venv (`reference/.venv`) |

## Data (not committed until R0.3)
| File | Size | SHA-256 | Source |
|---|---|---|---|
| sepl_18.se1 | 864,591 B | 9F057B31…A059EB0 | github.com/aloistr/swisseph `master/ephe` (Astrodienst moved downloads there) |
| semo_18.se1 | 1,304,771 B | 1CA07BD6…582CA4F7 | same |
