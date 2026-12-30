import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import * as CL from '../src/papal/classroom';

const app = readFileSync('App.tsx', 'utf8');
const ui = readFileSync('src/ui/Classroom.tsx', 'utf8');

const playAll = (pick: (d: CL.ClassroomDecision) => string) => {
  let st = CL.emptyClassroom();
  for (const s of CL.SCENARIOS) for (const d of s.decisions) st = CL.choose(st, d.id, pick(d));
  return st;
};

describe('Pontifex 1.5.1 Classroom mode', () => {
  it('keeps version 1.5.1', () => {
    expect(JSON.parse(readFileSync('app.json', 'utf8')).expo.version).toBe('1.5.1');
    expect(JSON.parse(readFileSync('package.json', 'utf8')).version).toBe('1.5.1');
  });

  it('offers short, structured scenarios on Church history and governance', () => {
    expect(CL.SCENARIOS.length).toBeGreaterThanOrEqual(4);
    expect(new Set(CL.SCENARIOS.map((s) => s.topic))).toEqual(new Set(['Church history', 'Church governance']));
    const ids = new Set<string>();
    for (const s of CL.SCENARIOS) {
      expect(s.decisions.length).toBeGreaterThanOrEqual(3);
      expect(s.decisions.length).toBeLessThanOrEqual(4);
      expect(ids.has(s.id)).toBe(false); ids.add(s.id);
      for (const d of s.decisions) {
        expect(ids.has(d.id)).toBe(false); ids.add(d.id);
        expect(d.choices.length).toBe(3);
        expect(d.choices.filter((c) => c.sound).length).toBe(1);
        expect(new Set(d.choices.map((c) => c.id)).size).toBe(3);
        for (const c of d.choices) { expect(c.label.length).toBeGreaterThan(3); expect(c.outcome.length).toBeGreaterThan(10); }
      }
    }
    expect(CL.totalDecisions()).toBe(15);
  });

  it('gives discussion prompts and teaching grounded in the Catechism, Vatican documents and a bishops\' conference, with short quotes and source links', () => {
    const labels: string[] = [];
    for (const s of CL.SCENARIOS) for (const d of s.decisions) {
      expect(d.prompts.length).toBeGreaterThanOrEqual(2);
      expect(d.teaching.length).toBeGreaterThan(40);
      expect(d.quote.split(/\s+/).length).toBeLessThanOrEqual(32);
      for (const id of [d.source, ...(d.alsoSources ?? [])]) {
        const src = CL.SOURCES[id];
        expect(src.url).toMatch(/^https:\/\/(www\.vatican\.va|www\.cbcew\.org\.uk)\//);
        labels.push(src.label);
      }
    }
    expect(labels.some((l) => l.startsWith('Catechism of the Catholic Church'))).toBe(true);
    expect(labels.some((l) => /Lumen Gentium|Universi Dominici Gregis|Canon Law|Nostra Aetate/.test(l))).toBe(true);
    expect(labels.some((l) => l.includes('Bishops\' Conference'))).toBe(true);
  });

  it('records, changes and clears the class\'s choices', () => {
    let st = CL.emptyClassroom();
    const sc = CL.SCENARIOS[0];
    expect(CL.resumeIndex(st, sc)).toBe(0);
    st = CL.choose(st, sc.decisions[0].id, 'b');
    expect(CL.chosenChoice(st, sc.decisions[0])?.id).toBe('b');
    expect(CL.resumeIndex(st, sc)).toBe(1);
    st = CL.choose(st, sc.decisions[0].id, 'a');
    expect(CL.chosenChoice(st, sc.decisions[0])?.id).toBe('a');
    expect(CL.choose(st, sc.decisions[0].id, 'zz')).toBe(st);
    expect(CL.choose(st, 'no-such-decision', 'a')).toBe(st);
    st = CL.choose(st, sc.decisions[1].id, 'a'); st = CL.choose(st, sc.decisions[2].id, 'a');
    expect(CL.scenarioProgress(st, sc)).toEqual({ answered: 3, total: 3, complete: true });
    st = CL.resetScenario(st, sc.id);
    expect(CL.scenarioProgress(st, sc).answered).toBe(0);
  });

  it('saves and restores progress, ignoring damaged or unknown data', () => {
    let st = playAll((d) => d.choices[0].id);
    st = CL.setClassName(st, '  Year   8   St Mary\'s  ');
    expect(st.className).toBe("Year 8 St Mary's "); // a trailing space stays while the teacher is still typing
    const back = CL.deserialiseClassroom(JSON.stringify(st));
    expect(back).toEqual(st);
    expect(CL.deserialiseClassroom(null)).toEqual(CL.emptyClassroom());
    expect(CL.deserialiseClassroom('{bad json')).toEqual(CL.emptyClassroom());
    const odd = CL.deserialiseClassroom(JSON.stringify({ choices: { 'peter-1': 'a', 'peter-2': 'nope', ghost: 'a', 'conclave-1': 4 }, className: 7 }));
    expect(odd.choices).toEqual({ 'peter-1': 'a' });
    expect(odd.className).toBe('');
    expect(CL.setClassName(st, 'x'.repeat(80)).className.length).toBe(40);
  });

  it('builds a summary of the class\'s choices, with source links only in the teacher\'s shared copy', () => {
    const st = CL.setClassName(playAll((d) => d.choices.find((c) => c.sound)!.id), 'Year 9');
    const screen = CL.summaryText(st, { links: false });
    const shared = CL.summaryText(st, { links: true });
    expect(screen).toContain('Class: Year 9');
    expect(screen).toContain('Decisions made: 15 of 15');
    for (const s of CL.SCENARIOS) { expect(screen).toContain(s.title); for (const d of s.decisions) expect(screen).toContain(d.title + ': A. ' + d.choices.find((c) => c.sound)!.label); }
    expect(screen).toContain('Sources');
    expect(screen).not.toMatch(/https?:\/\//);
    expect(shared).toContain('https://www.vatican.va/');
    expect(shared).toContain('https://www.cbcew.org.uk/');
    expect(shared).not.toContain('apps.apple.com');
    const partial = CL.choose(CL.emptyClassroom(), 'conclave-2', 'b');
    const p = CL.summaryText(partial, { links: false });
    expect(p).toContain('Not yet decided');
    expect(p).not.toContain(CL.SCENARIOS[0].title);
    expect(CL.summaryText(CL.emptyClassroom(), { links: true })).toContain('Decisions made: 0 of 15');
    const html = CL.summaryHtml(st);
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('Class: Year 9');
  });

  it('is reachable from the title screen and keeps purchases, store sheets and links out of Classroom mode', () => {
    expect(app).toContain('testID="classroom-mode"');
    expect(app).toContain("<ClassroomScreen onClose={() => setScreen('title')} />");
    expect(app).toContain("pendingLink.current === null || screen === 'classroom') return;");
    expect(app).toContain("visible={pay !== null && screen !== 'classroom'}");
    expect(app).toContain("!ent.fullUnlock && screen !== 'classroom'}");
    expect(app).toContain("visible={packsOpen && screen !== 'classroom'}");
    expect(app).toContain("visible={moreApps && screen !== 'classroom'}");
    expect(app).toContain("const busyNow = screen === 'classroom' || packsOpen");
    expect(ui).not.toMatch(/Linking|openURL|purchaseFullUnlock|purchasePack|Restore Purchases|Unlock Full Game|apps\.apple\.com/i);
    expect(ui).not.toMatch(/https?:\/\//);
    expect(ui).toContain('Share.share');
  });

});
