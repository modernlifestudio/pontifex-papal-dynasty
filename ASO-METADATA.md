# PONTIFEX — App Store Connect metadata & ASO pack (Build 11)

Updated 13 Dec 2026 (Build 7) to match ASO-CORRECTED-BUILD6.md. The earlier version of this file described the old 8-era engine, which Build 3 replaced with the Papal Desk. That content is not reachable in the shipped app, so every claim that came from it has been removed.

The numbers below come from the code: src/papal/content.ts, src/papal/content-chains.ts, src/papal/hook.ts and src/papal/engine.ts.
- 260 matters for decision.
- 13 multi-month story chains, with 32 follow-up chapters.
- 131 decrees, 60 papal actions and 30 world missions, plus 5 paths to triumph.
- 16 objectives and 24 achievements.
- 6 measures, 6 groups of the faithful and 6 world regions.
- 5 income streams, 4 income sliders, 6 spending sliders and 5 fundraisers.
- 3 difficulties (Gentle, Standard, Hardcore) and 1 save.

British English throughout.

Competitor context (researched 12–13 Dec 2026):
- **Conclave: Pope Simulator**: free with IAP, rated 4+. Its subtitle is "Rule the Vatican Conclave". It is the closest direct competitor for "pope simulator" searches.
- **Reigns / Reigns: Her Majesty / Reigns: Game of Thrones**: paid at £2.99–£3.99, rated 4.75–4.84. They are the reference for decision-card sims.
- **Prime Minister UK Politics Sim**: free with a full-game unlock, rated 4.6 (UK). It is the benchmark for the turn hook (inbox, morning papers, adviser).

ASO rules applied:
- The keyword field is 100 characters, comma-separated, with no spaces.
- Don't repeat words already in the name, subtitle or category.
- No competitor or trademarked names in any field.
- Each localization has its own keyword field.

## Ready-to-paste fields

| Field | Value | Length |
|---|---|---|
| App Name | Pontifex: Pope Simulator | 24/30 |
| Subtitle | Catholic Church Strategy Game | 29/30 |
| Keywords (en-US & en-GB) | vatican,papal,papacy,cardinal,conclave,bishop,clergy,history,religion,leadership,politics,dynasty | 97/100 |
| Promotional Text | Lead the Church, navigate crises and shape its future. Every month brings new matters, and the papers judge you. Free to start, one-off unlock, no ads. | 151/170 |

**Why the subtitle changed (14 Dec 2026, Build 11):** Tom's growth plan suggested "Catholic Church Strategy Simulator", which is 34 characters and over Apple's 30-character limit, so it cannot be pasted as written. "Catholic Church Strategy Game" is 29 and keeps the plan's intent. "Pope" and "Simulator" are already in the app name, so the subtitle adds the new indexed words "catholic", "church", "strategy" and "game". "Vatican" moves to the keyword field, joined by "papacy", "clergy", "history", "religion" and "leadership" from the plan's keyword ideas. The plan's keywords are untested ideas, so check them against App Store search results before the first submission.

**Promotional text:** the plan's wording ("Lead the Church, navigate crises, shape its future and experience the challenges of papal leadership") is kept in spirit, shortened and ending with the free-to-start line. Promotional text can be edited at any time without a new build or review.

**Game Center (14 Dec 2026):** not added. It needs the Game Center capability, which changes the app's entitlements and provisioning profile, plus a native module. That is the signing risk Tom ruled out, and Pontifex already has 24 in-game achievements and a legacy score. Revisit only if Tom approves a profile change.

**Store brand note:** the in-app title stays *Pontifex: The Papal Dynasty*. The App Store name uses "Pope Simulator" because that is the highest-intent search phrase in this niche.

**UK English variant:** use the same keyword field for en-GB. All the words are spelled the same in UK and US English.

## Full App Store description

Lead the Catholic Church one month at a time.
Your aim: earn a historic triumph. Choose one of five paths, meet its four goals and hold them for a year, without the cardinals losing patience.
Every matter on your desk has a cost. Every decision is reported in the morning papers. Every pope is mortal.
Free to start, with a one-off Full Game unlock. No ads, no subscriptions, no tracking.

**YOUR PAPAL DESK**
- 260 matters for decision, from Vatican Bank scandals to earthquakes, apparitions, refugee crises and youth festivals.
- 13 story chains that return months later, so the consequences of your answers catch up with you.
- A Curia adviser counsels you on every matter, and the morning papers react to every month.

