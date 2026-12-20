# AI-usage log

How AI tools were steered, what they produced, what was changed and how it was verified.

## 2026-12-20: Ideation, review and evidence (Claude, ChatGPT)
- **Intent:** turn the primary user's written requirements into a buildable plan.
- **Steering:** rejected forcing the idea into an unrelated hackathon brief; chose a standalone project. Required a deterministic engine with no LLM in the calculation path.
- **External critique:** two ChatGPT review rounds. Round 1: 28 points triaged (26 accepted, 2 adapted). Round 2: 5 corrections (4 accepted, 1 adapted: the reviewer misread how Tithi was used in the ayanamsha test; wording clarified instead of conclusion dropped). Triage tables in `discovery/brief/history/`.
- **Evidence over assertion:** transcribed Kalnirnay pages and ran them through Swiss Ephemeris. Sunrise predictions for the Mumbai edition were recorded before seeing the pages, then checked: 9 of 10 exact.
- **Verification:** reconciliation scripts and data committed in `reference/` and `fixtures/kalnirnay/`.
