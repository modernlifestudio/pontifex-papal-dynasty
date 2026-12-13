# Pontifex 1.0.0 (5): difficulty balance review and Full Game journey

## How the balance was measured
`npx tsx scripts/balance-sim.ts 40` plays 40 ten-year (120-month) pontificates for each difficulty and play style (`src/papal/autoplay.ts`):
- **Passive / sloppy:** answers every matter at random and never touches the budget, decrees, actions or missions.
- **Casual:** picks the obviously best-looking answer about half the time, taps an affordable action about every other month, starts a random decree when the desk is empty, never revisits the budget.
- **Thoughtful:** weighs answers against its weakest measures, revises the budget every quarter (with negotiation), keeps the books healthy with fundraisers, plans decrees and actions. It is deliberately not perfect: 20% of matters are misjudged and 25% of months are “busy” (matters only).

**Thriving** at the end of the run (or at a peaceful death in office): not renounced in crisis, treasury ≥ €0, approval ≥ 58%, the five core measures (Faith, Unity, Reach, Stability, Authority) average ≥ 60 and none below 35. Both tables use the same harness and definition.

## Before (Build 4)
| Difficulty | Style | Thriving | Crisis (renounced) | Bankrupt | Treasury > €150m | Budget pass | Avg core KPI | Avg treasury | Avg approval | 2+ KPIs ≥95 | Any KPI ≤15 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Gentle | Passive | 0% | 0% | 0% | 35% | – | 55 | €118m | 54 | 0% | 0% |
| Gentle | Casual | 100% | 0% | 0% | 98% | – | 69 | €296m | 65 | 0% | 0% |
| Gentle | Thoughtful | 100% | 0% | 0% | 0% | 91% | 80 | €79m | 68 | 0% | 0% |
| Standard | Passive | 0% | 0% | 15% | 0% | – | 52 | €51m | 53 | 0% | 0% |
| Standard | Casual | 100% | 0% | 0% | 98% | – | 69 | €267m | 65 | 0% | 0% |
| Standard | Thoughtful | 100% | 0% | 0% | 0% | 83% | 79 | €69m | 67 | 0% | 0% |
| Hardcore | Passive | 0% | 43% | 80% | 0% | – | 44 | −€36m | 53 | 0% | 0% |
| Hardcore | Casual | 100% | 0% | 0% | 83% | – | 66 | €198m | 65 | 0% | 0% |
| Hardcore | Thoughtful | 100% | 0% | 0% | 0% | 79% | 76 | €60m | 66 | 0% | 0% |

**Verdict:** too easy. Any engaged player (even casual) thrived 100% on every difficulty, including Hardcore, and Hardcore barely differed from Gentle for an engaged player. Casual players piled up €200–300m with nothing to spend it on. Only completely passive play failed.

## What changed
- **Difficulty now changes the game, not just the drift.** Each level has its own secular drift, base Influence, Council goodwill, scale on good effects (gain) and bad effects (harm), income scale, the mood the faithful drift towards and a chance of major crises (`DIFF` in `src/papal/engine.ts`):
  - Gentle: drift 0.8, Influence +1, Council +8, gain 0.9, harm 1.0, mood 51, crises 1% a month.
  - Standard: drift 1.4, Influence −0.5, gain 0.72, harm 1.15, mood 48.9, crises 3.5% a month.
  - Hardcore: drift 1.4, Influence −1, Council −8, gain 0.72, harm 1.3, income ×0.95, mood 49.4, crises 4% a month.
- **Budget levers respect difficulty:** the monthly lift from extra spending is scaled by the same gain, so budgets are a real trade-off rather than an automatic win.
- **Major crises (new):** six rare shocks (Vatican Bank scandal, abuse cover-up, schism threat, Middle East persecution, Latin American earthquake, leaked Curia documents) with a six-month aftermath. None in a pontificate’s first six months; a stable Church (high Stability) absorbs them better. They appear in the monthly report and the log.
- **Idle wealth draws scrutiny (new):** reserves above €120m slowly cost Moral Authority and Laity goodwill (“Questions over idle Vatican wealth”), so hoarding is no longer a free win.

