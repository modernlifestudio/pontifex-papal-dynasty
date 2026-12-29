import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { loadContent } from '../src/content/loader';
import * as G from '../src/engine';
import { autoCampaign } from '../src/engine/autoplay';
const db = loadContent();

describe('entitlements: free vs full game', () => {
  const free = G.FREE_ENTITLEMENTS; const full = G.grantFullUnlock('purchase', 't1', 1);
  it('product id follows the bundle id', () => { expect(G.FULL_UNLOCK_PRODUCT_ID).toBe('com.modernlife.pontifex.fullunlock'); const app = JSON.parse(readFileSync('app.json', 'utf8')); expect(G.FULL_UNLOCK_PRODUCT_ID.startsWith(app.expo.ios.bundleIdentifier + '.')).toBe(true); });
  it('free tier offers two starter scenarios on Easy and Normal', () => {
    expect(G.FREE_SCENARIOS.length).toBe(2); for (const sc of G.FREE_SCENARIOS) { expect(db.scenarios.some((x) => x.id === sc)).toBe(true); expect(G.canStartScenario(free, sc, 'normal').allowed).toBe(true); expect(G.canStartScenario(free, sc, 'easy').allowed).toBe(true); expect(G.canStartScenario(free, sc, 'hard').reason).toBe('difficulty'); }
    const locked = db.scenarios.filter((x) => !G.FREE_SCENARIOS.includes(x.id)); expect(locked.length).toBe(6); for (const sc of locked) expect(G.canStartScenario(free, sc.id, 'normal').reason).toBe('scenario');
  });
  it('full unlock opens every scenario and difficulty', () => { for (const sc of db.scenarios) for (const d of ['easy', 'normal', 'hard'] as const) expect(G.canStartScenario(full, sc.id, d).allowed).toBe(true); });
  it('free play stops at turn 30 or at the end of the first pontificate', () => {
    const s = G.startCampaign(db, 'apostolic', 'normal', 5); expect(G.canAdvanceTurn(free, s).allowed).toBe(true);
    s.turn = G.FREE_TURN_LIMIT; expect(G.canAdvanceTurn(free, s).reason).toBe('turns'); expect(G.canAdvanceTurn(full, s).allowed).toBe(true);
    const s2 = G.startCampaign(db, 'medieval', 'normal', 6); G.popeDies(db, s2); expect(G.canAdvanceTurn(free, s2).reason).toBe('dynasty'); expect(G.canAdvanceTurn(full, s2).allowed).toBe(true);
  });
  it('entitlements parse safely', () => {
    expect(G.parseEntitlements(null).fullUnlock).toBe(false); expect(G.parseEntitlements('not json').fullUnlock).toBe(false); expect(G.parseEntitlements('{"fullUnlock":"yes"}').fullUnlock).toBe(false);
    const round = G.parseEntitlements(JSON.stringify(G.grantFullUnlock('restore', 'abc', 9))); expect(round).toEqual({ packs: [], audienceArchive: false, fullUnlock: true, source: 'restore', updatedAt: 9, transactionId: 'abc' });
  });
});

describe('achievements', () => {
  it('there are 40+ achievements across all categories, in sync with content', () => {
    expect(G.ACHIEVEMENTS.length).toBeGreaterThanOrEqual(40); expect(db.achievements.length).toBe(G.ACHIEVEMENTS.length);
    expect(new Set(G.ACHIEVEMENTS.map((a) => a.id)).size).toBe(G.ACHIEVEMENTS.length);
    for (const c of ['Eras', 'Dynasty', 'Councils', 'Mission', 'Diplomacy', 'Conclaves', 'Crisis', 'Treasury', 'Reform & Tradition', 'Historic']) expect(G.ACHIEVEMENTS.some((a) => a.category === c)).toBe(true);
    for (const t of ['bronze', 'silver', 'gold', 'platinum'] as const) expect(G.ACHIEVEMENTS.some((a) => a.tier === t)).toBe(true);
    for (const a of db.achievements as any[]) { const spec = G.ACHIEVEMENTS.find((x) => x.id === a.id)!; expect(a.points).toBe(G.TIER_POINTS[spec.tier]); }
  });
  it('progress is bounded and unlocks fire once', () => {
    const s = G.startCampaign(db, 'apostolic', 'normal', 3); for (const a of G.ACHIEVEMENTS) { const p = G.achievementProgress(s, a); expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThanOrEqual(1); }
    s.turn = 1; expect(G.evaluateAchievements(s)).toContain('first-steps'); expect(G.evaluateAchievements(s)).not.toContain('first-steps');
    s.year = 2000; s.era = 'modern'; s.ind.catholicPopulation = 1200; const got = G.evaluateAchievements(s);
    for (const id of ['year-1000', 'year-2000', 'era-modern', 'hundred-million', 'billion']) expect(got).toContain(id);
    expect(G.totalPoints(['first-steps'])).toBe(10);
  });
  it('a long campaign unlocks several achievements and logs them', () => {
    const s = autoCampaign(db, 'medieval', 'normal', 'balanced', 150, 11); expect(s.achievements.length).toBeGreaterThanOrEqual(5); expect(s.chronicle.some((c) => c.text.startsWith('Achievement: '))).toBe(true);
  }, 60000);
});

describe('interactive map data', () => {
  const s = G.startCampaign(db, 'modern', 'normal', 4);
  it('covers all 48 regions in every mode with valid colours', () => {
    for (const m of ['faith', 'diocesan', 'alerts'] as const) { const md = G.mapData(db, s, m, (id) => G.regionAvailable(db, id, s.year), (id) => G.regionName(db, id, s.year)); expect(md.length).toBe(48);
      for (const r of md) { expect(r.colour).toMatch(/^#[0-9a-f]{6}$/i); expect(r.faith).toBeGreaterThanOrEqual(0); expect(r.faith).toBeLessThanOrEqual(100); expect(r.diocesanHealth).toBeLessThanOrEqual(100); expect(['none', 'watch', 'crisis']).toContain(r.alert); expect(r.name.length).toBeGreaterThan(0); } }
  });
  it('stronger faith maps to greener colour and crises raise alerts', () => {
    expect(G.scaleColour(0)).not.toBe(G.scaleColour(100)); const id = 'italia'; s.regions[id].religiousFreedom = 10; expect(G.regionAlert(s, id)).toBe('crisis');
  });
});

describe('zero machine-learning wording', () => {
  const WORD = new RegExp('\\b' + 'A' + 'I' + '\\b'); const PHRASE = new RegExp('artificial ' + 'intelligence', 'i'); const BAD = { test: (x: string) => WORD.test(x) || PHRASE.test(x) };
  const roots = ['src', 'scripts', 'tests', '.github', 'App.tsx', 'app.json', 'index.ts', 'README.md', 'ASO-METADATA.md', 'CONTENT-AUDIT.md', 'PLAYTEST-RESULTS.md', 'package.json', 'modules', 'APPLE-POLICY-AUDIT.md'];
  const files: string[] = []; const walk = (p: string) => { try { const st = statSync(p); if (st.isDirectory()) for (const f of readdirSync(p)) walk(join(p, f)); else if (/\.(ts|tsx|json|md|yml|yaml|js)$/.test(p)) files.push(p); } catch { /* missing */ } };
  roots.forEach(walk);
  it('no file in code, UI, content or metadata uses the term', () => { expect(files.length).toBeGreaterThan(20); const hits = files.filter((f) => BAD.test(readFileSync(f, 'utf8'))); expect(hits).toEqual([]); });
});
