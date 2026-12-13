# Pontifex 1.0.0 (6): turn hook, story chains and achievements

This build closes the gaps found in the 13 Dec rival review (Reigns, Prime Minister UK Politics Sim, Plague Inc, Conclave: Pope Simulator, Clovis and Suzerain).

## Changes
- **Story chains.** Choices can now schedule a follow-up chapter months later (choice.follow and chainOnly in src/papal/types.ts). There are 6 chains: the Vatican Bank whistleblower, an apparition, an arrested bishop, a cathedral fire, a youth festival and a traditionalist revolt. Branches depend on what you answer. 14 standalone matters were also added, bringing the pool from 48 to 80 matters. Saves migrate with queued set to [].
- **Adviser on every matter** (src/papal/hook.ts advice). The cardinal responsible for your weakest measure recommends an answer, and that answer is tagged Advised. It can be turned off in Settings.
- **Morning papers.** Every monthly report opens with two headlines that react to decrees, objectives, shocks, debt, the biggest change in the measures and approval.
- **24 on-device achievements.** They are kept in settings, so they carry across pontificates. Each unlock shows a toast and a success haptic. There is an Achievements list in Settings.
- **Settings writes are now functional updates,** so a nudge and an achievement unlocked in the same month no longer overwrite each other.
- Quick start step 3 now mentions the adviser and the papers. buildNumber is 6.

## Not done
- No Game Center, because it needs a native module and entitlement.
- No audio, because there are no assets and it needs expo-av.
- No local notifications. A native module was explicitly ruled out.
- No in-app review prompt, because it needs expo-store-review.

## Evidence
- tsc: clean.
- vitest: 131/131 (119 before, plus 12 in tests/build6.test.ts).
- Balance (scripts/balance-sim.ts, 40 runs):
  - Standard: thoughtful 100%, casual 13%, passive 0%.
  - Hardcore: thoughtful 57%, casual 0%.
  - Gentle: casual 95%, thoughtful 100%.
- Visual QA: qa-v6 at 390x844 and 375x667, with 0 page errors and 0 overflow.
