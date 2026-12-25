# KAALORA

A free, offline-capable Vedic Panchang and astrology app built on a deterministic calculation engine (Swiss Ephemeris, Lahiri sidereal), where every result is reproducible and every difference from other sources is explained or openly marked unresolved.

**Status:** R0 (calculation spike) done; R1 (daily Panchang and planets) in progress, with the UI integrated (R1.6).

## Why
Built first for one real user: a practitioner in Mumbai who today relies on the printed Kalnirnay and the AstroSage app. KAALORA aims to give him the same numbers (or explain why not), for his own town, in English and Marathi, without ads or paywalls.

## What already exists
- A locked design brief after two external review rounds (kept outside this repo).
- Kalnirnay reconciliation pilot: 100 Panchang end times and 350 sunrise/sunset values from two editions compared with Swiss Ephemeris. Findings: Lahiri ayanamsha; a steady ~1.2-minute offset on end times (unresolved); Kalnirnay sunrise = upper limb, no refraction, at the edition's city. Data in `fixtures/kalnirnay/`.
- Engine API contract: `packages/engine/src/types.ts`.
- Reference fixture generator (Python, pyswisseph) and golden fixtures: `reference/`, `fixtures/golden/`.
- Handoffs: `docs/handoff/BUILD_HANDOFF.md` (Claude Code) and `docs/handoff/AI_STUDIO_HANDOFF.md` (UI in Google AI Studio).

## Principles
1. Calculations are deterministic and never done by an LLM.
2. Calculated values, traditional rules and (later) interpretation are labelled separately.
3. Conventions (ayanamsha, node, sunrise model) are explicit settings with evidence behind the defaults.
4. Accuracy is shown with measured errors, not claimed.

## Reference scripts
```
py -3.12 -m venv reference/.venv                      # or python3.12 -m venv on macOS/Linux
reference/.venv/Scripts/pip install -r reference/requirements.txt
export SE_EPHE_PATH=$PWD/packages/engine/ephe        # bundled .se1 files (DE441); Moshier is used if unset
reference/.venv/Scripts/python reference/generate_fixture.py 2026-12-18 14:30 > fixtures/golden/mumbai_2026-12-18.json
reference/.venv/Scripts/python reference/export_rules.py > packages/engine/src/rules/rules-2026.12.0.json   # engine rule tables from names.py
reference/.venv/Scripts/python reference/fetch_horizons.py   # one-time JPL Horizons fixture (network); tests then run offline
```

## Engine
```
pnpm install
pnpm test        # invariants + 9-graha conformance (Moshier and bundled .se1)
pnpm --filter @kaalora/engine report   # accuracy reports into docs/accuracy/
pnpm typecheck && pnpm lint
pnpm --filter @kaalora/web dev       # the app at /, the R0 debug page at /debug.html; dev:lan to open it from a phone
pnpm --filter @kaalora/engine build:wasm   # rebuild the WASM (needs Docker)
node packages/engine/tzdb/build-tzdb.mjs   # rebuild the bundled IANA tzdb (needs Docker; --check to verify)
```

The web build is deployed by `.github/workflows/pages.yml` to https://ameyadeshmukh16.github.io/kaalora/ (the R0 debug page with the output hash is at `debug.html`) on every push to `main` or a release branch. Phones need this HTTPS copy for the offline check, because browsers only run service workers on HTTPS or localhost.

## Licence
AGPL-3.0 (required by the Swiss Ephemeris licence chosen for this project). Swiss Ephemeris © Astrodienst AG.
