# Pontifex: App Privacy answers (App Store Connect > App Privacy)

**Do you or your third-party partners collect data from this app?** No. Choose "Data Not Collected".

Evidence from the code at this commit:
- No analytics, advertising, attribution or crash-reporting SDK in package.json (dependencies are Expo, React Native, AsyncStorage, expo-haptics, expo-file-system, expo-document-picker, expo-sharing, react-native-svg, react-native-safe-area-context and react-native-iap).
- Saves, settings and achievements are written only to on-device AsyncStorage.
- The only network traffic is StoreKit for the in-app purchase. Apple handles it and no purchase data is sent to us.
- The app has no account, no identifiers and no tracking. `NSPrivacyTracking` is false and `NSPrivacyCollectedDataTypes` is empty in the privacy manifest in app.json.

**Tracking:** No. **Privacy Policy URL:** see the blocker in SUBMISSION-AUDIT.md: the live page does not yet cover Pontifex. A draft that does is in PRIVACY-POLICY-PONTIFEX.md.

Privacy manifest (app.json) declares required-reason APIs: UserDefaults CA92.1; File timestamp C617.1, 0A2A.1, 3B52.1; System boot time 35F9.1; Disk space E174.1, 85F4.1.
