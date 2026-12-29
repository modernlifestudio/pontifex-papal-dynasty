import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as GR from '../src/ui/growth';

const DAY = GR.DAY_MS;
const T0 = Date.UTC(2026, 11, 27, 12);
const app = readFileSync('App.tsx', 'utf8');

function fresh(sessions = 1): GR.GrowthState {
  let g = GR.startSession(null, T0, false);
  for (let i = 1; i < sessions; i++) g = GR.startSession(g, T0 + i * DAY, false);
  return g;
}
const calmReview = (now = T0 + 10 * DAY): GR.ReviewContext => ({ now, onboarding: false, purchasing: false, busy: false });
const calmNotif = (now = T0 + 10 * DAY): GR.NotifContext => ({ now, onboarding: false, busy: false, purchasing: false });

describe('Pontifex: sessions and first open', () => {
  it('counts cold starts as sessions', () => {
    expect(fresh(3).sessions).toBe(3);
  });
  it('a return from the background is a new session only after 30 minutes', () => {
    const g = fresh(1);
    expect(GR.resumeSession(g, T0 + 10 * 60 * 1000).sessions).toBe(1);
    expect(GR.resumeSession(g, T0 + 31 * 60 * 1000).sessions).toBe(2);
  });
  it('records first_open once for new installs and not for upgrades', () => {
    expect(GR.analyticsSummary(fresh(3)).first_open).toBe(1);
    const up = GR.startSession(null, T0, true);
    expect(up.upgrade).toBe(true);
    expect(GR.analyticsSummary(up).first_open).toBe(0);
  });
});

describe('Pontifex: review prompt guards (after first monthly report or conclave, from the 3rd session)', () => {
  it('never asks before a milestone', () => {
    expect(GR.reviewBlockReason(fresh(5), calmReview())).toBe('no_milestone');
  });
  it('never asks before the 3rd session, even after the milestone', () => {
    expect(GR.reviewBlockReason(GR.markReviewMilestone(fresh(1)), calmReview())).toBe('early_session');
    expect(GR.reviewBlockReason(GR.markReviewMilestone(fresh(2)), calmReview())).toBe('early_session');
    expect(GR.canRequestReview(GR.markReviewMilestone(fresh(3)), calmReview())).toBe(true);
  });
  it('never asks during onboarding, a purchase, or while a report or sheet is open', () => {
    const g = GR.markReviewMilestone(fresh(3));
    expect(GR.reviewBlockReason(g, { ...calmReview(), onboarding: true })).toBe('onboarding');
    expect(GR.reviewBlockReason(g, { ...calmReview(), purchasing: true })).toBe('purchasing');
    expect(GR.reviewBlockReason(g, { ...calmReview(), busy: true })).toBe('busy');
  });
  it('caps requests at 3 per rolling 365 days and keeps 120 days between them', () => {
    let g = GR.markReviewMilestone(fresh(3));
    const t1 = T0 + 10 * DAY;
    g = { ...GR.recordReviewRequest(g, t1), sessionPrompt: 'none' };
    expect(GR.reviewBlockReason(g, calmReview(t1 + 100 * DAY))).toBe('too_soon');
    const t2 = t1 + 121 * DAY;
    expect(GR.canRequestReview(g, calmReview(t2))).toBe(true);
    g = { ...GR.recordReviewRequest(g, t2), sessionPrompt: 'none' };
    const t3 = t2 + 121 * DAY;
    expect(GR.canRequestReview(g, calmReview(t3))).toBe(true);
    g = { ...GR.recordReviewRequest(g, t3), sessionPrompt: 'none' };
    const t4 = t3 + 121 * DAY;
    expect(t4 - t1).toBeLessThan(365 * DAY);
    expect(GR.reviewBlockReason(g, calmReview(t4))).toBe('year_cap');
    expect(GR.canRequestReview(g, calmReview(t1 + 366 * DAY))).toBe(true);
  });
  it('allows only one prompt per session and lets the notification offer go first', () => {
    const g = GR.markReviewMilestone(fresh(3));
    expect(GR.reviewBlockReason(g, { ...calmReview(), notificationOfferDue: true })).toBe('notification_first');
    expect(GR.reviewBlockReason(GR.recordNotificationOffer(g, T0), calmReview())).toBe('prompt_this_session');
  });
  it('records review_prompt_shown when the native prompt is requested', () => {
    expect(GR.analyticsSummary(GR.recordReviewRequest(GR.markReviewMilestone(fresh(3)), T0)).review_prompt_shown).toBe(1);
  });
  it('milestones come from closing the first monthly report or electing a successor in the conclave', () => {
    expect(app).toContain('<ReportSheet s={s} visible={report} onClose={closeReport} onShare={shareHeadline} />');
    expect(app).toContain('const closeReport = () => { setReport(false); setReportsClosed((n) => n + 1);');
    expect(app).toContain('if (reportsClosed > 0) updateGrowth((g) => GR.markNotificationMilestone(GR.markReviewMilestone(g)));');
    expect(app).toContain('onConclave(); onBump();');
    expect(app).toContain('if (conclaves > 0) updateGrowth((g) => GR.markReviewMilestone(g));');
  });
  it('uses the native StoreKit prompt, treats the title and setup as onboarding, and keeps the write-review link', () => {
    expect(app).toContain('requestNativeReview()');
    expect(app).toContain("const onboardingNow = screen !== 'game' || qs >= 0;");
    expect(app).toContain("Linking.openURL('https://apps.apple.com/app/id6846537971?action=write-review')");
    expect(app).not.toMatch(/do you (like|enjoy)/i);
    expect(readFileSync('modules/growth-native/ios/GrowthNativeModule.swift', 'utf8')).toContain('SKStoreReviewController.requestReview(in: scene)');
  });
});

