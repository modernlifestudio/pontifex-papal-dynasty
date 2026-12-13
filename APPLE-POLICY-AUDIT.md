# Pontifex: Apple App Store Review Guidelines audit (12 Dec 2026)

Status key: PASS = verified in code/config and tests; ACTION = needs a step outside the repo.

## 3.1.1 In-App Purchase
- PASS: Full Game Unlock is a non-consumable StoreKit product `com.modernlife.pontifex.fullunlock` (react-native-iap, lazy-loaded, graceful fallback). No external payment links or other purchase routes.
- PASS: Paywall shows the localized App Store price on the button and in the terms line ("One-time purchase of <price>, charged to your Apple ID… No ads, no subscriptions").
- PASS: Restore Purchases is visible on the Paywall, the main menu and the in-game Saves & Settings panel (tested in tests/cloud.test.ts).
- ACTION: Create the IAP in App Store Connect (App ID 6846537971), accept the Paid Apps agreement, attach the IAP to the version, and sandbox-test buy and restore.

## 5.1.1 / 5.1.2 Privacy and required-reason APIs
- PASS: `app.json` `ios.privacyManifests`: NSPrivacyTracking false, no tracking domains, NSPrivacyCollectedDataTypes [], accessed API reasons for UserDefaults (CA92.1), FileTimestamp (C617.1, 0A2A.1, 3B52.1), SystemBootTime (35F9.1), DiskSpace (E174.1, 85F4.1).
- PASS: `ITSAppUsesNonExemptEncryption: false`.
- PASS: In-app Privacy Policy (https://modernlife.studio/pontifex-privacy-policy/, the Pontifex policy, HTTP 200 on 13 Dec 2026) and Terms of Use (Apple Standard EULA) links on the menu, in Settings and on the Paywall.
- PASS: No analytics, ads, accounts or tracking SDKs. App Privacy answer: Data Not Collected.

## 2.1 App completeness / 4.0 Design
- PASS: No placeholder text (test scans App.tsx and src/ui for lorem ipsum, TODO, FIXME, "coming soon").
- PASS: Every screen sits inside SafeAreaView. The primary turn button is a full-width bar in the layout flow above the tab bar, so it can never be clipped. Scroll views have bottom padding.
- PASS: Vector icons replace all emoji in UI controls.
- PASS: Disclaimer on the menu: historical events are dramatised, future eras are fiction, not an official Church publication. Future-era content is marked fictional (audit: 281 future-era events, 0 unmarked).
- PASS: Zero machine-learning wording (the two-letter acronym or the full phrase) across code, UI, content, scripts, tests, config and docs (automated test).

## iCloud (2.23 / iCloud storage guidance)
- PASS: Only user-generated data syncs (save slots, achievements, unlock flag), via NSUbiquitousKeyValueStore through a local Expo module (`modules/icloud-kv`). The bundle is trimmed to under 900 KB, below the 1 MB key-value limit. Merging is last-write-wins per slot, the union of achievements, and an unlock that can never be lost.
- PASS: When offline, signed out, on web or in tests, the module does nothing and saves stay local.
- ACTION (blocks the next CI build): Turn on the iCloud capability (Key-Value storage) for App ID com.modernlife.pontifex in the Developer portal. Then regenerate the App Store provisioning profile and update the PROFILE_APP_B64 GitHub secret. The current profile does not carry the new `com.apple.developer.ubiquity-kvstore-identifier` entitlement, so manual signing would fail.

## Other
- PASS: Bundle id `com.modernlife.pontifex`, icon, splash and .github/workflows unchanged.
- PASS: Gate results: tsc 0 errors · vitest 72/72 · audit 9/9 · playtest 24/24, 0 collapses, Easy > Normal > Hard in all 8 · expo export ios OK.
