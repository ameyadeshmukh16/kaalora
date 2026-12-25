# Dependencies and licences

KAALORA is AGPL-3.0. Every dependency must have a licence compatible with that. Add a row when you add a dependency.

## Runtime (shipped)
| Package | Version | Licence | Why |
|---|---|---|---|
| Swiss Ephemeris (C source, vendored, compiled to WASM) | 2.10.03 | AGPL-3.0 (dual licence; AGPL chosen) | Ephemeris, houses, rise/set |
| Workbox runtime (workbox-precaching, -routing, -core; bundled into `sw.js` by vite-plugin-pwa) | 7.4.1 | MIT | Offline service worker (R0.7) |
| react, react-dom (with scheduler 0.28.0) | 19.3.1 | MIT | UI (`apps/web`, R1.6) |
| lucide-react | 1.96.0 | ISC | Icons (R1.6) |
| @fontsource/mukta, @fontsource/tiro-devanagari-marathi, @fontsource/ibm-plex-mono | 5.3.1, 5.3.1, 5.3.2 | OFL-1.1 (font files) | Self-hosted fonts, bundled so the app works offline (R1.6). Mukta for text; Tiro Devanagari Marathi for display headings in both scripts (replaced Lora with the Mandir gold design) |

## Development only (not shipped)
| Package | Version | Licence | Why |
|---|---|---|---|
| emscripten/emsdk (Docker image, digest-pinned in `native/build-wasm.mjs`) | 7.0.5 | MIT / University of Illinois NCSA (Emscripten); compiler output is not encumbered | Compiles Swiss Ephemeris to WASM |
| vite | 8.4.4 | MIT | PWA build and the R0 debug page (`apps/web`) |
| @vitejs/plugin-react | 6.4.0 | MIT | JSX/React build (R1.6) |
| tailwindcss, @tailwindcss/vite | 4.3.5 | MIT | Styling; compiled to static CSS at build time (R1.6) |
| @types/react, @types/react-dom | 19.3.4, 19.3.0 | MIT | React types |
| eslint-plugin-react-hooks | 7.1.1 | MIT | Lint rules for hooks (`apps/web/src`) |
| vite-plugin-pwa (with workbox-build 7.4.1) | 2.0.0 | MIT | Generates the service worker and web manifest (R0.7) |
| GitHub Actions: configure-pages, upload-pages-artifact, deploy-pages | v6, v5, v5 | MIT | HTTPS debug deployment for phone checks |
| typescript | 6.0.3 | Apache-2.0 | Type checking. Pinned below 6.1 because typescript-eslint 8.76 supports `<6.1.0` |
| vitest | 5.1.2 | MIT | Tests |
| astronomy-engine (`packages/engine` devDependency, no dependencies of its own) | 2.1.19 | MIT | Independent cross-check of the engine (R1.5); tests and reports only, never imported by `src/` |
| eslint, @eslint/js | 10.17.0, 10.0.1 | MIT | Lint |
| typescript-eslint | 8.76.0 | MIT | Lint rules for TS |
| prettier | 3.10.3 | MIT | Formatting |
| @types/node | 26.6.12 | MIT | Node types for tests |

## Reference scripts (Python, not shipped)
| Package | Version | Licence | Why |
|---|---|---|---|
| pyswisseph | 2.10.3.2 | AGPL-3.0 | Golden fixture generator. Verified in a Python 3.12 venv (`reference/.venv`) |

## Data (bundled, decision R0.3)
| File | Size | Licence | Source |
|---|---|---|---|
| sepl_18.se1 (DE441) | 864,591 B | AGPL-3.0 (Swiss Ephemeris) | aloistr/swisseph `bab4682`; details and SHA-256 in `packages/engine/ephe/SOURCE.md` |
| semo_18.se1 (DE441) | 1,304,771 B | AGPL-3.0 (Swiss Ephemeris) | aloistr/swisseph `cae9ecd` |
| tzdb.json (IANA tzdb 2026f, decision R0.8) | 244,050 B | Public domain (IANA tz code and data) | Built from tzdata/tzcode 2026f by `packages/engine/tzdb/build-tzdb.mjs`; see `tzdb/SOURCE.md` |
