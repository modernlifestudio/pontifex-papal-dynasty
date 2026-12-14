# Pontifex: submission audit against the App Review Guidelines (13 Dec 2026, Build 8)

Checked against the code at this commit, the live URLs, and the web export. Items marked BLOCKER must be fixed before pressing Submit.

| Area | Result | Evidence and action |
|---|---|---|
| **Privacy policy URL (5.1.1)** | Pass | The Pontifex policy is published at https://modernlife.studio/pontifex-privacy-policy/ (HTTP 200 on 13 Dec 2026, identical to appstore/privacy-page/index.html). `SUPPORT.privacyUrl` now points there, so Settings and the Full Game sheet open it. |
| **Support URL (1.5)** | Pass | Use https://modernlife.studio/contact/ in App Store Connect (HTTP 200). https://modernlife.studio/support/ is a 404. The in-app contact is mailto:hello@modernlife.studio. |
| Terms of Use | Pass | Apple's standard EULA, https://www.apple.com/legal/internet-services/itunes/dev/stdeula/ returns 200. Linked in Settings and on the Full Game sheet. |
| Privacy manifest | Pass | app.json `ios.privacyManifests`: no tracking, no collected data, five required-reason API categories with reason codes. |
| App Privacy answers | Pass | "Data Not Collected". Evidence in APP-PRIVACY-ANSWERS.md. |
| Restore Purchases (3.1.1) | Pass | On the Full Game sheet and in Settings (tests check at least two places). |
| IAP metadata (2.3, 3.1) | Fix in ASC | The live IAP description is stale. Replace it with "Unlimited reign, conclaves, dynasty and Hardcore mode" (53 of 55). The IAP review screenshot should be the Full Game sheet. |
| Entitlements | Pass | The iCloud key-value entitlement was removed in 7151719. No push, no iCloud, no capabilities needed. The unused modules/icloud-kv Swift module still ships in the binary but is never imported. It is harmless but could be deleted in a later cleanup. |
| iPad layout (supportsTablet is true) | Pass | Content column is now capped at 720pt and centred on tablets. Checked in a browser at 1032×1376 on the Desk and Treasury: no overflow, no clipped text. iPad 13" screenshots are in appstore/. Not yet checked on a real iPad. |
| iPhone layout | Pass | qa-v6 and appstore shots at 390×844 and 375×667: no overflow, no page errors. |
| Metadata accuracy (2.3.1) | Pass after update | ASO-METADATA.md and ASO-CORRECTED-BUILD6.md now describe only what ships: 260 matters, 13 story chains, 131 decrees, 60 papal actions, 24 achievements, 6 regions, 3 difficulties. README.md now carries a note that its older sections describe an engine that is not loaded. |
| Screenshots (2.3.3) | Review before upload | Taken from the real game via the Expo web export in headless Chrome. They show real gameplay, but the fonts are the browser's, not iOS system fonts. Replace them with simulator or device screenshots from the TestFlight build if you can, or accept them if Apple's checks do not flag it. |
| App Preview (2.3.4) | Review before upload | appstore/pontifex-app-preview-886x1920.mp4, 26.7 s, H.264 with a silent audio track. It is footage of a real play-through of the web export. Apple wants previews captured from the app on the device. If App Store Connect rejects it, re-record on a device. |
| Completeness (2.1) | Pass for the build | No crashes in 8 test files (137 tests) and the browser runs. Not yet run on a physical iPhone: Build 6 is still queued for TestFlight, so this is the first real-device test. |
| Content (1.1, 1.2, 5.1) | Pass | Fiction, no real people, no user-generated content, no links to external web content other than policy pages. |
| Age rating (2.3.6) | Pass | Answers in AGE-RATING-ANSWERS.md. |
| Accessibility | Gap | Tab buttons and top boxes have labels. Dynamic Type and VoiceOver have not been audited. Do not claim accessibility features in the listing. |
| Rating prompt | Fixed | The "Rate Pontifex" link pointed to an Apple search page (which also returned 404 in my fetch). It now opens https://apps.apple.com/app/id6846537971?action=write-review. Untested until the app is live. |
| Audio | Gap | There is none. It is not required, but it limits polish. |
| Game Center | Gap | Not wired. It needs a native module and an entitlement, so it was left out as agreed. |

## Verdict
**Code and web blockers are cleared; not yet confirmed ready.** The privacy policy and support URL blockers are fixed. Still needed: upload the Build 8 binary to TestFlight, test it on a real iPhone and iPad (nothing has run on a device yet), set the Full Game price to £1.99 / $1.99 in App Store Connect, enter the store copy, screenshots and review notes, then get Tom's submission approval.
