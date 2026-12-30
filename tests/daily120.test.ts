import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { AUDIENCE_DILEMMAS } from '../src/papal/audienceDilemmas';
import * as A from '../src/papal/audience';
import * as CP from '../src/papal/conclaveParty';
import { parseEntitlements, grantAudienceArchive, grantFullUnlock, grantPacks, FREE_ENTITLEMENTS, AUDIENCE_ARCHIVE_PRODUCT_ID } from '../src/engine/entitlements';

describe('Daily Audience', () => {
  it('has at least 60 distinct, complete dilemmas', () => {
    expect(AUDIENCE_DILEMMAS.length).toBeGreaterThanOrEqual(60);
    expect(new Set(AUDIENCE_DILEMMAS.map((d) => d.id)).size).toBe(AUDIENCE_DILEMMAS.length);
    for (const d of AUDIENCE_DILEMMAS) {
      expect(d.title.length).toBeGreaterThan(3);
      expect(d.text.length).toBeGreaterThan(30);
      expect(d.choices).toHaveLength(3);
      const scores = d.choices.map((c) => c.score);
      expect(Math.max(...scores)).toBe(100);
      expect(new Set(scores).size).toBe(3);
      for (const c of d.choices) { expect(c.score).toBeGreaterThanOrEqual(0); expect(c.score).toBeLessThanOrEqual(100); expect(c.outcome.length).toBeGreaterThan(10); }
    }
  });

  it('gives everyone the same dilemma for a UTC day and changes at midnight UTC', () => {
    const a = A.dilemmaForDay('2027-03-04');
    const b = A.dilemmaForDay(A.utcDay(new Date('2027-03-04T23:59:59Z')));
    expect(a.id).toBe(b.id);
    expect(A.utcDay(new Date('2027-03-05T00:00:00Z'))).toBe('2027-03-05');
    const ids = new Set<string>();
    for (let i = 0; i < AUDIENCE_DILEMMAS.length; i++) ids.add(A.dilemmaForDay(A.addDays(A.AUDIENCE_EPOCH, i)).id);
    expect(ids.size).toBe(AUDIENCE_DILEMMAS.length);
  });

  it('scores the chosen answer and records it once', () => {
    const day = '2027-03-04';
    const d = A.dilemmaForDay(day);
    const best = d.choices.findIndex((c) => c.score === 100);
    const r = A.answerAudience(A.emptyAudience(), day, best, day, false);
    expect(r.recorded).toBe(true);
    expect(r.state.answers[day].score).toBe(100);
    expect(A.answerAudience(r.state, day, 0, day, false).recorded).toBe(false);
  });

  it('builds a streak on consecutive UTC days and resets after a missed day', () => {
    let st = A.emptyAudience();
    st = A.answerAudience(st, '2027-03-04', 0, '2027-03-04', false).state;
    st = A.answerAudience(st, '2027-03-05', 0, '2027-03-05', false).state;
    expect(st.streak).toBe(2);
    expect(A.currentStreak(st, '2027-03-06')).toBe(2);
    expect(A.currentStreak(st, '2027-03-07')).toBe(0);
    st = A.answerAudience(st, '2027-03-07', 0, '2027-03-07', false).state;
    expect(st.streak).toBe(1);
    expect(st.bestStreak).toBe(2);
  });

  it('locks past days until the Audience Archive is owned, and archive play does not change the streak', () => {
    const today = '2027-03-10';
    const past = '2027-03-08';
    expect(A.canPlayDay(past, today, false)).toBe(false);
    expect(A.canPlayDay(past, today, true)).toBe(true);
    expect(A.canPlayDay('2027-03-11', today, true)).toBe(false);
    expect(A.answerAudience(A.emptyAudience(), past, 0, today, false).recorded).toBe(false);
    const r = A.answerAudience(A.emptyAudience(), past, 0, today, true);
    expect(r.recorded).toBe(true);
    expect(r.state.streak).toBe(0);
    expect(A.archiveDays(today)[0]).toBe('2027-03-09');
    expect(A.archiveDays(today).every((d) => d < today && d >= A.AUDIENCE_EPOCH)).toBe(true);
  });

  it('shares a result with the App Store link', () => {
    const text = A.audienceShareText('2027-03-04', 100, 3);
    expect(text).toContain('https://apps.apple.com/app/id6846537971');
    expect(text).toContain('100/100');
    expect(text).toContain('Streak 3');
  });

  it('uses the existing en-GB and en-US locales', () => {
    expect(A.audienceLocale('en-US')).toBe('en-US');
    expect(A.audienceLocale('en-GB')).toBe('en-GB');
    expect(A.audienceLocale('fr-FR')).toBe('en-GB');
    expect(A.localiseText('honour the saints', 'en-US')).toBe('honor the saints');
    expect(A.localiseText('honour the saints', 'en-GB')).toBe('honour the saints');
  });

  it('keeps the archive purchase and leaderboard ids stable', () => {
    expect(AUDIENCE_ARCHIVE_PRODUCT_ID).toBe('com.modernlife.pontifex.audience.archive');
    expect(readFileSync('src/ui/gameCenter.ts','utf8')).toContain("GAME_CENTER_DAILY_AUDIENCE_ID = 'pontifex_daily_audience'");
    const bought = grantAudienceArchive(FREE_ENTITLEMENTS);
    expect(bought.audienceArchive).toBe(true);
    expect(grantFullUnlock('purchase', 't', 1, bought).audienceArchive).toBe(true);
    expect(grantPacks(bought, ['saints']).audienceArchive).toBe(true);
    expect(parseEntitlements(JSON.stringify({ fullUnlock: true })).audienceArchive).toBe(false);
    expect(parseEntitlements(JSON.stringify(bought)).audienceArchive).toBe(true);
  });
});

describe('Conclave party', () => {
  it('allows 3 to 8 players', () => {
    expect(CP.clampPlayers(1)).toBe(3);
    expect(CP.clampPlayers(9)).toBe(8);
    expect(CP.clampPlayers(5)).toBe(5);
  });

  it('requires a two-thirds majority and shows white or black smoke', () => {
    expect([3, 4, 5, 6, 7, 8].map(CP.votesNeeded)).toEqual([2, 3, 4, 4, 5, 6]);
    const black = CP.tallyVotes(['bellini', 'duarte', 'okonkwo', 'moreau'], 4);
    expect(black.smoke).toBe('black');
    expect(black.winner).toBeNull();
    const white = CP.tallyVotes(['bellini', 'bellini', 'bellini', 'duarte'], 4);
    expect(white.smoke).toBe('white');
    expect(white.winner).toBe('bellini');
    const three = CP.tallyVotes(['duarte', 'duarte', 'bellini'], 3);
    expect(three.winner).toBe('duarte');
  });
});

describe('Pontifex 1.2.0', () => {
  it('is version 1.2.0 build 16 and links the new modes from the title screen', () => {
    const app = JSON.parse(readFileSync('app.json', 'utf8'));
    expect(app.expo.version).toBe('1.5.1');
    expect(app.expo.ios.buildNumber).toBe('20');
    const src = readFileSync('App.tsx', 'utf8');
    expect(src).toContain('testID="daily-audience"');
    expect(src).toContain('testID="conclave-party"');
  });
});
