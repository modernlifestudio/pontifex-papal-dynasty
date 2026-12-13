# Pontifex 1.0.0 (3): Papal Desk overhaul

Rebuilt the game around President Sim's simple month-by-month loop.

- **Header:** month, year and pontificate year (for example "Jan 2029 · Year 1"), the Pope's name and age, Influence with its monthly income, and 6 tappable KPI boxes (Faith, Treasury, Unity, Reach, Stability, Authority).
- **Metric Inspector:** current status, past trend, a dashed 6-month trajectory, last month's top 3 drivers, and links to the tabs that move the metric.
- **5 tabs:** Papal Desk (Advance Month, decision cards that show their effects, objectives, at a glance), Treasury (6 levers, a live 12-month projection, the Council for the Economy's approval odds and what affects them, negotiation), Decrees (41 decrees in 5 categories, a briefing sheet before drafting, a 3-slot drafting cap, decree fatigue), Faithful (approval for 6 groups, 24 pastoral actions, how Influence and funds are earned) and World (map and 6 regions with 6 mission and diplomacy actions).
- **Content:** 48 events, 16 rotating objectives, 6 successor traits, and conclave succession, which needs the Full Game.
- **Monetisation:** the same Full Game Unlock IAP (`com.modernlife.pontifex.fullunlock`). The free edition covers the first 30 months. Hardcore difficulty and successors need the Full Game.
- **Settings:** Vatican Night dark mode, haptics, animations, quick start replay, share, rate, renounce, new game, Privacy Policy, Terms of Use, contact (hello@modernlife.studio) and Restore Purchases.
- **QA:** `scripts/qa-overhaul.cjs` takes the screenshots in `qa-overhaul/`. `scripts/papal-sim.ts` is the balance simulator.

The classic engine in `src/engine` and its content stay in the repo, and their tests still run. The app uses only `src/papal`.
