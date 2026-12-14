# Pontifex Build 10: the full game

Built 14 Dec 2026 from Tom's Build 9 playtest notes: tidy screens where text ran off, show counts next to menu items, expand every decree, mission, matter and action with pros and cons, and make the time to a first triumph match competitor playtime (Reigns, about 3 to 4 hours for the main game).

## What changed

**Layout**
- Segment menus (decree categories, Faithful action kinds) now wrap onto a second line instead of running off the right-hand edge.
- Header measure tiles: labels shrink to fit and the monthly change wraps under the value, so nothing spills on an iPhone SE or with large Dynamic Type.
- World map width follows the screen width (it was a fixed 358 points, too wide for an SE).
- Larger Dynamic Type is capped where headings would otherwise break mid-word (headings 1.6x, body 1.8x, chips 1.5x, tiles 1.3x).
- The end-of-reign screen pluralises months and objectives properly.
- Checked with scripts/qa-layout.cjs: 28 screens on iPhone SE (375 pt), iPhone 15 (393 pt) and iPhone 15 Pro Max (430 pt), each at normal text and at 1.35x text (simulated Dynamic Type), 168 screenshots. Horizontal overflow and clipped text issues found: **0**. Page errors: **0**.

**Counts next to menu items**
- Decrees: "All 131", then each category with its count (e.g. "Doctrine & Liturgy 28").
- Faithful: "Journeys 10", "Saints 10", "Audiences 10", "Synods 10", "Vatican Events 10", "Media 10".
- World: the region sheet heading reads "Missions and diplomacy · 30 missions" and the map caption shows how many missions you have tried.
- Papal Desk "At a glance" shows "Matters seen n/260".

**Content (src/papal/content-full.ts)**

| | Build 8 | Build 9 | Build 10 | Full Game only (B10) |
|---|---|---|---|---|
| Decrees | 41 | 86 | **131** | 42 |
| Papal actions | 24 | 36 | **60** | 18 |
| World missions | 6 | 18 | **30** | 12 |
| Matters (events) | 152 | 188 | **260** | 0 |
| Story chains | 11 | 11 | **13** (32 follow-up chapters) | |

Every new decree, action and mission has a gain and a cost (Influence, euros, a measure, a group or a region), and every choice on every new matter has a downside. tests/build10.test.ts checks this item by item.

