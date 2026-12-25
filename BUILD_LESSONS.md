# Build lessons

Appended during and after each build session: what broke, what took longer than expected, what to reuse. Newest at the bottom.

## 2026-12-20 (pre-build)
- Printed panchangs are edition-specific: the first copy analysed ("UM" code) computed sunrise for about Nagpur, not the user's city. Always record the edition code and reference city before reconciling.
- Moshier and `.se1` Swiss Ephemeris files agreed to 0.02 min on Panchang end times; offline Moshier may be enough for R1-R2.

## 2026-12-20 (Phase 0: scaffolding)
- `corepack enable` fails without admin on Windows (it writes to Program Files). Fix: `corepack enable --install-directory "$env:APPDATA\npm" pnpm`, after creating that folder (it was on PATH but missing).
- TypeScript 7 is "latest" on npm but typescript-eslint 8.76 only accepts `<6.1.0`; pinned 6.0.3. Check peer ranges before taking "latest".
- Astrodienst's FTP `ephe/` page now only points to GitHub; `.se1` files live in aloistr/swisseph `master/ephe`, not in the `v2.10.03` tag.
- Do the reference parity check first: regenerating the golden fixtures in a fresh venv (0 differences) proves the local setup before any engine comparison is trusted.
- Contract invariant checks are written against `types.ts` and run on the golden fixtures now, so the same helpers can test engine output in R1.

## 2026-12-20 (R0.1: own WASM build)
- Docker Desktop was installed per-user (`%LOCALAPPDATA%\Programs\DockerDesktop`), not in Program Files.
- Docker Hub pulls failed with TLS handshake timeouts several times in a row, then succeeded on retry; the host network was fine. Retry loops beat diagnosing a flaky VM network.
- Swiss Ephemeris compiled cleanly with emcc 7.0.5 on the first attempt using the upstream `SWEOBJ` file list; a flat shim (scalars in, caller-owned buffers out) kept the JS side trivial.
- Pin the toolchain image by digest, not just tag; with that, the rebuild is byte-identical, which makes "the shipped WASM is this source" checkable in CI.
- PowerShell 5.1 does not pipe a here-string into `git commit -F -`; write the message to a file.

## 2026-12-20 (R0.2: graha longitudes, debug page)
- Swiss Ephemeris silently falls back to Moshier when `.se1` files are missing; the returned flags say what was really used. The adapter reports that, and a test pins it, so the calculation record cannot claim SWIEPH falsely.
- Re-read `HEAPF64` after every call: with `ALLOW_MEMORY_GROWTH` the heap buffer can be replaced.
- A conformance test that skips when local-only data is missing keeps CI honest (Moshier always runs) without committing data before its decision step.
- `crypto.subtle` is unavailable on plain-http LAN pages (phones in R0.6); use a tiny FNV-1a hash for the cross-browser output check.
- Headless Edge hands off to an already-running Edge and prints nothing; headless Chrome with its own `--user-data-dir` and `--dump-dom` works for a quick render check.
- The Emscripten glue built with `ENVIRONMENT=web,worker,node` makes Vite warn about externalising `node:module`; harmless (Node-only branch), but a web-only build would drop it if size matters.

## 2026-12-20 (R0.3: data strategy)
- Read the data file headers before committing them: the `.se1` files on upstream master were rebuilt in 2026 from DE441 (format 3), not the DE431 files of the 2.10 line. The library version pin does not pin the data.
- Fixture rounding is a useful detector: 6-decimal fixtures (±0.0018″) told DE441 (0.0015″) apart from DE431 (0.0028″) and so revealed which files made the golden fixtures.
- `.se1` files are already compressed: gzip saves under 7%. Budget about 2 MB for offline data.
- Vitest with a separate config (`vitest.report.config.ts`) is an easy way to run TS reports; plain Node type stripping cannot run TS parameter properties.

## 2026-12-20 (R0.4: sunrise)
- Compare against fixtures knowing how they were rounded: the Python generator truncates to the second (`replace(microsecond=0)`), so the expected difference is [0, 1) s, not ±0.5 s.
- Measuring both rounding and truncation against a printed almanac (58.0% vs 51.7% exact) tells you how the source rounds. Record it before writing a compare view.
- Keep the convention flags in one table (`SUNRISE_MODELS`) so the calculation record, the tests and the UI cannot drift apart.
- Write logs that must survive into a later release (open decisions) as numbered items with a "revisit at" step, and point to them from the handoff row for that step.

