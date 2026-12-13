# Pontifex: App Review notes (paste into App Store Connect > App Review Information > Notes)

**Contact:** Tom Cox, hello@modernlife.studio. Please email rather than phone.
**Sign-in:** none. The app has no accounts, no login and no server.

## What the app is
Pontifex: The Papal Dynasty is a single-player, offline, turn-based strategy game. The player is a fictional Pope who answers matters on the Papal Desk each month, sets a Vatican budget, drafts decrees and raises funds. All popes, cardinals and events are invented. The app says so in Settings.

## How to test in two minutes
1. Tap "Begin a new pontificate", then "Begin as Pope". Skip the three-step quick start, or read it.
2. On the Papal Desk, answer the matter (an adviser's suggestion is marked "Advised"), then tap "Advance Month". The monthly report opens with the morning papers.
3. The free edition covers the first 30 months. To reach the limit quickly, advance month after month; the Full Game sheet appears when the 30 free months are used.
4. In-app purchase: Settings > Full Game > "Unlock Full Game" (one non-consumable, `com.modernlife.pontifex.fullunlock`). "Restore Purchases" is on the same sheet and in Settings.
5. What the purchase unlocks: play beyond month 30, electing a successor at the conclave (papal dynasty) and Hardcore difficulty.

## Things reviewers often ask
- **Ads, tracking, accounts, analytics:** none. No third-party SDKs other than StoreKit (react-native-iap).
- **Data collected:** none. Saves, settings and achievements stay on the device (AsyncStorage). App Privacy answer: Data Not Collected.
- **Network use:** only StoreKit for the purchase. The game works fully offline.
- **Religious content:** a fictional simulation of leading the Catholic Church. It is respectful and contains no real people. Scandals and persecution appear as text only, with no graphic content.
- **Subscriptions:** none. One payment, no ads.
- **iCloud / push notifications / HealthKit / location:** none are used. No entitlements are requested.
- **Encryption:** ITSAppUsesNonExemptEncryption is false.
- **Links:** Privacy Policy (https://modernlife.studio/pontifex-privacy-policy/), Terms of Use (Apple standard EULA) and a support email are in Settings and on the Full Game sheet.
- **Price:** free to start; the Full Game is one non-consumable purchase at £1.99 / $1.99. No subscription.
- **Support URL:** https://modernlife.studio/contact/