describe('Pontifex: notification pre-prompt timing and cooldowns', () => {
  it('is not offered before the first monthly report, in onboarding, or in the first session', () => {
    expect(GR.shouldOfferNotifications(fresh(2), calmNotif())).toBe(false);
    const m = GR.markNotificationMilestone(fresh(2));
    expect(GR.shouldOfferNotifications(m, calmNotif())).toBe(true);
    expect(GR.shouldOfferNotifications(m, { ...calmNotif(), onboarding: true })).toBe(false);
    expect(GR.shouldOfferNotifications(m, { ...calmNotif(), busy: true })).toBe(false);
    expect(GR.shouldOfferNotifications(m, { ...calmNotif(), purchasing: true })).toBe(false);
    expect(GR.shouldOfferNotifications(GR.markNotificationMilestone(fresh(1)), calmNotif())).toBe(false);
  });
  it('"Not now" hides the offer for 14 days, and there are at most two automatic offers', () => {
    let g = GR.declineNotificationOffer(GR.recordNotificationOffer(GR.markNotificationMilestone(fresh(2)), T0), T0);
    g = { ...g, sessionPrompt: 'none' };
    expect(GR.shouldOfferNotifications(g, calmNotif(T0 + 13 * DAY))).toBe(false);
    expect(GR.shouldOfferNotifications(g, calmNotif(T0 + 14 * DAY))).toBe(true);
    g = GR.declineNotificationOffer(GR.recordNotificationOffer(g, T0 + 14 * DAY), T0 + 14 * DAY);
    g = { ...g, sessionPrompt: 'none' };
    expect(GR.shouldOfferNotifications(g, calmNotif(T0 + 60 * DAY))).toBe(false);
  });
  it('is not offered again once permission was decided', () => {
    const g = GR.markNotificationMilestone(fresh(3));
    expect(GR.shouldOfferNotifications({ ...GR.recordNotificationPermission(g, true, T0, 'card'), sessionPrompt: 'none' }, calmNotif())).toBe(false);
    expect(GR.shouldOfferNotifications({ ...GR.recordNotificationPermission(g, false, T0, 'card'), sessionPrompt: 'none' }, calmNotif())).toBe(false);
  });
  it('the iOS dialog is only requested from a user tap, and Settings has a reminder switch with recovery', () => {
    expect(GR.settingsEnableAction('granted')).toBe('schedule');
    expect(GR.settingsEnableAction('undetermined')).toBe('ask_system');
    expect(GR.settingsEnableAction('denied')).toBe('open_settings');
    expect(app.split('\n').filter((l) => l.includes('askNotificationPermission()')).length).toBe(3); // weekly card, Settings, and the 1.1.0 daily reminder card
    expect(app).toContain('testID="toggle-reminders"');
    expect(app).toContain('testID="reminder-card"');
  });
  it('records notification prompt events locally', () => {
    const g = GR.recordNotificationPermission(GR.recordNotificationOffer(GR.markNotificationMilestone(fresh(2)), T0), true, T0, 'card');
    const s = GR.analyticsSummary(g);
    expect(s.notification_prompt_shown).toBe(1);
    expect(s.notification_permission_result).toBe(1);
  });
});