## 2026-12-20 (R0.5: event solver)
- Keep the solver pure (an index function of `jdUt`), so its edge cases (no change, a spike shorter than the verify window) are tested with exact synthetic answers and no ephemeris.
- Check the contract's index base before comparing: `types.ts` cycle indices are 1-based, the math is 0-based. The first test run would have failed on that alone.
- `swe_set_sid_mode` clears the library's position cache; skip repeat calls in the adapter, because solvers call index functions hundreds of times.
- A fixture time that was truncated from an upper bound can be up to 1 s from the true change either way. Bisect tighter (0.1 s) than the fixture so the test tolerance says something.
- Vitest hides `console.info` from PowerShell pipes; use `--silent=false --reporter=verbose` through Bash to read the logged numbers.

## 2026-12-20 (R0.7: offline)
- Service workers need a secure context. A plain-http LAN preview cannot test offline on a phone; plan HTTPS (here GitHub Pages) before the phone round.
- Workbox's default precache limit is 2 MiB per file; set `maximumFileSizeToCacheInBytes` explicitly so a larger ephemeris file is not dropped silently.
- An offline test without DevTools: load twice in a headless Chrome profile, stop the server, load again. Add a fresh-profile run as the control.
- The github-pages environment only lets the default branch deploy at first; add the release-branch pattern to its branch policy.
- Order phone checks so one session covers several gates (R0.6 hash and R0.7 airplane mode together).
- `--dump-dom` with a virtual-time budget can exit before a 2.5 MB precache finishes, and a static host's `max-age` can then fake an offline pass from the HTTP cache. For a real check, drive Chrome over the DevTools protocol: wait for `serviceWorker.ready` and a controller, disable the cache, emulate offline, reload.

