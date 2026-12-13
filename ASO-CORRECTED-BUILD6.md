# Pontifex: corrected App Store copy (Build 6, 13 Dec 2026)

**Why this file exists:** the Build 3 overhaul replaced the old 8-era engine with the Papal Desk. The live game (the one App.tsx actually loads) is set from 2029 onwards in 6 world regions. ASO-METADATA.md and the App Store Connect IAP description still advertise the old engine: "1,000+ decisions, 8 eras, 48 regions, 51 achievements, 8 scenarios, three save slots, 3,000 years". The shipped build has none of that. Under App Review Guideline 2.3.1 (accurate metadata), that copy risks rejection and 1-star "not as described" reviews. **Replace it with the text below before anyone submits.**

Every number below comes from the code at this commit (src/papal/content.ts, content-chains.ts, hook.ts and engine.ts):
- 80 matters for decision (48 original and 32 new), with 183 answers.
- 6 multi-month story chains (14 follow-up chapters).
- 41 decrees, 24 papal actions and 6 world missions.
- 16 objectives and 24 achievements.
- 6 measures and 6 groups of the faithful.
- 6 world regions.
- 5 income streams, 4 income sliders, 6 spending sliders and 5 fundraisers.
- 3 difficulties and 1 save.

No word "AI" anywhere. British English throughout.

## In-App Purchase (com.modernlife.pontifex.fullunlock)
| Field | Text | Length |
|---|---|---|
| Reference name | Full Game Unlock | – |
| Display name | Full Game | 9/30 |
| Description | Unlimited pontificate, conclaves, papal dynasty and Hardcore. One payment, no ads. | 82/55 ✗ |
| **Description (use this)** | Unlimited reign, conclaves, dynasty and Hardcore mode | 53/55 ✓ |

Apple caps the IAP description at 55 characters, so use the second line.

## App name, subtitle and keywords
| Field | Value | Length |
|---|---|---|
| App Name | Pontifex: Pope Simulator | 24/30 |
| Subtitle | Lead the Church as Pope | 23/30 |
| Keywords | papal,vatican,catholic,cardinal,conclave,church,bishop,saint,strategy,politics,decision,dynasty,rome | 100/100 |

## Promotional text (170 max)
Every month brings new matters: scandals, councils, disasters and conclaves. Your advisers counsel you, the papers judge you. Free to start, one-off unlock, no ads.
(164/170)

## Description
Lead the Catholic Church one month at a time.
Every matter on your desk has a cost. Every decision is reported in the morning papers. Every pope is mortal.
Free to start, with a one-off Full Game unlock. No ads, no subscriptions, no tracking.

**YOUR PAPAL DESK**
- 80 matters for decision, from Vatican Bank scandals to earthquakes, apparitions and youth festivals.
- 6 story chains that return months later, so the consequences of your answers catch up with you.
- A Curia adviser counsels you on every matter, and the morning papers react to every month.

**GOVERN THE CHURCH**
- Balance six measures: Faith, Treasury, Unity, Reach, Stability and Authority.
- Keep six groups on side: laity, clergy, bishops, youth, the Global South and traditionalists.
- Draft and promulgate 41 decrees across doctrine, charity, missions, Curia reform and peace.
- 24 papal actions: apostolic journeys, canonisations, synods, audiences and Vatican events.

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

## Screenshot captions (2–4 words, high contrast)
1. Rule as Pope: the Papal Desk with an adviser line.
2. Every Choice Costs: a matter card with effect chips.
3. The Papers Judge You: the monthly report with morning papers.
4. Balance the Books: the Treasury sliders.
5. Choose Your Successor: the conclave screen.
6. Free to Start: the achievements and Full Game sheet.

## Lines to delete from ASO-METADATA.md and App Store Connect
These claims are false for the shipped build:
- "3,000 years"
- "8 eras"
- "48 regions"
- "1,000+ authored decisions"
- "250+ crises"
- "100+ story chains"
- "180+ characters"
- "100 policies"
- "77 great projects"
- "100 milestones"
- "36 world powers"
- "74 linked indicators"
- "51 achievements"
- "8 scenarios"
- "Easy, Normal and Hard"
- "Three save slots plus save export and import"
- "Interplanetary and Galactic"
- "Seven ways to lead"
- "from St Peter to the stars"
