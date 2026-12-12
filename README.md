# PONTIFEX: The Papal Dynasty — Phase 3

Expo / React Native (TypeScript) iOS game. Spec: `MASTER-GAME-DEVELOPMENT-PROMPT.txt` (1,088 lines, verbatim).

## Layout
- `src/engine/` — pure TypeScript simulation, no UI imports (types, indicators, core, systems, save).
- `src/content/` — JSON content database (`data/*.json`), schema validator, loader. Screens never hard-code content.
- `src/ui/` + `App.tsx` — 8 main screens, SVG world / Solar-System map, decision-card overlay, conclave panel, save slots.
- `scripts/audit-content.ts` writes `CONTENT-AUDIT.md`; `scripts/playtest.ts` runs 24 automated campaigns (8 scenarios × 3 difficulties × 150 turns).
- `tests/engine.test.ts` — Vitest acceptance suite.

## Commands
`npm install` · `npm test` · `npm run typecheck` · `npm run audit:content` · `npm run playtest` · `npx expo export --platform ios` (JS bundle) · `npx expo run:ios` (on a Mac)

## Phase 1 status (honest)
DONE: engine systems, 74 indicators with causal web, 48 regions (36 Earth + 12 off-world), 9 methods, 8 eras, 8 scenarios, 3 difficulty levels, 100 policies, 77 projects, 100 milestones, 182 characters, 50 diplomatic scenarios, 52 conclave scenarios, 36 powers, 12 achievements, save/load/autosave/slots with crash-safe writes, 30/30 tests passing, tsc clean, iOS JS bundle exports.
NOT DONE (Phase 2): decision events 87/1,000, crises 25/250, chains 10/100 · balance tuning (Catholic population growth is well below history, and 'hard' doesn't reliably play harder than 'easy') · artwork, portraits, music and sound assets (the sound toggle is stored but no audio ships yet; haptics work) · JSON export/import UI (the serialize/deserialize API exists) · GitHub Actions iOS build never run · device and iPad layout QA.


## Phase 2 status (12 Dec 2026)
Balance:
- Apostolic growth uses era momentum (3%/yr early, per Stark), saturation and diffusion. Over 150 turns (c. AD 33 to 440) the Church grows from 0.118M to 82.6M (easy), 67.5M (normal) and 41.4M (hard).
- Modern and future growth is damped: 0.2%/yr in the modern era and 0.12-0.15%/yr in the future eras, with saturation.
- Difficulty uses multipliers for income, expense, crisis, death, growth and secular attrition. Easy > Normal > Hard by mean legacy score in all 8 scenarios (see PLAYTEST-RESULTS.md).
- The economy scales with Church size (econScale). Deficits become emergency loans. Bankruptcy needs sustained excess debt.
- Reformation (debt 600 at start) ends with net treasury minus debt of 458 / 260 / 13 (easy / normal / hard). There were 0 collapses in 24 campaigns.
- The autoplayer (src/engine/autoplay.ts) plays 7 strategies plus a balanced one. Each strategy sets regional strategies, policies, projects and diplomacy. All 7 strategies are distinct on their focus index, with 0 collapses.

Content (exact counts are in CONTENT-AUDIT.md):
- Decision events: 87 → 305
- Crises: 25 → 83
- Chains: 10 → 34 (103 stages)
- Every new event is authored individually and tied to its era and date.
- Schema validation: 0 issues.

Saves: the Save/Load panel now has Export (JSON file + iOS share sheet) and Import (document picker → deserialize). The main menu also has an Import button.

Tests: 42 Vitest tests. The new ones cover Apostolic growth, Easy > Normal > Hard ordering in all 8 scenarios, Reformation survivability on normal and hard, and 7-strategy survival.

## Remaining for Phase 3
- Events: 695 more decision events (to reach 1,000), 167 more crises (to 250) and 66 more chains (to 100).
- Interplanetary and galactic events are thinnest.
- The traditionalist strategy keeps Catholic numbers low (about 39M versus 115-169M for the others); it needs a tuning pass.
- In future eras, gaps between difficulty levels are small (about 1-6% of legacy score).
- Not yet verified: export/import on a real device, the EAS/TestFlight build and CI workflow, art and audio assets, and App Store metadata.


## Phase 3 status (12 Dec 2026)
Content (exact numbers in CONTENT-AUDIT.md):
- 9/9 minimums met: 1,002 decision events, 251 crises and 103 chains (291 stages); 1,594 events in total.
- 0 schema issues, 0 duplicate IDs and 0 broken next links.
- All 281 interplanetary and galactic events are marked fictional.
- No in-game text uses the word "AI"; machine-intelligence themes are worded without it.

Balance (PLAYTEST-RESULTS.md):
- 24/24 campaigns, 0 collapses.
- Easy > Normal > Hard by legacy score in all 8 scenarios.
- Future eras: hard difficulty has 3× secular attrition, which widens the spread.
  - Interplanetary: 10881 / 10591 / 9389 (it was 10251 / 9419 / 8445 after the attrition change alone).
  - Galactic: 10659 / 10375 / 10045 (it was 10398 / 10281 / 10205 in Phase 2).
- Strong devotional and liturgical life now adds a retention bonus to Catholic growth.
- Traditionalist strategy: 39.4M → 141.7M Catholics on medieval normal, with 0 collapses. It keeps its identity through its traditional policies, its liturgy, doctrine, canon-law and patronage focus, and its building projects. It now evangelises through missionaries, the local Church, orders and pilgrimage.

ASO: ASO-METADATA.md holds the ready-to-paste name, subtitle, keywords, promotional text, description, categories, age rating, pricing and screenshot plan.

Tests: 45 Vitest tests. The new ones cover content minimums and integrity, traditionalist competitiveness, and the future-era difficulty spread.

## Remaining release items
- Art, icon, audio, screenshots and app preview video.
- GitHub repo, plus a free GitHub Actions or EAS TestFlight build (the workflow file is unverified).
- Apple developer signing.
- App Store Connect record, privacy and support URLs, and the price tier.
- Testing on a real device, including save export/import.