**Balance**
- Triumph targets were recalibrated so all five paths are reachable (Traditionalists level out in the low 30s, so goals that needed 50+ were impossible).
- Difficulty shift on triumph goals: Gentle +4, Standard +2, Hardcore +3 (on top of each difficulty's own harsher drift).
- After year 1 a second matter arrives in a month 50% of the time (was 30%), so there is more to decide.
- The new packs are tuned (gains x1.2, losses x0.7, with extra softening on Traditionalist and unity losses), because the first draft made Standard far too punishing.

## Time to a first triumph (scripts/playtime-sim.ts, 60 dynasties per row, 75-year cap)

The playtime model counts seconds per thing a player does: Advance Month 8 seconds, reading and answering a matter 25 seconds, drafting a decree 15 seconds, an action 8 seconds, a mission 8 seconds, a budget session 30 seconds, a conclave 45 seconds. These are assumptions, not measured play, and they are set to a reading pace for a story game.

| Difficulty | Player | First triumph | Median months | Median hours | Middle half | Popes |
|---|---|---|---|---|---|---|
| Gentle | casual | 88% | 261 | 3.9 | 2.8 to 5.4 | 2 |
| Gentle | thoughtful | 98% | 89 | 1.7 | 1.4 to 4.7 | 1 |
| Gentle | focused | 100% | 78 | 1.5 | 1.5 to 1.6 | 1 |
| Standard | casual | 0% | | | | |
| Standard | thoughtful | 40% | 444 | 8.3 | 6.0 to 13.7 | 3 |
| **Standard** | **focused** | **92%** | **163** | **2.9** | **2.4 to 5.6** | 1 |
| Hardcore | casual | 0% | | | | |
| Hardcore | thoughtful | 8% | 669 | 11.9 | 6.5 to 15.5 | 4 |
| Hardcore | focused | 32% | 549 | 9.4 | 3.9 to 12.5 | 3 |

"Focused" plays towards whichever path is closest (the Desk shows path progress, so this is how a player chasing a win behaves). A focused Standard player takes about 2.9 hours to a first triumph, inside the Reigns range. Gentle is a shorter story mode.

**Idle time:** 0% of months had nothing to do in any row; there is always at least one affordable decree, action or mission. The free 30 months take about 25 to 35 minutes.

## One reign (scripts/strategy-sim.ts, 40 reigns, 20 years each)

| Difficulty | Player | Triumph | How reigns ended |
|---|---|---|---|
| Gentle | casual | 38% | death 55%, triumph 38%, still reigning 8% |
| Gentle | thoughtful | 78% | triumph 78%, death 20%, still reigning 3% |
| Gentle | focused | 100% | triumph 100% |
| Standard | casual | 0% | crisis 57%, death 35%, still reigning 5%, schism 3% |
| Standard | thoughtful | 0% | death 70%, still reigning 30% |
| Standard | focused | 57% | triumph 57%, death 30%, still reigning 13% |
| Hardcore | casual | 0% | crisis 88%, death 8%, schism 5% |
| Hardcore | thoughtful | 0% | death 68%, still reigning 30%, schism 3% |
| Hardcore | focused | 10% | death 55%, crisis 18%, still reigning 13%, triumph 10%, schism 5% |

**Ways of losing:** a crisis (a measure collapses), being pushed out (approval under 38 for months), a Curia revolt (the Curia bloc below 22), schism (Traditionalists under 12 and unity under 30), bankruptcy pressure, and old age, which hands the dynasty to a successor (Full Game).

## Ten-year health (scripts/balance-sim.ts, 40 runs)

| Difficulty | Player | Thriving | Crisis | Ran out of money | Avg measures |
|---|---|---|---|---|---|
| Gentle | passive | 0% | 0% | 10% | 53 |
| Gentle | casual | 80% | 0% | 0% | 63 |
| Gentle | thoughtful | 100% | 0% | 0% | 76 |
| Standard | passive | 0% | 95% | 100% | 38 |
| Standard | casual | 0% | 5% | 73% | 48 |
| Standard | thoughtful | 75% | 0% | 0% | 66 |
| Hardcore | passive | 0% | 100% | 100% | 39 |
| Hardcore | casual | 0% | 28% | 95% | 42 |
| Hardcore | thoughtful | 8% | 0% | 0% | 60 |

## What the free 30 months show (scripts/content-audit.ts, 20 runs)

| Player | Decrees drafted | Actions used | Mission types | Matters seen |
|---|---|---|---|---|
| casual | 10 of 131 | 13 of 60 | 6.6 of 30 | 38 of 260 |
| thoughtful | 19 of 131 | 8 of 60 | 2.3 of 30 | 38 of 260 |

Free players can see 89 of 131 decrees, 42 of 60 actions and 18 of 30 missions; the rest is marked Full Game. Nobody won a triumph inside the free 30 months (triumphs need at least 24 months plus 12 months held).

## Competitor check (14 Dec 2026)

| Game | UK price | Rating | Main game | Main + extras | Source |
|---|---|---|---|---|---|
| Reigns | £2.99 | 4.76 (1,043) | 4 h | 7.5 h | https://apps.apple.com/gb/app/reigns/id1114127463 , https://howlongtobeat.com/game/39382 |
| Reigns: Her Majesty | £2.99 | 4.82 (2,406) | 3.5 h | 8 h | https://apps.apple.com/gb/app/reigns-her-majesty/id1171040772 , https://howlongtobeat.com/game/51322 |
| Reigns: Game of Thrones | £3.99 | 4.75 (2,317) | 3 h | 8.5 h | https://apps.apple.com/gb/app/reigns-game-of-thrones/id1342309192 , https://howlongtobeat.com/game/61971 |
| Plague Inc. | £0.99 | 4.78 (29,085) | 4 h | 13 h | https://apps.apple.com/gb/app/plague-inc/id525818839 , https://howlongtobeat.com/game/7090 |
| Suzerain | Free + IAP | 4.55 (357) | 11.5 h | 21.5 h | https://apps.apple.com/gb/app/suzerain/id1590033408 , https://howlongtobeat.com/game/83906 |
| Conclave: Pope Simulator | Free + IAP | no ratings yet | | | https://apps.apple.com/gb/app/conclave-pope-simulator/id6770325623 |

Prices and ratings come from the iTunes Search API (UK store). HowLongToBeat times come from search excerpts because the site's own pages need a browser. Pontifex stays free to start with one £1.99/$1.99 Full Game unlock.

## Not changed
- No native modules and no entitlements. Price and product ID are unchanged. British English throughout.