**GOVERN THE CHURCH**
- Balance six measures: Faith, Treasury, Unity, Reach, Stability and Authority.
- Keep six groups on side: laity, clergy, bishops, youth, the Global South and traditionalists.
- Draft and promulgate 131 decrees across doctrine, charity, missions, Curia reform and peace.
- Win by holding one of five paths to triumph for a full year, or lose the cardinals' confidence and be gently asked to step aside.
- 60 papal actions: apostolic journeys, canonisations, synods, audiences and Vatican events.

**RUN THE VATICAN TREASURY**
- Five income streams and a live balance sheet.
- Drag-to-set income and spending sliders, plus fundraisers from appeals to restoration bonds.
- Steer the budget through the Council. Overspend and the Vatican goes into debt.

**ACROSS THE WORLD**
- Six regions, from Latin America to Asia and the Pacific.
- Missions to strengthen the Church where it is persecuted or fading.

**EVERY POPE IS MORTAL**
- Your pope ages and dies, or renounces in crisis.
- The cardinals meet in conclave, and you choose your successor to carry on a papal dynasty (Full Game).

**PLAY YOUR WAY**
- Gentle, Standard and Hardcore difficulty (Hardcore is in the Full Game).
- 16 objectives and 24 achievements.
- Fully offline. Designed for iPhone.

The free edition covers the first 30 months of your pontificate. The Full Game unlocks an unlimited reign, conclaves and successors, and Hardcore.
Pontifex is a work of fiction. Its popes, cardinals and events are invented.

## Categories, age rating, pricing

- **Primary category:** Games > Strategy. **Secondary:** Games > Simulation.
- **Age rating:** confirm the questionnaire in App Store Connect. Persecution, disasters and scandals are described in text only, with no gore.
- **Price positioning:** **Free download** with one **One-Time Full Game Unlock** in-app purchase. Product ID `com.modernlife.pontifex.fullunlock`, a non-consumable IAP on Apple App ID 6846537971.
  - Full Game price: **£1.99 / $1.99**, one straight price after the free start. Tom set this on 13 Dec 2026. No launch price and no later increase.
  - No ads, no subscriptions, no data collection. App Privacy answer: "Data Not Collected".
- **Free tier:** the first 30 months of your pontificate, on Gentle or Standard. Achievements are earned in the free tier too.
- **Full Game unlock adds:**
  - An unlimited reign beyond the first 30 months.
  - Conclaves and papal successors, so you can build a papal dynasty.
  - Hardcore difficulty.
  - Restore Purchases is on the paywall and in Settings.
- **IAP listing:**
  - Reference name: "Full Game Unlock".
  - Display name: "Full Game".
  - Description (≤55): **Unlimited reign, conclaves, dynasty and Hardcore mode** (53/55).
  - Review screenshot: the Full Game sheet.
- **Competitive angle:** Conclave: Pope Simulator is free with IAP, so matching "free to start" removes the price barrier. "One payment, no subscriptions" remains our differentiator.

## Screenshot plan (6.9" iPhone first, then 13" iPad)

| # | Caption (big, 2–4 words) | Visual callout | Hook / keyword |
|---|---|---|---|
| 1 | Rule as Pope | The Papal Desk with an adviser line | pope simulator, papal |
| 2 | Stories Return Later | A story-chain matter with the note that it returns | decision, strategy |
| 3 | The Papers Judge You | The monthly report with the morning papers | politics |
| 4 | Balance the Books | The Treasury sliders | vatican |
| 5 | Choose Your Successor | The conclave screen | conclave, cardinal, dynasty |
| 6 | 24 Achievements | The achievements list | free, church |

Finished 6.9in, 6.5in and iPad 13in screenshots are in appstore/. Use high-contrast 2–4 word captions readable on mobile, with the key benefit in the first two screenshots.

## Remaining before submission
- The six screenshots above and an app preview video.
- Confirm the age rating questionnaire in App Store Connect.
- Set the Full Game price to £1.99 / $1.99.
- Privacy policy URL: https://modernlife.studio/pontifex-privacy-policy/
- Support URL: https://modernlife.studio/contact/
- Update the IAP description in App Store Connect to the 53-character text above.
