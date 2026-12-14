# Pontifex Build 9: the strategy rethink

Tom's Build 8 feedback: more decrees and strategy, real ways to lose, a clear and hard way to win, content counters on the menu, and a free 30 months that teases rather than exhausts the game.

## 1. Content audit (scripts/content-audit.ts, 20 seeded runs of 30 free months)

| Content | Build 8 | Build 9 | Free edition (Build 9) |
|---|---|---|---|
| Decrees | 41 | **86** | 64 (22 Full Game only) |
| Papal actions | 24 | **36** | 30 (6 Full Game only) |
| World missions (per region) | 6 | **18** | 12 (6 Full Game only) |
| Matters for decision | 152 | **188** (11 chains) | all, 12 of the new ones only appear after month 30 |
| Paths to triumph (win states) | 0 | **5** | visible, not reachable before month 36 |
| Ways to lose | death, crisis | death, crisis, **pushed out by the cardinals, Curia revolt, schism** | all |

What a player sees in the free 30 months:

| | Build 8 | Build 9 |
|---|---|---|
| Thoughtful player: decrees drafted | 18 of 41 (44%) | 18 of 86 (21%) |
| Casual player: mission types tried | 3.9 of 6 (65%) | 5.6 of 18 (31%) |
| Matters seen | 35 of 152 (23%) | 35 of 188 (19%) |
| Casual player, 10 years: decrees drafted | 37 of 41 (89%: the pool ran dry) | not exhausted |

## 2. Playtime against rivals (HowLongToBeat, read 14 Dec 2026)

| Game | Main | Main + extras | Completionist | Source |
|---|---|---|---|---|
| Reigns | 4 h | 7.5 h | 15.5 h | https://howlongtobeat.com/game/39382 |
| Reigns: Her Majesty | 3.5 h | 8 h | 25.5 h | https://howlongtobeat.com/game/51322 |
| Reigns: Game of Thrones | 3 h | 8.5 h | 20.5 h | https://howlongtobeat.com/game/61971 |
| Plague Inc. | 4 h | 13 h | 45 h | https://howlongtobeat.com/game/7090 |
| Suzerain | 11.5 h | 21.5 h | 36 h | https://howlongtobeat.com/game/83906 |

Reigns added 190 cards in its 10th-anniversary update (https://www.gameshedge.com/reigns-celebrates-10-years-with-free-update-adding-190-new-cards-and-more/).

Pontifex estimate: a month takes 30–60 s (one or two matters, then desk actions), so the free 30 months take about 20–30 minutes. A first triumph on Standard takes a median of about 150 months in the sims, so 1.5–2.5 hours. Five paths, three difficulties and the dynasty put the completionist figure at roughly 10–15 hours, in line with the Reigns games. These are estimates, not measured play sessions.

## 3. How you lose
- **Pushed out:** approval under 38% for 6 months in a row (9 on Gentle, 4 on Hardcore). Warnings start at month 2, and the Desk shows a red danger card.
- **Curia revolt:** Curia support (clergy, bishops and Unity) under 22 for the same number of months.
- **Schism:** Traditionalists under 12 while Curia Unity is under 30.
- Crisis (Faith or Unity at 8 or below, debt beyond €60m) and death in old age, as before.
- **Locks before the end:** Curia support under 30 stalls new decrees, synods and canonisations. Approval under 40% cancels journeys, audiences and Vatican events. Missions are refused in any region with diplomatic ties under 15 (diplomacy stays open).
- **Drift:** Curia support under 35 drains Unity, approval under 45% cuts collections, and secular powers under 30 drain Stability.

## 4. How you win: five paths to triumph
To win, meet all four goals of one path and hold them for 12 months in a row. No path counts in the first 24 months. A broken month slips the streak back 2 rather than resetting it. A triumph ends the reign with +50 legacy, and the dynasty continues.
- Pope of Unity: Unity 70, Traditionalists 50, Bishops 64, Approval 62.
- The Missionary Pope: Reach 78, weakest region strength 50, average ties 60, 6 mission decrees.
- The Reforming Pope: Stability 72, Authority 74, Treasury €100m, 6 Curia decrees.
- Pope of the Poor: Faith 75, Global South 75, Laity 68, 6 charity decrees.
- The Peacemaker: average freedom 66, average ties 63, Authority 72, 6 peace decrees.
On Gentle every target is 2 points lower. The decree counts never change.

## 5. Sims (scripts/strategy-sim.ts 40 240: 40 seeded runs of 20-year reigns)
'Strategic' is a thoughtful player who also chases one path.

| Difficulty | Style | Win % | Median months to win | Fastest |
|---|---|---|---|---|
| Gentle | casual | 48 | 170 | 116 |
| Gentle | thoughtful | 83 | 57 | 47 |
| Gentle | strategic | 95 | 79 | 35 |
| Standard | casual | 0 | – | – |
| Standard | thoughtful | 40 | 171 | 137 |
| Standard | strategic | 50 | 149 | 35 |
| Hardcore | casual | 0 | – | – |
| Hardcore | thoughtful | 13 | 204 | 199 |
| Hardcore | strategic | 10 | 208 | 161 |

How Standard reigns ended:
- casual: schism 25%, crisis 30%, death 38%.
- strategic: triumph 50%, death 38%, schism 5%.

No simulated player wins inside the free 30 months (this is tested).

The 10-year balance table (scripts/balance-sim.ts) still meets the Build 5 bounds, with two changes made on purpose:
- Hardcore thoughtful thriving is now 13% (it was 57%). Faction pressure makes Hardcore harsher, and the triumphs are now the goal there.
- A fully passive player on Gentle can go bankrupt in about 1 run in 40.