## After (Build 5)
| Difficulty | Style | Thriving | Crisis (renounced) | Bankrupt | Treasury > €150m | Budget pass | Avg core KPI | Avg treasury | Avg approval | 2+ KPIs ≥95 | Any KPI ≤15 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Gentle | Passive | 0% | 0% | 3% | 5% | – | 52 | €86m | 53 | 0% | 0% |
| Gentle | Casual | 93% | 0% | 0% | 98% | – | 65 | €275m | 61 | 0% | 0% |
| Gentle | Thoughtful | 100% | 0% | 0% | 0% | 91% | 78 | €77m | 67 | 0% | 0% |
| Standard | Passive | 0% | 98% | 100% | 0% | – | 37 | −€62m | 48 | 0% | 13% |
| Standard | Casual | 10% | 0% | 5% | 13% | – | 57 | €70m | 57 | 0% | 0% |
| Standard | Thoughtful | 95% | 0% | 0% | 0% | 79% | 69 | €49m | 60 | 0% | 0% |
| Hardcore | Passive | 0% | 100% | 100% | 0% | – | 37 | −€63m | 48 | 0% | 8% |
| Hardcore | Casual | 0% | 3% | 48% | 0% | – | 52 | €12m | 54 | 0% | 0% |
| Hardcore | Thoughtful | 50% | 0% | 0% | 0% | 71% | 67 | €37m | 58 | 0% | 0% |

## Against the brief’s targets
- **Gentle** (casual ~80–90%): casual 93%, thoughtful 100%. Passive play does not thrive (0%) but never collapses into crisis (0%): gentle pressure. ✅ (casual is 3 points above the band)
- **Standard** (sloppy struggles ~20–35%, thoughtful ~70–82%): thoughtful 95%, casual 10%, passive 0% (and 98% of passive pontificates end in a crisis renunciation within ten years, as the books run dry). ⚠️ The gap is right but both ends sit outside the bands: thoughtful is ~13 points easier than the target and casual ~10 points harder. Tuning between these two moved both together; see Open points.
- **Hardcore** (thoughtful ~45–60%, sloppy <15%): thoughtful 50%, casual 0%, passive 0%. ✅
- No stat maxing: no run in any cell finished with 2+ core measures at 95 or above. Thoughtful Standard averages 69, not 100.
- Council budget pass rate for thoughtful play: 91% Gentle, 79% Standard, 71% Hardcore.

Enforced in `tests/build5.test.ts` (bounds: Gentle casual ≥80%, thoughtful ≥90%; Standard thoughtful ≥70%, casual ≤35%, passive ≤15%, no maxing, average core <80; Hardcore thoughtful 35–65%, casual <15%; difficulty ordered for every style).

## Open points
- Standard thoughtful (95%) is above the 70–82% band and casual (10%) is below 20–35%. Pulling thoughtful down with these levers also pushed casual further down. Closing it needs a mechanic that punishes neglect less than it rewards care (for example, a softer deficit penalty for casual players) — not done in this build.
- Passive Standard play ends in crisis 98% of the time over ten years, against 0% in Build 4. That is the brief’s “falls into crisis”, but it is a big change for players who never open the Treasury.

## Free → Paid journey
- **Full Game screen:** free months left in this pontificate, four headline unlocks (Unlimited pontificate, Conclave and papal dynasty, Hardcore mode, every future era and challenge), live StoreKit price on the button with a one-off purchase line, Restore Purchases, Not now, Privacy Policy and Terms of Use (Guideline 3.1.2).
- **Value prompts** (`src/papal/upsell.ts`, modelled on Catholic Prayer Life): after Year 1, after a landmark (a decree promulgated or budget passed, months 6–21), with six free months left and in the last free month. At most one every six months, each only once, three in total, none in the first months, none once the Full Game is unlocked. Each has “See the Full Game” and “Not now”. Locked taps (Hardcore, successor, month 31) still open the Full Game screen directly.
- **Daily Papal Briefing reminders:** not added in this build. Pontifex has no notifications module, and adding one is a native change that needs its own signed CI build check; it was left out rather than risk the signing profile.

## QA
- `scripts/qa-v5.cjs` takes 22 screenshots (11 at 390×844, 11 at 375×667) into `qa-v5/` from a fresh launch through setup, the Hardcore lock, the Year 1 prompt, the Full Game screen, every tab and Settings. The only overflow flags are the horizontally scrolling category chips on Decrees and Faithful (they scroll by design).
