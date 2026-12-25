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

## 2026-12-20: UI generated in Google AI Studio, reviewed by Claude Code
- **Intent:** generate the four screens against the fixed contract and fixtures (prompt in `docs/handoff/AI_STUDIO_HANDOFF.md`).
- **AI output (AI Studio):** React + Tailwind app with 4 screens, 13 components, an interactive day dial and scrubber, plus City Compare, Morning Card and four themes.
- **Review (Claude Code):** contract and fixtures unchanged; no network or Gemini calls; all names come from the data. Found 4 principle issues (AI Studio server template and Apache header, hardcoded IST, "clean windows" derived in the UI, approximate lunar-phase icon) and 4 bugs. Full list: `docs/handoff/AI_STUDIO_REVIEW.md`.
- **Changed:** nothing yet. The export stays outside the repo until R1.6, then gets integrated with the fixes.

## 2026-12-20: R0.2 typed ephemeris adapter and conformance test (Claude Code)
- **Intent:** prove the WASM build returns the same 9 graha positions as the reference implementation.
- **AI output:** `swe.ts` adapter, `siderealGrahas()`, Julian-day helpers, a conformance test over both golden fixtures (Moshier always; `.se1` when present), and a vanilla-TS debug page with timings and an output hash.
- **Changed during the step:** the adapter reports the ephemeris actually used (Swiss Ephemeris falls back silently), and a test covers that case; the debug page hash uses FNV-1a because `crypto.subtle` is missing on insecure LAN origins.
- **Verification:** max difference 0.0015″ with `.se1` (fixture rounding), 0.745″ with Moshier; the same numbers in headless Chrome; lint, typecheck and format clean.

## 2026-12-20: R0.3 ephemeris data strategy (Claude Code)
- **Intent:** decide between Moshier only and bundled `.se1` files with evidence, not by assumption.
- **AI output:** two reproducible reports (`packages/engine/report/`): Moshier vs `.se1` (1900-2100 plus Kalnirnay end times plus sizes), and DE431 vs DE441 `.se1` builds.
- **Course correction:** before committing the data, the file headers showed DE441-based format-3 files. Instead of assuming DE431, both builds were measured and the golden fixtures were traced to DE441. The brief's DE431 note is logged as revised.
- **Verification:** reports in `docs/accuracy/`; the `.se1` conformance case now runs in CI; the browser loads the bundled files (SWIEPH, 0.0015″).

## 2026-12-20: R0.4 sunrise and sunset (Claude Code)
- **Intent:** the Kalnirnay-compatible sunrise model (SUN-LIMB-NOREFR) as an engine function, checked against the printed Mumbai edition.
- **Steering:** the user asked for the open contract question (ephemeris data identity) to be logged so it is not lost; it became OD-1 with a "revisit at R1.1" pointer in the build handoff.
- **AI output:** `riseTrans` adapter method, the sunrise-model table, `sunEvents()`, tests (golden, 176 Kalnirnay values, model order, polar null), and sun times on the debug page.
- **Verification:** 176/176 within 1 minute (58% exact); golden within truncation; headless Chrome matches.

## 2026-12-20: R0.5 event solver (Claude Code)
- **Intent:** a solver for when a Panchang cycle changes, checked on one tithi end and the lagna changes against golden fixtures within 1 s.
- **AI output:** `housesEx` adapter method, the pure solver (grid, bisect to 0.1 s, ±1 s verification), tithi and lagna-sign index functions, tests (synthetic, golden, dense sampling), and two solver events on the debug page.
- **Verification:** golden tithi ≤0.19 s and lagna ≤0.78 s on both fixtures; dense sampling agrees; headless Chrome matches Node.

## 2026-12-20: R0.7 offline service worker (Claude Code)
- **Intent:** the app computes with no network after one visit.
- **Steering:** the user moved R0.7 before R0.6 so one phone session checks both. When the AI pointed out that phones need HTTPS for service workers, the user chose GitHub Pages over a local certificate.
- **AI output:** vite-plugin-pwa config (precaches the shell, WASM and .se1), an offline-status line on the debug page, and a Pages deploy workflow.
- **Verification:** headless Chrome computes the same hash with the server stopped; a fresh-profile control fails as expected. On 2026-12-24 the user checked on the phone: an airplane-mode reload on Chrome Android still gives `5bd875cd`.

