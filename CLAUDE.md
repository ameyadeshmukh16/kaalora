# KAALORA repo rules (for Claude Code)

Start every session by reading `discovery/STATUS.md` and `docs/handoff/BUILD_HANDOFF.md`. The locked brief is `discovery/brief/idea_brief_v3_final.md`.

`discovery/` is local-only (gitignored): read it freely, update `discovery/STATUS.md` there, but never commit it, copy its contents into tracked files, or quote it in commit messages. If `discovery/` is missing, stop and ask for it.

## Non-negotiables
- The engine (`packages/engine`) is the only place that computes astronomy or astrology. UI code only renders engine output.
- `packages/engine/src/types.ts` is the contract. Changing it, a convention default, or a rule table requires a dated entry in `discovery/STATUS.md`.
- Never tune results to match a reference source. Log differences with a status (match, explained, partly explained, unresolved, likely transcription).
- Every result carries a `CalculationRecord`.
- No LLM calls in R0-R2. No network calls needed for calculation; the app must compute offline.
- AGPL-3.0 for the whole project; check every new dependency's licence.
- Ephemeris data (R0.3): only `packages/engine/ephe/sepl_18.se1` and `semo_18.se1` (DE441, see `ephe/SOURCE.md`) are committed. Adding or replacing data files is a logged decision. The same applies to the bundled tzdb (R0.8, `packages/engine/tzdb/tzdb.json`, IANA 2026f, see `tzdb/SOURCE.md`): regenerate it only with `build-tzdb.mjs`.

## Workflow
- Follow the release order R0 -> R1 -> R2; do not start a release before the previous exit gate passes.
- Tests before features: golden fixtures (`fixtures/golden`), invariants, Kalnirnay CSVs (`fixtures/kalnirnay`).
- Regenerate golden fixtures only with `reference/generate_fixture.py`, and say why in the commit message.
- Append to `BUILD_LESSONS.md` during and after each session, and to `PROMPTS.md` for significant AI-assisted steps.

## Style
- TypeScript strict; small pure functions; named units in variable names (`jdUt`, `lonDeg`, `minutes`).
- Times as ISO strings with explicit offsets at the API boundary; Julian days inside the engine.