describe('Pontifex: deep links', () => {
  const S = 'com.modernlife.pontifex://';
  const cases: [string, GR.DeepLinkRoute][] = [
    [S + 'play', { route: 'play' }],
    [S + 'setup', { route: 'setup' }],
    [S + 'desk', { route: 'desk' }],
    [S + 'treasury', { route: 'treasury' }],
    [S + 'decrees', { route: 'decrees' }],
    [S + 'faithful', { route: 'faithful' }],
    [S + 'world', { route: 'world' }],
    [S + 'world/europe', { route: 'world', region: 'europe' }],
    [S + 'world/latam', { route: 'world', region: 'latam' }],
    [S + 'world/africa', { route: 'world', region: 'africa' }],
    [S + 'world/asia', { route: 'world', region: 'asia' }],
    [S + 'world/namerica', { route: 'world', region: 'namerica' }],
    [S + 'world/mideast', { route: 'world', region: 'mideast' }],
    [S + 'world/atlantis', { route: 'world' }],
    [S + 'achievements', { route: 'achievements' }],
    [S + 'unlock', { route: 'unlock' }],
    [S + 'play?ppid=abc', { route: 'play' }],
    [S + 'desk/extra', { route: 'home' }],
    [S + 'treasury/extra/deep', { route: 'home' }],
    [S + 'nope', { route: 'home' }],
    ['spreadthegospel://play', { route: 'home' }],
    ['https://example.com/desk', { route: 'home' }],
  ];
  it.each(cases)('%s', (url, expected) => { expect(GR.parseDeepLink(url)).toEqual(expected); });
  it('handles empty input', () => { expect(GR.parseDeepLink(null)).toEqual({ route: 'home' }); });
  it('records region routes by name', () => {
    expect(GR.routeName({ route: 'world', region: 'asia' })).toBe('world/asia');
  });
  it('registers the scheme and listens for cold and warm links', () => {
    expect(JSON.parse(readFileSync('app.json', 'utf8')).expo.scheme).toBe('com.modernlife.pontifex');
    expect(app).toContain('Linking.getInitialURL()');
    expect(app).toContain("Linking.addEventListener('url'");
  });
  it('a link never starts, replaces or overwrites a pontificate, and never purchases', () => {
    const body = app.slice(app.indexOf('const applyLink'), app.indexOf('const queueLink'));
    expect(body).not.toContain('P.newGame');
    expect(body).not.toContain('startGame(');
    expect(body).not.toContain('purchaseFullUnlock');
    expect(body).not.toContain('removeItem');
    expect(body).toContain("case 'unlock': setPay(");
  });
});

describe('Pontifex: cross-links and brand separation', () => {
  it('links to Prayer Life, Spread the Gospel and Modern Life Studio, with Catholic Family hidden', () => {
    expect(GR.crossLinks().map((x) => x.id)).toEqual(['prayer_life', 'spread_the_gospel', 'catholic_books', 'modern_life', 'prayer_life_web', 'spread_the_gospel_web', 'catholic_family_web', 'faith_apps_web']);
    expect(GR.crossLinks().find((x) => x.id === 'prayer_life')?.appId).toBe('6820480958');
    expect(GR.crossLinks().find((x) => x.id === 'spread_the_gospel')?.appId).toBe('6846736972');
    expect(GR.SHOW_CATHOLIC_FAMILY).toBe(false);
    expect(GR.crossLinks(true).map((x) => x.id)).toContain('catholic_family');
    expect(app).toContain('GR.crossLinks().map(');
  });
  it('never links to President Sim or Housekeeping Club', () => {
    const all = (JSON.stringify(GR.crossLinks(true)) + JSON.stringify(GR.crossLinks())).toLowerCase();
    expect(all).not.toContain('6846552727');
    expect(all).not.toContain('president');
    expect(all).not.toContain('housekeeping');
    for (const f of ['App.tsx', 'src/ui/growth.ts', 'src/ui/growthNative.ts']) {
      const src = readFileSync(f, 'utf8').toLowerCase();
      expect(src).not.toContain('6846552727');
      expect(src).not.toContain('housekeeping');
      expect(src).not.toContain('president sim');
    }
  });
  it('uses the in-app App Store sheet for app links', () => {
    expect(readFileSync('modules/growth-native/ios/GrowthNativeModule.swift', 'utf8')).toContain('SKStoreProductViewController');
  });
});

describe('Pontifex: share links', () => {
  it('uses the plain App Store link and supports CPP ppid links', () => {
    expect(GR.storeLink()).toBe('https://apps.apple.com/app/id6846537971');
    expect(GR.storeLink('0a1b2c3d-1111-2222-3333-444455556666')).toBe('https://apps.apple.com/app/id6846537971?ppid=0a1b2c3d-1111-2222-3333-444455556666');
  });
  it('the pontificate card and headline share carry the App Store link, with no rewards', () => {
    expect(app).toContain('withShareLink(c.text, \'settings\')');
    expect(app).toContain('withShareLink(text, \'headline\')');
    expect(app).toContain('testID="report-share"');
    const headline = app.slice(app.indexOf('const shareHeadline'), app.indexOf('const rate ='));
    expect(headline).toContain('https://apps.apple.com/app/id6846537971');
    expect(headline).not.toMatch(/reward|influence \+/i);
  });
});

