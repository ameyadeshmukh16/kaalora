# AI-usage log

How AI tools were steered, what they produced, what was changed and how it was verified.

## 2026-12-20: Ideation, review and evidence (Claude, ChatGPT)
- **Intent:** turn the primary user's written requirements into a buildable plan.
- **Steering:** rejected forcing the idea into an unrelated hackathon brief; chose a standalone project. Required a deterministic engine with no LLM in the calculation path.
- **External critique:** two ChatGPT review rounds. Round 1: 28 points triaged (26 accepted, 2 adapted). Round 2: 5 corrections (4 accepted, 1 adapted: the reviewer misread how Tithi was used in the ayanamsha test; wording clarified instead of conclusion dropped). Triage tables in `discovery/brief/history/`.
- **Evidence over assertion:** transcribed Kalnirnay pages and ran them through Swiss Ephemeris. Sunrise predictions for the Mumbai edition were recorded before seeing the pages, then checked: 9 of 10 exact.
- **Verification:** reconciliation scripts and data committed in `reference/` and `fixtures/kalnirnay/`.

## 2026-12-20: Build plan and Phase 0 scaffolding (Claude Code)
- **Intent:** turn the build handoff into an executable, gated plan, then set up the workspace.
- **Steering:** chose to compile Swiss Ephemeris ourselves instead of using an npm wrapper (pinned version, full control over the exported functions); asked for a commit and push per step on a release branch.
- **AI output:** a plan for Phase 0 and R0.1-R0.8 with concrete "done when" checks; workspace config; contract-invariant test helpers.
- **Changed:** TypeScript pinned to 6.0.3 instead of the latest 7.x (lint peer range); `types.ts` excluded from Prettier so the contract is not reformatted; an unverified claim about Python 3.14 wheels removed from the docs.
- **Verification:** reference fixtures regenerated with 0 differences; 4 invariant tests pass on both golden fixtures; lint, typecheck and format check clean.

## 2026-12-20: R0.1 Swiss Ephemeris to WebAssembly (Claude Code)
- **Intent:** a WASM build of a pinned Swiss Ephemeris version that we control end to end.
- **AI output:** C shim with only the needed functions (calc UT/TT, rise/transit, houses, Delta T, ayanamsha), emcc build script, Docker wrapper that records BUILD_INFO.json and checks reproducibility.
- **Changed:** image pinned by digest after the first build; vendored only the library files from the upstream Makefile, not the CLI tools.
- **Verification:** byte-identical rebuild; Node smoke test returns version 2.10.03 and a Sun longitude 0.005″ from the golden fixture.