## 2026-12-24: R0.6 browser matrix, first round (user-run)
- **Method:** the user opened the Pages URL and reported hash, load time and user agent per browser; the AI logged them. Only matching hashes count as a pass.
- **Result:** Chrome desktop (Windows) and Chrome Android match `5bd875cd` (load 17.3 ms and 25.1 ms). Safari iOS and Safari desktop are not yet checked.
- **Steering:** no Apple device was available, so the user deferred Safari to a later to-do. It was logged as OD-2 with a "revisit before R1.6" pointer in the build handoff.

## 2026-12-24: R0.8 bundled tzdb (Claude Code)
- **Intent:** local time to UT through a bundled IANA tzdb whose version can be read at runtime, without the browser's Intl data, rejecting DST gaps and overlaps.
- **AI output:** a reproducible build (pinned tarballs, zic built from the same tzcode in the pinned image, TZif to JSON); the runtime (zone lookup, POSIX footer rules, integer calendar math, local-time resolution with gap and overlap results); tests; the debug page converting through the tzdb.
- **Course correction:** the AI first took the IANA signing-key fingerprint from memory. It then checked the signatures, found that the release does not print the fingerprint, and recorded that limitation instead of claiming a full cross-check.
- **Verification:** gap and overlap tests; an ICU cross-check of every zone where all 6 differing zones trace to IANA 2026c-f NEWS; `--check` rebuild is byte-identical; the debug page hash is unchanged.

## 2026-12-25: R1.1 engine.moment() and OD-1 (Claude Code)
- **Steering:** the user approved OD-1 ("yes"). The AI chose the structured form (name, SHA-256, source per file) and made the engine hash the loaded bytes.
- **AI output:** contract v0.2; a rule-set JSON exported from `reference/names.py`; shared Panchang element functions; Hindu day and hora; the `Engine` class with `moment()`; tests covering golden fields, file identity and edge cases.
- **Course correction:** the AI first branched from a stale local `main` (no upstream), noticed it from the log output, and recreated the branch from `origin/main` before writing anything.
- **Verification:** both golden moment reports match on every field, and the differences that remain are explained (tzdb version, new fields). 66 tests pass.

## 2026-12-25: R1.2 engine.day() and Panchang spans (Claude Code)
- **AI output:** a backward solver search, a span builder, element index functions, `engine.day()` (spans, vara, sun sign, horas, kalams, lagna spans) and tests: golden, span structure over 30 days, karana mapping, and 100 Kalnirnay end times.
- **Decision noted for the user:** horas, kalams and lagna spans are filled now because the contract's DayReport requires them; R2.1-R2.3 keep their own tests.
- **Verification:** golden span times within 0.66 s. Kalnirnay is within 2.5 min, with a +1.05 to +1.30 min mean offset logged as UNRESOLVED (`docs/accuracy/R1.2_kalnirnay_end_times.md`), not tuned.

## 2026-12-25: R1.3 invariant tests (Claude Code)
- **AI output:** stricter contract invariants (Ketu/Rahu, pada and sign consistency, motion, element advance by one, contiguous spans, hora sequence and lengths, kalam placement, tithi/karana alignment) and a test running them over 1,000 moments and about 320 days at seven places, 1900-2099, including DST-change days and a polar place.
- **Course correction:** the first run failed the tithi/karana alignment check. The AI measured the gap (at most 33 ms) before changing the check, so it was confirmed as solver precision rather than loosened to hide a bug.
- **Verification:** 82 tests pass; format, lint and typecheck clean. No engine bug found.

