# Pontifex: App Privacy answers (App Store Connect > App Privacy)

**Do you or your third-party partners collect data from this app?** Yes, optionally.

Answer from 1.0.3: **Contact Info → Email Address**, **Linked to You**, **Developer's Advertising or Marketing**. **Not used for tracking.** This applies even though email sign-up is optional.

Evidence from the code:
- No analytics, advertising, attribution or crash-reporting SDK in package.json.
- Saves, settings, achievements and on-device usage events are written only to on-device AsyncStorage.
- Optional email sign-up sends the email address to Modern Life's own website (modernlife.studio) to send new prayers, games and updates. The app stores the email address on the device only to retry a failed sign-up once on the next launch, and never writes it to analytics; it also stores subscription and dismissal settings and related usage events.
- If the player connects Game Center, achievements and scores are reported to Apple Game Center.
- StoreKit handles the in-app purchase. Apple handles it and no purchase data is sent to us.
- The app has no account and no tracking. `NSPrivacyTracking` is false. The privacy manifest in app.json declares `NSPrivacyCollectedDataTypeEmailAddress`, linked to the user, not used for tracking, with purpose `NSPrivacyCollectedDataTypePurposeDeveloperAdvertising`.

**Tracking:** No. **Privacy Policy URL:** https://modernlife.studio/pontifex-privacy-policy/ (covers Pontifex only; updated 29 Dec 2026).

Privacy manifest (app.json) declares required-reason APIs: UserDefaults CA92.1; File timestamp C617.1, 0A2A.1, 3B52.1; System boot time 35F9.1; Disk space E174.1, 85F4.1.
