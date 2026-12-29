import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as G from '../src/engine';
const b = (o: Partial<G.SyncBundle>): G.SyncBundle => ({ ...G.EMPTY_BUNDLE, saves: {}, ...o });
describe('iCloud sync merge', () => {
  it('last write wins per save slot', () => {
    const m = G.mergeBundles(b({ saves: { 'slot-1': { data: 'old', updatedAt: 1 }, autosave: { data: 'A', updatedAt: 9 } } }), b({ saves: { 'slot-1': { data: 'new', updatedAt: 5 }, 'slot-2': { data: 'B', updatedAt: 2 } } }));
    expect(m.saves['slot-1'].data).toBe('new'); expect(m.saves.autosave.data).toBe('A'); expect(m.saves['slot-2'].data).toBe('B');
  });
  it('achievements are unioned and a purchase is never lost', () => {
    const m = G.mergeBundles(b({ achievements: ['a', 'b'], fullUnlock: true, unlockAt: 7 }), b({ achievements: ['b', 'c'] }));
    expect(m.achievements).toEqual(['a', 'b', 'c']); expect(m.fullUnlock).toBe(true); expect(m.unlockAt).toBe(7);
    expect(G.mergeBundles(b({}), m)).toEqual(G.mergeBundles(m, b({})));
  });
  it('merge is idempotent', () => { const x = b({ saves: { autosave: { data: 'x', updatedAt: 3 } }, achievements: ['z'] }); expect(G.mergeBundles(x, x)).toEqual(x); });
  it('fits the iCloud key-value limit by dropping the oldest saves only', () => {
    const big = 'x'.repeat(400_000); const f = G.fitBundle(b({ saves: { a: { data: big, updatedAt: 1 }, c: { data: big, updatedAt: 3 }, d: { data: big, updatedAt: 2 } }, achievements: ['keep'], fullUnlock: true }));
    expect(G.bundleBytes(f)).toBeLessThanOrEqual(G.KV_SAFE_BYTES); expect(G.KV_SAFE_BYTES).toBeLessThan(G.KV_LIMIT_BYTES);
    expect(Object.keys(f.saves).sort()).toEqual(['c', 'd']); expect(f.achievements).toEqual(['keep']); expect(f.fullUnlock).toBe(true);
  });
  it('parses damaged or foreign cloud data safely', () => {
    for (const raw of [null, '', '{', '{"v":2}', '[]', '{"v":1,"achievements":[1,"ok"],"fullUnlock":"yes"}']) { const p = G.parseBundle(raw); expect(p.v).toBe(1); expect(p.fullUnlock).toBe(false); }
    expect(G.parseBundle('{"v":1,"achievements":[1,"ok"]}').achievements).toEqual(['ok']);
  });
});
describe('App Store configuration', () => {
  const app = JSON.parse(readFileSync('app.json', 'utf8')).expo;
  it('keeps the bundle id and declares no iCloud key-value entitlement', () => {
    expect(app.ios.bundleIdentifier).toBe('com.modernlife.pontifex');
    expect(app.ios.entitlements ?? {}).not.toHaveProperty('com.apple.developer.ubiquity-kvstore-identifier');
    expect(JSON.stringify(app)).not.toContain('ubiquity');
  });
  it('has a privacy manifest with no tracking and declared optional email collection', () => {
    const pm = app.ios.privacyManifests; expect(pm.NSPrivacyTracking).toBe(false); expect(pm.NSPrivacyCollectedDataTypes).toEqual([
  {
    "NSPrivacyCollectedDataType": "NSPrivacyCollectedDataTypeEmailAddress",
    "NSPrivacyCollectedDataTypeLinked": true,
    "NSPrivacyCollectedDataTypeTracking": false,
    "NSPrivacyCollectedDataTypePurposes": [
      "NSPrivacyCollectedDataTypePurposeDeveloperAdvertising"
    ]
  }
]);
    const types = pm.NSPrivacyAccessedAPITypes.map((x: any) => x.NSPrivacyAccessedAPIType);
    expect(types).toContain('NSPrivacyAccessedAPICategoryUserDefaults'); expect(types).toContain('NSPrivacyAccessedAPICategoryFileTimestamp');
    expect(app.ios.infoPlist.ITSAppUsesNonExemptEncryption).toBe(false);
  });
  it('UI offers Restore Purchases on the paywall and in settings, plus legal links', () => {
    const appSrc = readFileSync('App.tsx', 'utf8');
    expect(appSrc.split('Restore Purchases').length - 1).toBeGreaterThanOrEqual(2);
    expect(appSrc).toContain('Privacy Policy'); expect(appSrc).toContain('Terms of Use'); expect(appSrc).toContain('SUPPORT.email');
  });
  it('no placeholder text ships in the UI', () => {
    for (const f of ['App.tsx', 'src/ui/kit.tsx', 'src/papal/engine.ts', 'src/papal/content.ts']) expect(readFileSync(f, 'utf8')).not.toMatch(/lorem ipsum|TODO|FIXME|placeholder text|coming soon/i);
  });
});
