# Pontifex 1.0.0 (7): depth for long reigns, App Store package

## Content
- Matters for decision: 80 → **152** (328 answers). 104 are new since Build 5's 48.
- Story chains: 6 → **11**. New chains: a lost gospel fragment, a nuncio who goes his own way, a papal visit to a divided nation, an abbey for sale, a refugee crisis. Each has branching middle chapters and a last chapter. Chain-only chapters: 29.
- 52 new standalone matters, written for British English. No American spellings and no banned words (tests check).
- New matters are tuned slightly harder (positive effects x0.8, negative x1.3) so the larger pool keeps the Build 5 balance targets. See src/papal/content-chains-2.ts.

## Balance (scripts/balance-sim.ts, 100 ten-year runs per cell)
| Difficulty | Style | Thriving |
|---|---|---|
| Gentle | casual / thoughtful | 98 / 100 |
| Standard | passive / casual / thoughtful | 0 / 12 / 96 |
| Hardcore | casual / thoughtful | 1 / 60 |

## App
- iPad: the content column is capped at 720pt and centred.
- "Rate Pontifex" now opens the App Store review page.
- buildNumber 7.

## App Store package
Everything is in appstore/: screenshots at 6.9in (1320×2868), 6.5in (1284×2778) and iPad 13in (2064×2752), the App Preview video, review notes, age rating, App Privacy, featuring nomination text, a draft privacy policy and SUBMISSION-AUDIT.md. Scripts to regenerate: scripts/appstore-shots.cjs, scripts/appstore-preview.cjs, scripts/appstore-preview.sh.