## 2026-12-24 (R0.8: tzdb)
- Compiling IANA data ourselves (zic from the same release's tzcode, in the pinned image) cost less than vetting a third-party tz package, and gives provenance we can state: pinned hashes, signature, byte-reproducible output.
- `zic -b slim` keeps the data small (244 KB for every zone), but then the POSIX footer rule is part of the data: implement and test it, including angle-bracket names, week-5 rules and Julian days.
- Node's ICU tz data makes a good independent oracle in tests, as long as the expected differences are listed zone by zone and each is matched to an entry in IANA NEWS. Here 6 of 344 zones differed, all from 2026c-f changes.
- Format times from whole milliseconds: a Julian day has about 40 µs of float noise, and rounding the fraction separately printed "04.1000" instead of "05".
- Asia/Kolkata had +06:30 war time from 1942 to 1945. Birth times from that period would be an hour off with a fixed IST offset; a real reason to use the tzdb even for India.
- Pre-1906 offsets have seconds (+05:21:10), which ISO offsets cannot express; give those instants in UTC.
- An oracle's version can differ between machines: local Node had ICU tz 2026b, CI 2026e. Key each expected difference to the IANA release that caused it, and derive the expected set from the running ICU version.
- Run the format check before every commit, not only before the big one; a one-line edit after the check cost a red CI run.

## 2026-12-25 (R1.1: moment report)
- `git pull` on a local `main` without an upstream does nothing, and the next branch then starts from the old commit. After a merge on GitHub, `git fetch` and fast-forward `main` to `origin/main`, then check `git log` before branching.
- Generate rule tables from the reference's own tables (`reference/export_rules.py`) instead of retyping them: the Marathi labels then match the fixtures byte for byte, and a later review changes one source.
- Pull the Panchang element formulas into one pure module (`panchang/elements.ts`). The solver, the moment report and the coming day report then cannot drift apart on a boundary rule.
- Identify data by hashing the bytes actually loaded, not by trusting a manifest. A synchronous pure SHA-256 hashes 2.2 MB in milliseconds and also works where Web Crypto does not.

## 2026-12-25 (R1.2: Panchang spans)
- A span list needs a backward search too: the span running at sunrise started earlier, and searching back from sunrise (with the same ±1 s verification) gives its true start.
- Filter out a change that falls exactly at the window end, or the day gets an empty extra span starting at the next sunrise.
- The contract can require more than the current step delivers (DayReport needs horas, kalams and lagna spans before R2). Fill it from the same rule tables and check it against golden now; leave the step-specific tests and features to their steps.
- Comparing against printed tables: report the mean offset per element, not only the worst case. A steady +1.2 min shows something systematic; random scatter would not.

## 2026-12-25 (R1.3: invariant tests)
- Two values solved separately are not byte-identical even when they describe the same instant: tithi and karana boundaries agree only to the solver's precision (33 ms here, under the 0.1 s bisection). Compare such instants within the solver tolerance, never as strings.
- Invariant helpers need a tolerance option: engine output carries milliseconds, but the golden fixtures are truncated to the second.
- Use a seeded generator for "random" samples, so a failure names a date and place that reproduces on every run.
- Coverage can be cheap: one lunar month of days already contains all 30 tithis and 60 karanas; a full year only cost time.
- When a log edit seems done, read the file back: a STATUS row went missing in an earlier session, and a heading got joined to the previous line.

## 2026-12-25 (R1.4: JPL Horizons conformance)
- Horizons rejects a long time list in one GET (HTTP 502 at 151 instants); 30 per request works. Test with a one-instant query first to tell a server problem from a request problem.
- Read the reference's own column definition before comparing. Horizons quantity 31 is "IAU76/80 ecliptic-of-date"; Swiss Ephemeris 2.10 uses Vondrák 2011 and IAU 2000B. Same words ("apparent ecliptic of date"), different frames.
- When every body is off by the same amount at the same instant, the cause is the frame, not the ephemeris. A frame-free check (astrometric ICRF positions) separates the two: here 0.002″ against 1.2″.
- Fit a line before explaining: a slope of −0.28″ per century through zero at J2000 points to one known cause (the IAU 1976 precession rate) and rules out others.
- A Swiss Ephemeris "Horizons mode" flag is not a switch to the IAU 1976 models in 2.10's default mode; check what a flag does before citing it as the explanation.
- Check units in prose by hand: "1/3000 of an arc-minute" was wrong by a factor of 60.

## 2026-12-25 (R1.5: Astronomy Engine cross-check)
- Cross-check the pipeline, not only the library call: going through `engine.moment()` from wall time tests the tzdb, UT, Delta T, ayanamsha application and the lagna, which a raw `swe_calc` comparison cannot.
- Turn sidereal output back to tropical with the ayanamsha the engine actually applied (tropical − sidereal Sun at the same UT); then an independent tropical library can check it without implementing Lahiri.
- An end-to-end difference can hide a time-scale difference: the Moon was 67″ off only because the two libraries predict Delta T differently after 2025 (up to 109 s by 2099). Removing speed × ΔT difference left 3.5″. Compare on TT to test positions; compare on UT to test the time pipeline; report both.
- Future dates have a real, unavoidable uncertainty from predicted Delta T (about 1′ for the Moon by 2100). It belongs in the product notes, not only in the test.

## 2026-12-25 (R1.6: AI Studio UI integration)
- Integrate a generated UI by keeping its components and replacing its data layer: copy screens and components, drop its own types and snapshots, and import the contract types from the engine. The type checker then lists every place that relied on the old shapes.
- Fixed-offset time helpers hide in small utilities (`addMinutesToIstIso`). Route every wall-time conversion through one module backed by the engine's tzdb, and add a test that fails on a `+05:30` literal in `src`.
- `Date.UTC` treats years 0-99 as 1900-1999; use the engine's civil-day arithmetic for date shifts.
- A boundary test (allowed engine imports, no `fetch` outside the loader, no URLs, no template dependencies) keeps "UI only renders engine output" checkable, not only a rule in a document.
- Headless Chrome on Windows will not make a window narrower than about 500 px, so `--window-size=390,...` screenshots look like horizontal overflow. Use DevTools-protocol device emulation for true phone widths before "fixing" layout.
- Read every screen in a real render, not only the tests: the record timestamp showed "07 .066Z" because the formatter split milliseconds off with the offset.

## 2026-12-25 (R1.6 revision: primary-user review)
- The real user's review cut more than it added: the dial, Play day and City Compare looked good in a demo but answered no question he asks. Show the generated UI to the actual user before polishing it.
- When a value moves from the UI to the engine, compute its edges with the same formula as its neighbours (clean windows reuse the kalam segment edges), so the two can be compared as exact strings, and test that together they cover the period once.
- Write an expected rule table out by hand in the test instead of reading the engine's own table; otherwise the test only checks that the code agrees with itself.
- A native `<select>` is the right first step for a list that will grow (all Indian cities): the phone's own picker, keyboard and screen-reader support come free.
- A popover inside a transformed or sticky-header layout gets clipped or covered on phones. Render it as a bottom sheet in a portal on small screens, and do not autofocus a text field there: the keyboard would hide the wheels.
- Remove a toggle when a rule answers it: a clock before sunrise is always after midnight within the Hindu day, so "Next day" no longer needs asking.

## 2026-12-25 (R1.6 revision 3: Mandir gold)
- Choose the look on a mockup the real user can open on his phone, then apply it once: two rounds of feedback on the mockup cost minutes; two rounds on the app would have touched every screen.
- Keep colours in CSS variables behind Tailwind tokens: swapping four themes for one palette changed one file, and no component had a hard-coded colour.
- Draw ornaments as SVG `<symbol>`s and patterns defined once and reused with `<use>`; the toran, vines and bands cost a few KB, scale cleanly, need no network, and are hidden when printing.
- Check the longest real label in every container that holds it: "Maharashtra" fitted on Today but was cut off on Hora & Lagna, where the picker had a narrower column.
- When a preview server suddenly serves a blank page, ask it for one asset by hand before touching the app: here `vite preview` answered 404 to requests carrying `Sec-Fetch-Dest: script` while the build itself was fine.

## 2026-12-25 (R2.1: Hora table)
- A step that looks done (the horas were already computed for R1.2) still needs its own "done when" test: writing it found a real boundary bug.
- Two root searches for the same event from different start points agree only to the solver's tolerance (here ~1 ms). When one value ends a period and the other starts the next, compute it once, the same way, so the boundary is one number; then test adjacent periods with exact equality, not a tolerance.
- Test the edge from both sides at a small offset (±2 s around sunrise) and against the neighbouring day's table, not only against the day that contains the moment.

## 2026-12-25 (R2.2: Rahu Kalam, Yamaganda, Gulika)
- Write an expected rule table in the form a practitioner recognises (printed clock times for a 06:00-18:00 day) and convert it in the test: the primary user can check the table by eye, and it stays independent of the engine's segment numbers.
- Check the hand-written table itself (whole segments, three different ones per day) before using it, so a typo fails loudly instead of silently matching a wrong engine.

## 2026-12-25 (R2.3: Lagna spans and hourly table)
- Measure before tuning a solver step: the shortest lagna sign by latitude (75 min at 37°, 3 min at 66°) showed the 5-minute grid is ample for India, and that monotonicity, not step size, is what makes bisection safe.
- Build local clock hours by resolving each wall hour through the tzdb, not by stepping UT: gaps and repeats then come out right by construction.
- Round before you classify: the formatter rounded to the millisecond but the offset lookup used the raw value, so an instant on a DST change was printed with the wrong offset. Any lookup keyed on an instant should use the same rounded value as its display.
- Random historical dates find conventions you forgot: 1903 Delhi (UTC+05:21:10) is shown in UTC, so an invariant on the printed string had to read the wall time instead.
- A flex child with `min-h-0` that was the last item can be squeezed once something is added after it; check the old sections in a screenshot when adding a new one.

## 2026-12-25 (R2.4: Any Time view)
- A gate that names a user-facing view ("Any Time matches the golden fixture") should run through the view's own code path: move the query building out of the hook into a pure function and test that, with the app's own place data, not only the engine call.
- Validate time zone names against the tzdb's lookup (links included), not its canonical list: "UTC" and "Europe/Oslo" are links in 2026 tzdb, and users type them.
- Compare instants as instants: the fixture writes UTC as "+00:00", the engine as "Z".
- An error the UI must handle (no sunrise at a typed polar place) belongs on the engine's API surface; re-export it there rather than widening what the UI may import.

## 2026-12-25 (R2.5: minimum hourly analysis)
- Ask the practitioner the questions that decide the data shape (per clock hour or per Hora; aspects on the Lagna or between grahas; Rahu/Ketu rule) before writing the contract: each answer removed a design branch.
- Put a tradition's rules in a table with its own id and keep the arithmetic generic; a test that plugs in a different table proves the next tradition will not need a code change.
- Additive rule-table changes can keep the rule-set version when every existing table stays byte-identical; check that by regenerating from the source script and diffing.
- Invariants that re-derive a result by plain counting from the report's own positions test the module without copying it; a hand-worked chart catches the off-by-one in "nth from own sign" that a re-derivation would share.
- Truncate, not round, exact degrees shown next to a sign name: rounding 29° 59' 59.7" to 30° 00' 00" reads as the next sign.
- Marathi ordinals change with the number and the noun's gender (3री दृष्टी, 4थे स्थान); one suffix for all is wrong.
