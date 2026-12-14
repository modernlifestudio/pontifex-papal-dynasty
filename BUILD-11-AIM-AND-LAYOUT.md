# Pontifex Build 11: the aim of the game, layout audit, free-versus-paid review

14 Dec 2026, from Tom's Build 10 feedback: things still run off screen, "what's the aim of the game?", and is the 30-month free period right.

## 1. Layout: what was fixed

The Build 10 audit only checked text, on three phones in light mode at two text sizes. Build 11 uses scripts/qa-layout2.cjs, which also checks charts, images and every element with a test ID, in light and dark mode, and flags text that is clipped, past the screen edge or outside its container.

Found and fixed:
- Metric inspector: "Rising to €97m in 6 months" ran off the right edge. It now wraps.
- The 6-month trend chart was a fixed 300 points wide. It now measures its card and never exceeds it.
- The tab bar label "Papal Desk" wrapped onto two lines at large text. Tab labels now stop growing at 1.15x and centre.
- Header: score tile labels no longer use capitals with wide letter-spacing, so "Authority" and "Treasury" fit; the date and pope line wrap rather than clip; the influence pill grows with the text.
- Settings rows (e.g. "Contact us" with the email address) now wrap beside their arrow.
- The balance sheet's surplus/deficit box now shrinks instead of pushing past the edge.
- A safety net in index.ts caps every piece of text at 1.6x, so no screen can be pushed off the edge by the largest Dynamic Type settings; Body text was lowered from 1.8x to 1.6x to match.

Results actually seen (web export in Chrome, text scaled by script):
- iPhone SE/mini 375 x 667 and 375 x 812, iPhone 15 390 x 844 and Pro Max 430 x 932, in light and dark mode at 1x, 1.35x and 1.6x text: 0 issues and 0 page errors. This full run was made on the build just before the last small fixes (aim card moved below the matters, balance-sheet box, settings links, trend chart).
- On the final build, only one run completed: SE 375 x 667, light, 1x text, about 45 states including the new aim sheet (from the header and from Settings): 0 issues. A repeat of the full matrix on the final build was started but had not finished when the build was cut, so it is not claimed here.
- Every one of the 260 matters rendered one by one at 1.6x text on an SE and an iPhone 15: 0 issues. Every one of the 131 decree sheets on an SE at 1.35x: 0 issues. (Both ran before the final small fixes.)
- iPad (820 x 1180): a run was started but did not finish; not claimed.
- 320-point-wide screen at 1.6x text (no current iPhone is that narrow): header score tiles and one long email link still show clipped in the web test. On a phone the tiles shrink to fit. Not fixed.
- States covered per phone: title, setup (every gift and origin), all quick-start steps, Desk, aim sheet, triumph cards, influence sheet, all six metric inspectors, report, Treasury (spend and fund sheets), Decrees (every category and a sheet), locked sheet, paywall, all six Faithful kinds, World and all six region sheets, Settings, Achievements, all six end-of-reign screens, danger state, free-limit state.
- Limits: this is a web export, not a real iPhone, so it is a strong check but not a substitute for looking at the app on a device.

## 2. The aim of the game

Short version (for Tom, and shown on the Desk):

> Lead the Church as pope and earn a historic triumph: meet all four goals of one of five paths and hold them for 12 months in a row, without being forced out first.

Where it appears:
- Title screen: "The aim: earn a historic triumph before the cardinals lose patience."
- Quick start: a new first step, "Your aim".
- Papal Desk: a gold "Your aim" card for the first three months, and the "Your aim · paths to triumph" card always; both open the full text.
- A "?" button in the header on every screen, opening "The aim of the game".
- Settings: "The aim of the game".

The full text (src/papal/aim.ts) covers: your aim, how you play, the five paths, what ends a reign early (approval under 38% for several months, Curia revolt, schism, a crisis, old age), what happens after a reign (conclave and successor), and what is free versus Full Game. Numbers come from the engine constants, so it cannot drift from the rules.

## 3. Free versus paid review

Method: scripts/free-vs-full.ts and scripts/playtime-sim.ts. These are simulated players with an assumed time per action (8 s per month, 25 s per matter, 15 s per decree, 8 s per action or mission, 30 s per budget session, 45 s per conclave). Real reading speed varies, so each figure is shown at 0.7x, 1x, 1.5x and 2x.

**The free 30 months (Standard)**
- About 30 minutes in the model; 21 minutes for a fast reader and 45 to 60 minutes for a slow or first-time player who explores.
- Every simulated player was still reigning at month 30 (100%), so nobody is cut off by a game over before the paywall.
- The free months show about 38 of 260 matters, 10 to 19 of 131 decrees drafted, and 89 decrees, 42 actions and 18 missions are available.
- A triumph is impossible inside the free months (24 months before a path can be held, plus 12 held). The best simulated player had 2 of 4 goals met on one path by month 30 (median), and path progress bars are visible throughout.