## 2026-12-25: R1.4 JPL Horizons conformance (Claude Code)
- **AI output:** a one-time Horizons fetch script (TT, geocentric, quantities 1 and 31, 7 bodies, 151 seeded instants 1800-2400), an offline test, and a report with the error distribution per body and century.
- **Finding:** the contract quantity differed by up to 1.185″ (2399), above the brief's expectation. The AI did not tune anything. It noticed the difference was identical for all bodies, read Horizons' own definition (IAU76/80), fitted a line (−0.279″/century), and added a frame-free ICRF check, which agrees within 0.002″. Status: explained (precession model), defaults kept.
- **Course corrections:** chunked the Horizons requests after an HTTP 502; a first idea (`SEFLG_JPLHOR_APPROX`) changed nothing and was dropped as an explanation; a unit slip in the report text was fixed before committing.
- **Verification:** 87 tests pass; format, lint and typecheck clean.

## 2026-12-25: R1.5 Astronomy Engine cross-check (Claude Code)
- **AI output:** `astronomy-engine` as a pinned, MIT, test-only dependency; a raw comparison on TT (7 bodies x 2,000 instants) and a full-pipeline comparison through `engine.moment()` (400 wall times, 7 places, grahas and lagna); a report.
- **Design choice:** the AI turned the engine's sidereal output back to tropical with the ayanamsha the engine applied, so an independent tropical library checks the whole pipeline; the lagna is checked with the textbook ascendant formula from Astronomy Engine's sidereal time.
- **Finding:** all within 1.5′ (max 67″). The AI traced the Moon's 67″ to predicted Delta T (up to 109 s apart by 2099) and showed it drops to 3.5″ when that is removed, instead of only citing the reference's 1′ accuracy.
- **Verification:** 90 tests pass; format, lint and typecheck clean.

## 2026-12-25: R1.6 AI Studio UI integration (Claude Code)
- **Prompt (user):** "Proceed with R1.6 and keep OD-2 open, we will tackle it at the very end as currently I dont have access to either of Safari or an apple device."
- **AI output:** the AI Studio screens and components moved into `apps/web` (React 19, Tailwind 4), wired to the engine in the browser (WASM plus bundled `.se1` and tzdb), with the R0 debug page kept at `debug.html` for the deferred Safari check. A tzdb-backed time module, a sunrise-based Hindu-day model, a rewritten record sheet (ephemeris files, unrounded values) and City Compare, plus 17 web tests including a boundary test.
- **Review items:** all four must-fix and all four bugs from `docs/handoff/AI_STUDIO_REVIEW.md` fixed; clean windows dropped pending the primary user; visual direction left to his review.
- **Course corrections:** what looked like a mobile overflow was a headless-Chrome minimum window width; the AI re-checked with device emulation (no overflow) instead of changing the layout. A record-timestamp formatting bug was found by looking at the rendered sheet.
- **Verification:** 90 engine and 17 web tests pass; format, lint (with react-hooks rules) and typecheck clean; production build precaches 51 files (4.0 MB).

## 2026-12-25: R1.6 revision after the primary user's review (Claude Code)
- **Input:** the primary user's review of the Mumbai daily view (clean windows back; dial, Play day and City Compare not useful; Morning Card not up front; dropdown for places; Indian colour scheme with traditional frames; other systems later).
- **AI output:** contract v0.3 (`DayReport.cleanWindows`, computed in the engine with tests for all weekdays and a tiling invariant); a simpler Today screen; a place dropdown on all screens; Morning Card as a header share icon.
- **Advice given:** keep the code here rather than regenerate in AI Studio (a new export would bring back the fixed issues); use mockups for the visual choice.
- **Verification:** 97 engine and 17 web tests pass; format, lint, typecheck clean; screens checked at desktop and phone width.
- **Second review (same day):** the AI added a time picker (typed time with tested parsing, including Devanagari digits, plus scroll wheels), a State then City picker, and kalams in time order, and checked them at phone and desktop width. That check found and fixed a clipped popover on phones and a cut-off state name.

## 2026-12-25: R1.6 revision 3, Mandir gold across the app (Claude Code)
- **Prompt (user):** "Father approved A2, apply Mandir Gold across the app."
- **AI output:** one Mandir gold palette (deep red, gold, leaf green, cream) in place of the four themes and the theme switcher; inline SVG ornaments (toran, side vines, temple arch with kalash and peacocks, lotus divider, lotus and kalash band, kairi and diya motifs); a red bottom bar on phones; Tiro Devanagari Marathi for headings in place of Lora; the same frame on every screen and the Morning Card.
- **Course corrections:** a cut-off state name on one screen was found in screenshots and fixed; blank screenshots were traced to the preview server, not the app.
- **Verification:** 97 engine and 38 web tests pass; format, lint and typecheck clean; every screen checked at phone and desktop width.

