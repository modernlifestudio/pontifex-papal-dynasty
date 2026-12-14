import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { AIM_SHORT, AIM_SECTIONS, AIM_PATHS } from '../src/papal/aim';
import * as P from '../src/papal/engine';

const app = readFileSync('App.tsx', 'utf8'); const aso = readFileSync('ASO-METADATA.md', 'utf8');
const all = [AIM_SHORT, ...AIM_SECTIONS.map((x) => x.head + ' ' + x.body)].join(' ');

describe('Build 11: the aim of the game is explained and always reachable', () => {
  it('the short aim is at most two sentences and names the win condition', () => {
    expect(AIM_SHORT.split(/(?<=[.!?])\s/).length).toBeLessThanOrEqual(2); expect(AIM_SHORT).toMatch(/triumph/); expect(AIM_SHORT).toContain(String(P.TRIUMPH_HOLD)); expect(AIM_SHORT).toMatch(/five paths/);
  });
  it('the full text covers the aim, how to lose, the free edition and all five paths, in British English with no banned words', () => {
    expect(AIM_SECTIONS.map((x) => x.head)).toEqual(expect.arrayContaining(['Your aim', 'What ends a reign early', 'Free and Full Game']));
    expect(all).toContain(String(P.FREE_MONTHS)); expect(all).toContain(String(P.PUSH_LEVEL)); expect(all).toContain(String(P.TRIUMPH_MIN_REIGN));
    expect(AIM_PATHS().length).toBe(5); expect(all).not.toMatch(/\bAI\b/); expect(all).not.toMatch(/\b(color|center|favorite|organize)\b/i);
  });
  it('is offered in the quick start, the header, the Desk, Settings and the title screen', () => {
    expect(app).toMatch(/\{ k: 'Your aim'/); expect(app).toMatch(/testID="aim-open"/); expect(app).toMatch(/testID="aim-card"/); expect(app).toMatch(/testID="aim-link"/); expect(app).toMatch(/id="settings-aim"/); expect(app).toMatch(/The aim: earn a historic triumph/); expect(app).toMatch(/testID="aim-sheet"/);
  });
});

describe('Build 11: layout safety nets', () => {
  it('Dynamic Type is capped for every text, and the quick start no longer hard-codes its length', () => {
    expect(readFileSync('index.ts', 'utf8')).toMatch(/maxFontSizeMultiplier: 1\.6/); expect(app).not.toMatch(/ of 3 · /); expect(app).toMatch(/QUICK\.length/);
  });
  it('the build number is 11', () => { expect(JSON.parse(readFileSync('app.json', 'utf8')).expo.ios.buildNumber).toBe('11'); });
  it('supports no Game Center entitlement or native module (signing profile stays unchanged)', () => {
    const j = JSON.parse(readFileSync('app.json', 'utf8')); expect(JSON.stringify(j)).not.toMatch(/game-center|gamecenter/i); expect(JSON.stringify(JSON.parse(readFileSync('package.json', 'utf8')).dependencies)).not.toMatch(/game-center|gamecenter/i);
  });
});

describe('Build 11: store metadata fits Apple limits', () => {
  const field = (n: string) => aso.split('\n').find((l) => l.startsWith('| ' + n))!.split('|')[2].trim();
  it('subtitle 30, keywords 100, promotional text 170, and no repeated words', () => {
    const sub = field('Subtitle'), kw = field('Keywords'), promo = field('Promotional Text'); expect(sub.length).toBeLessThanOrEqual(30); expect(kw.length).toBeLessThanOrEqual(100); expect(promo.length).toBeLessThanOrEqual(170);
    const used = new Set(('pontifex pope simulator ' + sub).toLowerCase().split(/\W+/)); expect(kw.split(',').filter((w) => used.has(w))).toEqual([]); expect(kw).not.toMatch(/\s/); expect(sub + kw + promo).not.toMatch(/\bAI\b/);
  });
});