**The full game (Standard)**
- A focused player wins about 90% of the time (36 of 40 dynasties), after a median 2.7 hours in the model: 1.9 h (fast), 2.7 h, 4.1 h (slow), 5.5 h (explorer). Middle half of runs at 1x: 2.4 to 6.3 h.
- The free part is about 18% of the time to a first triumph.
- Gentle is about 1.5 to 1.7 h; Hardcore is about 9 h for focused players (32% win).

**Rivals**

| Game | Price (UK App Store, 14 Dec 2026) | Rating | Time to finish | Free portion |
|---|---|---|---|---|
| Reigns | £2.99 | 4.76 (1,043) | main 4 h, with extras 7.5 h (HowLongToBeat) | none, paid upfront |
| Reigns: Her Majesty | £2.99 | 4.82 (2,406) | 3.5 h / 8 h | none |
| Reigns: Game of Thrones | £3.99 | 4.75 (2,317) | 3 h / 8.5 h | none |
| Plague Inc. | £0.99 | 4.78 (29,085) | 4 h / 13 h | none |
| Suzerain | free, packs from £1.99 up to £17.99 | 4.55 (357) | main 11.5 h / 21.5 h | the whole game, with ads; packs remove ads |
| Conclave: Pope Simulator (closest rival) | free, one £4.99 in-app purchase | no ratings yet | not listed; swipe cards with endings, a daily seeded challenge | free, scope of the purchase not stated on its page |
| Pontifex | free, one £1.99 unlock | new | first triumph about 2.7 h (Standard, focused) | first 30 months, about 30 to 60 min |

Sources: App Store pages and the iTunes Search API (UK) for prices, ratings and descriptions: https://apps.apple.com/gb/app/reigns/id1114127463 , https://apps.apple.com/gb/app/reigns-her-majesty/id1171040772 , https://apps.apple.com/gb/app/reigns-game-of-thrones/id1342309192 , https://apps.apple.com/gb/app/plague-inc/id525818839 , https://apps.apple.com/gb/app/suzerain/id1590033408 , https://apps.apple.com/gb/app/conclave-pope-simulator/id6770325623 . Times: HowLongToBeat, https://howlongtobeat.com/game/39382 , /51322 , /61971 , /7090 , /83906 (read from search excerpts, because its pages need a browser). Suzerain's "play the entire game for free by watching ads" and Conclave's feature list are from their App Store descriptions. A wider note on trial length: RevenueCat's 2026 analysis of 17,000 apps (https://www.revenuecat.com/blog/growth/free-trial-length) found longer free trials converting better for subscriptions (42.5% median for 17+ days versus 25.5% for 4 days or less), but that is subscription trials, not a one-off game unlock, so it is only a loose pointer.

**Recommendation: keep 30 months and £1.99/$1.99.**
- 30 to 60 minutes is long enough to understand the loop, see the strategy layer and the story chains, and feel a path moving, and short enough that the aim (a triumph) stays behind the unlock. It is about a sixth of the time to a first win.
- Nobody dies or is forced out before the paywall, so the free ending is a clean "continue" rather than a failure.
- At £1.99 Pontifex costs less than the Reigns games (£2.99 to £3.99) for a similar 3 to 4 hours to a first win, and less than half of Conclave's £4.99. Plague Inc. (£0.99) is the only cheaper paid game listed. There is room to charge more, but the price was set by Tom on 13 Dec 2026 and the evidence is not clear-cut enough to change it.
- Risk to watch after launch: because no win fits in the free months, conversion depends on the aim being clear. Build 11 adds that. If the first-month conversion is weak, the first thing to test is showing a "first goal reached" moment inside the free months, not moving the paywall.
- No change was made to the paywall point or the price.

## 4. Store metadata (from the 14 Dec growth plan)
- Subtitle: the plan's "Catholic Church Strategy Simulator" is 34 characters, over Apple's 30. Use "Catholic Church Strategy Game" (29).
- Promotional text: 151 characters, built from the plan's wording, ending "Free to start, one-off unlock, no ads."
- Keywords (97 of 100): vatican, papal, papacy, cardinal, conclave, bishop, clergy, history, religion, leadership, politics, dynasty. No word repeats the name or subtitle.
- Game Center: not added. It needs a capability that changes the app's entitlements and provisioning profile, plus a native module, which is the signing risk Tom ruled out. Pontifex already has 24 in-game achievements and a legacy score.
- Nothing was changed in App Store Connect.
