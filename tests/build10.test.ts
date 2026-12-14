import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import * as P from '../src/papal/engine';
import { DECREES_3, ACTIONS_3, WORLD_ACTIONS_3, EVENTS_3 } from '../src/papal/content-full';
import { dynastyRun, SECONDS } from '../src/papal/autoplay';

const sum = (fx: P.Fx) => [...Object.values(fx.k ?? {}), ...Object.values(fx.g ?? {}), ...Object.values(fx.region ?? {})] as number[];
const median = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };

describe('Build 10 full-game expansion', () => {
  it('adds 45 decrees, 24 actions, 12 missions and 72 matters', () => {
    expect(DECREES_3.length).toBe(45); expect(ACTIONS_3.length).toBe(24); expect(WORLD_ACTIONS_3.length).toBe(12); expect(EVENTS_3.length).toBe(72);
    for (const c of Object.keys(P.CATEGORY_INFO)) expect(P.DECREES.filter((d) => d.cat === c).length).toBeGreaterThanOrEqual(24);
  });
  it('every new choice carries a gain and a cost', () => {
    for (const d of DECREES_3) { const v = sum(d.fx); expect(v.some((x) => x > 0), d.id).toBe(true); expect(d.cost > 0 || v.some((x) => x < 0) || !!(d.ongoing && sum(d.ongoing.fx).some((x) => x < 0)), d.id).toBe(true); }
    for (const a of ACTIONS_3) { expect(sum(a.fx).some((x) => x > 0) || (a.fx.inf ?? 0) > 0, a.id).toBe(true); expect(a.inf > 0 || a.cost > 0 || sum(a.fx).some((x) => x < 0), a.id).toBe(true); }
    for (const w of WORLD_ACTIONS_3) { expect(sum(w.fx).some((x) => x > 0), w.id).toBe(true); expect(w.inf > 0 || w.cost > 0, w.id).toBe(true); }
    for (const e of EVENTS_3) for (const c of e.choices) expect(sum(c.fx).some((x) => x < 0) || (c.fx.inf ?? 0) < 0 || (c.fx.age ?? 0) !== 0, e.id + ': ' + c.label).toBe(true);
  });
  it('new chains point at real chapters', () => { for (const e of EVENTS_3) for (const c of e.choices) if (c.follow) expect(P.EVENTS.some((x) => x.id === c.follow!.id)).toBe(true); });
});

describe('Build 10 playtime: a first triumph takes about as long as Reigns', () => {
  it('a focused Standard player needs about 2.5 to 4.5 hours (estimated) to a first triumph, and nearly always gets there', () => {
    const o = Array.from({ length: 40 }, (_, i) => dynastyRun(i + 1, 'strategic', 'normal')); const w = o.filter((x) => x.won);
    expect(w.length / o.length).toBeGreaterThanOrEqual(0.8); const h = median(w.map((x) => x.seconds / 3600)); expect(h).toBeGreaterThanOrEqual(2.5); expect(h).toBeLessThanOrEqual(4.5);
  });
  it('the free 30 months are a 20 to 40 minute session with something to do every month', () => {
    const o = Array.from({ length: 20 }, (_, i) => dynastyRun(i + 1, 'thoughtful', 'normal', 30)); const m = median(o.map((x) => x.freeSeconds / 60));
    expect(m).toBeGreaterThanOrEqual(20); expect(m).toBeLessThanOrEqual(40); expect(o.reduce((a, x) => a + x.freeIdle, 0)).toBe(0); expect(o.every((x) => !x.won)).toBe(true);
  });
  it('documents its time assumptions', () => { expect(SECONDS.matter).toBeGreaterThan(SECONDS.action); expect(readFileSync('BUILD-10-FULL-GAME.md', 'utf8')).toMatch(/seconds/i); });
});

describe('Build 10 layout and counts', () => {
  it('segment menus wrap instead of scrolling sideways, and show counts', () => {
    const kit = readFileSync('src/ui/kit.tsx', 'utf8'); const app = readFileSync('App.tsx', 'utf8');
    expect(kit).toMatch(/flexWrap: 'wrap', marginBottom: 8/); expect(kit).not.toMatch(/ScrollView horizontal/);
    expect(app).toMatch(/'All ' \+ P\.DECREES\.length/); expect(app).toMatch(/l \+ ' ' \+ P\.ACTIONS\.filter/); expect(app).toMatch(/P\.WORLD_ACTIONS\.length \+ ' missions'/);
    expect(app).toMatch(/useWindowDimensions/); expect(app).not.toMatch(/const W = 358/);
  });
  it('the build number has moved past 10', () => { expect(Number(JSON.parse(readFileSync('app.json', 'utf8')).expo.ios.buildNumber)).toBeGreaterThanOrEqual(10); });
});