## 2026-12-25: R2.1 Hora table (Claude Code)
- **Prompt (user):** "I merged it, go ahead with R2.1"
- **AI output:** `packages/engine/test/hora.test.ts` (03:00 belongs to the previous date's table; hand-written first day and night lords per weekday; hora edges at sunrise, sunset and next sunrise; ±2 s around sunrise) at four places including two DST changes.
- **Course correction:** the exact-equality check between one day's last hora and the next day's first failed by 1 ms. The AI traced it to two separate sunrise searches and fixed the engine so a day's next sunrise is the next date's own sunrise, rather than loosening the test.
- **Verification:** 113 engine and 38 web tests pass; format, lint and typecheck clean.

## 2026-12-25: R2.2 kalams (Claude Code)
- **Prompt (user):** "Go ahead with R2.2"
- **AI output:** `packages/engine/test/kalam.test.ts`, the three kalams over all 7 weekdays at four places including two DST changes, against a hand-written table in its printed clock-time form; no engine change was needed.
- **Verification:** 126 engine and 38 web tests pass; format, lint and typecheck clean.

## 2026-12-25: R2.3 Lagna spans and hourly table (Claude Code)
- **Prompt (user):** "Go ahead with R2.3"
- **AI output:** contract v0.4 (`DayReport.lagnaHours`, `LagnaPosition`), `panchang/lagnaHours.ts`, `test/lagna.test.ts` (1 s verification, 10-second scan, DST days, 65°N), invariants for the table, an Hourly Lagna table on the Hora & Lagna screen.
- **Course corrections:** a measurement of the shortest lagna sign by latitude replaced the open "revisit above 60°" note; DST-day rows exposed an offset bug in `localFromJdUt`, fixed in the time module with a regression test; a screenshot showed the new section overlapping the Hora grid, fixed.
- **Verification:** 158 engine and 38 web tests pass; format, lint, typecheck and build clean; desktop and phone checked.

## 2026-12-25: R2.4 Any Time view (Claude Code)
- **Prompt (user):** "Go ahead with R2.4"
- **AI output:** `apps/web/src/model/anyTime.ts` (query builder, refusal kinds, coordinate parsing and validation), City list or Coordinates on the Any Time screen, a polar "no sunrise" message, and `apps/web/test/anyTime.test.ts` (the primary user's Sangamner example against the golden fixture through the screen's path, typed coordinates, minute resolution, parsing and refusals).
- **Course corrections:** time zone validation first rejected tzdb links ("UTC", "Europe/Oslo"); fixed to use the tzdb lookup.
- **Verification:** 158 engine and 59 web tests pass; format, lint, typecheck and build clean; desktop and phone checked.

## 2026-12-25: R2.5 Minimum hourly analysis (Claude Code)
- **Prompt (user):** the primary user's answers on the R2.5 contents (all four items plus Moon degree and pada, Lagna degree per hour integrated in the hourly table; Lagna Drishti and Graha-to-Graha Drishti as separate sections with signs and houses aspected; one row per clock hour; Parashari aspects, whole sign, Rahu and Ketu off; modular for later rule sets).
- **AI output:** contract v0.5, a `drishti` rule table (`PARASHARI-WHOLE-SIGN-1`) generated from `reference/names.py`, `panchang/drishti.ts` and `panchang/positions.ts`, the hourly rows' analysis, `test/drishti.test.ts` and invariants, the extended hourly table and an Hour analysis panel on Hora & Lagna.
- **Course corrections:** the phone screenshot showed the aspects table overflowing, fixed by stacking the receiving grahas; Marathi ordinals made number- and gender-aware.
- **Verification:** 177 engine and 61 web tests pass; format, lint, typecheck and build clean; desktop and phone checked.