describe('Pontifex: on-device analytics', () => {
  it('records the required events and caps stored events at 500', () => {
    let g = fresh(1);
    for (const n of ['onboarding_complete', 'paywall_view', 'purchase', 'share_tap', 'review_prompt_shown'] as GR.AnalyticsEventName[]) g = GR.track(g, n, T0);
    const s = GR.analyticsSummary(g);
    for (const n of ['first_open', 'onboarding_complete', 'paywall_view', 'purchase', 'share_tap', 'review_prompt_shown'] as GR.AnalyticsEventName[]) expect(s[n]).toBe(1);
    for (let i = 0; i < 600; i++) g = GR.track(g, 'share_tap', T0);
    expect(g.events.length).toBe(GR.ANALYTICS_CAP);
  });
  it('drops free-text properties', () => {
    const g = GR.track(fresh(1), 'share_tap', T0, { placement: 'Someone wrote this', route: 'desk' });
    expect(g.events[g.events.length - 1].props).toEqual({ route: 'desk' });
  });
  it('onboarding completion is recorded once', () => {
    const g = GR.markOnboardingComplete(GR.markOnboardingComplete(fresh(1), T0), T0);
    expect(GR.analyticsSummary(g).onboarding_complete).toBe(1);
  });
  it('the app records paywall views, purchases and shares', () => {
    expect(app).toContain("trackGrowth('paywall_view', { placement: 'unlock' })");
    expect(app).toContain("trackGrowth('purchase', { product: 'full_unlock' })");
    expect(app).toContain("trackGrowth('share_tap', { placement: 'headline' })");
  });
  it('stores growth data locally only, with no analytics SDK or tracking, and declares optional email collection', () => {
    const src = readFileSync('src/ui/growth.ts', 'utf8') + readFileSync('src/ui/growthNative.ts', 'utf8');
    expect(src).not.toMatch(/fetch\(|XMLHttpRequest|amplitude|segment\.io|firebase|mixpanel|posthog/i);
    expect(src).toContain('AsyncStorage');
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(Object.keys(pkg.dependencies).some((d) => /amplitude|segment\.io|firebase|mixpanel|posthog|sentry/i.test(d))).toBe(false);
    const manifest = JSON.parse(readFileSync('app.json', 'utf8')).expo.ios.privacyManifests;
    expect(manifest.NSPrivacyCollectedDataTypes).toEqual([
  {
    "NSPrivacyCollectedDataType": "NSPrivacyCollectedDataTypeEmailAddress",
    "NSPrivacyCollectedDataTypeLinked": true,
    "NSPrivacyCollectedDataTypeTracking": false,
    "NSPrivacyCollectedDataTypePurposes": [
      "NSPrivacyCollectedDataTypePurposeDeveloperAdvertising"
    ]
  }
]);
    expect(manifest.NSPrivacyTracking).toBe(false);
  });
  it('round-trips through local storage', async () => {
    const mem = new Map<string, string>();
    const store = { getItem: async (k: string) => mem.get(k) ?? null, setItem: async (k: string, v: string) => { mem.set(k, v); } };
    const g = GR.markReviewMilestone(fresh(2));
    await GR.saveGrowth(store, g);
    expect(GR.GROWTH_KEY.startsWith('pontifex')).toBe(true);
    expect(await GR.loadGrowth(store)).toEqual(g);
  });
});

describe('Pontifex: zero banned wording in new growth code and UI', () => {
  const files: string[] = [];
  const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(tsx?|json|swift)$/.test(f)) files.push(p); } };
  walk('modules/growth-native');
  it('growth code, the app and metadata do not use the banned terms', () => {
    // Case-sensitive for the short term: content ids such as "f-ai" are ordinary words, not the banned term.
    const WORD = new RegExp('\\b' + 'A' + 'I' + '\\b');
    const PHRASE = new RegExp('artificial ' + 'intelligence', 'i');
    const BOT = new RegExp('chat' + 'bot', 'i');
    const hits = ['App.tsx', 'app.json', 'src/ui/growth.ts', 'src/ui/growthNative.ts', ...files].filter((f) => { const x = readFileSync(f, 'utf8'); return WORD.test(x) || PHRASE.test(x) || BOT.test(x); });
    expect(hits).toEqual([]);
  });
});
