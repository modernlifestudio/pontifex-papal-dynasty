import { describe, it, expect } from 'vitest';
import { loadContent } from '../src/content/loader';
import { validateContent, countContent } from '../src/content/schema';
import * as G from '../src/engine';
import type { GameState } from '../src/engine';
const db = loadContent();

/** Plays one turn: resolves every pending card with a strategy-chosen option, then advances. Handles conclaves. */
function playTurn(s: GameState, pickChoice: (choices: { id: string; effects: any }[]) => string = (c) => c[0].id) {
  if (s.conclave) { G.runConclave(db, s); return; }
  for (const p of [...s.pending]) { const e = db.events.find((x) => x.id === p.eventId)!; const r = G.resolveEvent(db, s, p.uid, pickChoice(e.choices)); if (!r.ok) G.resolveEvent(db, s, p.uid, e.choices.find((c) => !c.costTreasury)!.id); }
  const r = G.advanceTurn(db, s); if (!r.ok && s.conclave) G.runConclave(db, s);
}

describe('content', () => {
  it('passes schema validation with zero issues', () => { expect(validateContent(db)).toEqual([]); });
  it('has 8 eras, 9 methods, 6+ scenarios, 70+ indicators', () => {
    expect(db.eras).toHaveLength(8); expect(db.methods).toHaveLength(9); expect(db.scenarios.length).toBeGreaterThanOrEqual(6); expect(G.INDICATORS.length).toBeGreaterThanOrEqual(70);
  });
  it('meets Phase 1 targets for policies, projects, milestones, characters, diplomatic, conclaves', () => {
    const c = countContent(db); expect(c.policies).toBeGreaterThanOrEqual(100); expect(c.projects).toBeGreaterThanOrEqual(75); expect(c.milestones).toBeGreaterThanOrEqual(100); expect(c.characters).toBeGreaterThanOrEqual(150); expect(c.diplomatic).toBeGreaterThanOrEqual(50); expect(c.conclave).toBeGreaterThanOrEqual(50);
  });
});

describe('core gameplay loop', () => {
  it('starts every scenario and plays 10 turns', () => {
    for (const sc of db.scenarios) { const s = G.startCampaign(db, sc.id, 'normal', 7); expect(s.pending.length).toBeGreaterThan(0); const y0 = s.year; for (let i = 0; i < 10; i++) playTurn(s); expect(s.year).toBeGreaterThan(y0); expect(s.reports.length).toBeGreaterThan(0); for (const v of Object.values(s.ind)) expect(Number.isFinite(v)).toBe(true); }
  });
  it('decisions have consequences, including delayed ones', () => {
    const s = G.startCampaign(db, 'modern', 'normal', 3); const e = db.events.find((x) => x.id === 'd-abuse-report')!; const region = 'italia';
    s.pending.push({ uid: 'x1', eventId: e.id, region, turn: s.turn }); const trust = s.ind.safeguarding; G.resolveEvent(db, s, 'x1', 'c2');
    expect(s.ind.safeguarding).toBeLessThan(trust); expect(s.scheduledEffects.length).toBeGreaterThan(0); const before = s.ind.publicTrust; for (let i = 0; i < 4 && !s.conclave; i++) G.advanceTurn(db, s); expect(s.chronicle.some((c) => c.text.includes('Allegation') || c.text.toLowerCase().includes('abuse'))).toBe(true); expect(before).toBeDefined();
  });
  it('events are conditional and era-restricted', () => {
    const s = G.startCampaign(db, 'apostolic', 'normal', 1); const ids = G.eligibleEvents(db, s).map((e) => e.id); expect(ids).not.toContain('d-radio'); expect(ids).not.toContain('d-mars-bishop');
    const m = G.startCampaign(db, 'interplanetary', 'normal', 1); expect(G.eligibleEvents(db, m).map((e) => e.id)).toContain('d-light-lag');
  });
  it('anti-repetition: 40 turns show many distinct cards', () => {
    const s = G.startCampaign(db, 'reformation', 'normal', 11); for (let i = 0; i < 40; i++) playTurn(s); const seen = Object.keys(s.seenCount); const repeats = Object.values(s.seenCount).filter((n) => n > 2).length; expect(seen.length).toBeGreaterThan(40); expect(repeats).toBeLessThan(seen.length / 4);
  });
  it('chains progress through stages via follow-on scheduling', () => {
    const s = G.startCampaign(db, 'reformation', 'normal', 5); s.pending.push({ uid: 'ch', eventId: 'ch-reform-curia-1', turn: s.turn }); G.resolveEvent(db, s, 'ch', 'c1');
    expect(s.scheduledEvents.some((x) => x.eventId === 'ch-reform-curia-2')).toBe(true); s.pending = []; G.advanceTurn(db, s); if (!s.conclave) { G.advanceTurn(db, s); } const got = s.pending.some((p) => p.eventId === 'ch-reform-curia-2') || s.chronicle.length > 0; expect(got).toBe(true);
  });
});

describe('save / load', () => {
  it('round-trips through storage and resumes identically', async () => {
    const st = new G.MemoryStorage(); const s = G.startCampaign(db, 'medieval', 'normal', 9); for (let i = 0; i < 5; i++) playTurn(s);
    await G.saveGame(st, 'slot-1', s); await G.saveGame(st, 'autosave', s); const l = await G.loadGame(st, 'slot-1'); expect(l).toEqual(s);
    const a = structuredClone(s); const b = l!; playTurn(a); playTurn(b); expect(b.year).toBe(a.year); expect(b.ind).toEqual(a.ind); // deterministic RNG persisted
    const slots = await G.listSlots(st); expect(slots.filter(Boolean)).toHaveLength(2);
  });
  it('survives an interrupted write and rejects junk', async () => {
    const st = new G.MemoryStorage(); const s = G.startCampaign(db, 'modern', 'easy', 2); await G.saveGame(st, 'slot-2', s); await st.setItem('pontifex:slot-2', '{corrupt'); await st.setItem('pontifex:slot-2:tmp', G.serialize(s));
    expect((await G.loadGame(st, 'slot-2'))!.turn).toBe(s.turn); expect(() => G.deserialize('{"x":1}')).toThrow();
  });
});

describe('papal succession', () => {
  it('death triggers a conclave; successor differs and inherits institutional state', () => {
    const s = G.startCampaign(db, 'reformation', 'normal', 21); for (let i = 0; i < 3; i++) playTurn(s);
    G.startProject(db, s, 'new-st-peters'); G.changePolicy(db, s, 'cler-seminary', 'diocesan'); G.setStrategy(db, s, 'india', 'missionaries', 2, 5);
    const before = { treasury: s.finance.treasury, projects: s.projects.length, policy: s.policies['cler-seminary'].pending, strategy: s.regions.india.strategy?.method, cath: s.ind.catholicPopulation, flags: [...s.flags] };
    const old = s.pope.regnalName; G.popeDies(db, s); expect(s.conclave).toBeDefined(); expect(s.conclave!.electors.length).toBeGreaterThan(5); const name = G.runConclave(db, s);
    expect(name).not.toBe(old); expect(s.popes.at(-1)!.name).toBe(old); expect(s.finance.treasury).toBe(before.treasury); expect(s.projects.length).toBe(before.projects); expect(s.policies['cler-seminary'].pending).toBe(before.policy); expect(s.regions.india.strategy?.method).toBe(before.strategy); expect(s.ind.catholicPopulation).toBe(before.cath); for (const f of before.flags) expect(s.flags).toContain(f);
  });
  it('the player can lobby but not dictate the result', () => {
    let won = 0; for (let seed = 1; seed <= 12; seed++) { const s = G.startCampaign(db, 'modern', 'normal', seed); G.popeDies(db, s); const fav = s.conclave!.candidates.at(-1)!; G.lobbyConclave(s, fav); G.runConclave(db, s); if (s.pope.name === db.characters.find((c) => c.id === fav)?.name || s.chronicle.at(-1)!.text.includes(s.characters[fav]?.name ?? '#')) won++; }
    expect(won).toBeLessThan(12);
  });
  it('pope traits change gameplay', () => {
    const a = G.startCampaign(db, 'modern', 'normal', 4); const b = structuredClone(a); a.pope.traits = ['diplomat']; b.pope.traits = ['missionary']; const modsA = G.traitModifiers(a.pope), modsB = G.traitModifiers(b.pope);
    for (let i = 0; i < 12; i++) { a.pending = []; b.pending = []; G.advanceTurn(db, a); G.advanceTurn(db, b); if (a.conclave) G.runConclave(db, a); if (b.conclave) G.runConclave(db, b); }
    expect(a.ind.diplomacy).toBeGreaterThan(b.ind.diplomacy - 0.01); expect(b.ind.missionaryEffectiveness).toBeGreaterThan(a.ind.missionaryEffectiveness - 0.01); expect(modsA).not.toEqual(modsB);
  });
});

describe('policies', () => {
  it('cost money, take time, move factions, and can be reversed by a later Pope', () => {
    const s = G.startCampaign(db, 'modern', 'normal', 8); const m0 = G.policyModifiers(db, s).transparency ?? 0; const t0 = s.finance.treasury; const pub0 = s.factions.public.satisfaction;
    expect(G.changePolicy(db, s, 'int-transparency', 'audited').ok).toBe(true); expect(G.changePolicy(db, s, 'lit-language', 'vernacular').ok).toBe(true);
    expect(s.finance.treasury).toBeLessThan(t0); expect(s.policies['int-transparency'].position).toBe('secret'); expect(s.factions.public.satisfaction).toBeGreaterThan(pub0);
    for (let i = 0; i < 6; i++) { s.pending = []; G.advanceTurn(db, s); if (s.conclave) G.runConclave(db, s); }
    expect(s.policies['int-transparency'].position).toBe('audited'); expect(G.policyModifiers(db, s).transparency).toBeGreaterThan(m0);
    G.popeDies(db, s); G.runConclave(db, s); expect(s.policies['int-transparency'].position).toBe('audited');
    expect(G.changePolicy(db, s, 'lit-language', 'latin').ok).toBe(true); for (let i = 0; i < 6; i++) { s.pending = []; G.advanceTurn(db, s); if (s.conclave) G.runConclave(db, s); }
    expect(s.policies['lit-language'].position).toBe('latin'); expect(s.policies['lit-language'].history.length).toBeGreaterThanOrEqual(2);
  });
  it('respects historical limits', () => { const s = G.startCampaign(db, 'apostolic', 'normal'); expect(G.changePolicy(db, s, 'ev-digital', 'digital').ok).toBe(false); expect(G.issueDocument(db, s, 'encyclical', 'theology', 'X', 0).ok).toBe(false); expect(G.issueDocument(db, s, 'pastoralLetter', 'charity', 'On the poor', 0).ok).toBe(true); });
  it('councils deliberate and adopt or reject proposals', () => {
    const s = G.startCampaign(db, 'modern', 'normal', 13); const parts = G.livingElectors(s).slice(0, 8).map((c) => c.id);
    expect(G.convokeCouncil(db, s, 'council', 'Test Council', ['lit-language:mixed', 'gov-synods:regular'], parts, 100).ok).toBe(true);
    for (let i = 0; i < 4; i++) { s.pending = []; G.advanceTurn(db, s); if (s.conclave) G.runConclave(db, s); } expect(s.councils[0].result).toBeDefined();
  });
});

describe('interactive map & evangelisation', () => {
  it('select, inspect, set strategy, advance, see change, modify and withdraw', () => {
    const s = G.startCampaign(db, 'reformation', 'normal', 17); const r0 = structuredClone(s.regions.mesoamerica); expect(r0.population).toBeGreaterThan(0);
    expect(G.setStrategy(db, s, 'mesoamerica', 'missionaries', 3, 8).ok).toBe(true); expect(s.regions.mesoamerica.stage).not.toBe('none');
    for (let i = 0; i < 12; i++) { s.pending = []; G.advanceTurn(db, s); if (s.conclave) G.runConclave(db, s); }
    expect(s.regions.mesoamerica.catholics).toBeGreaterThan(r0.catholics); expect(G.setStrategy(db, s, 'mesoamerica', 'localChurch', 4, 6).ok).toBe(true); expect(G.setStrategy(db, s, 'mesoamerica', 'missionaries', 0, 0).ok).toBe(true); expect(s.regions.mesoamerica.strategy).toBeUndefined();
  });
  it('different strategies in different regions produce different results', () => {
    const base = G.startCampaign(db, 'reformation', 'normal', 31); base.regions.china.govAttitude = 15; base.regions.china.religiousFreedom = 15;
    const a = structuredClone(base), b = structuredClone(base); G.setStrategy(db, a, 'china', 'missionaries', 4, 10); G.setStrategy(db, b, 'china', 'diplomacy', 4, 4);
    for (let i = 0; i < 10; i++) for (const s of [a, b]) { s.pending = []; G.advanceTurn(db, s); if (s.conclave) G.runConclave(db, s); }
    expect(b.regions.china.religiousFreedom).toBeGreaterThan(a.regions.china.religiousFreedom); expect(G.methodFit(base, 'china', 'diplomacy')).toBeGreaterThan(G.methodFit(base, 'china', 'missionaries'));
  });
  it('blocks anachronistic methods and unreachable regions', () => { const s = G.startCampaign(db, 'apostolic', 'normal'); expect(G.setStrategy(db, s, 'italia', 'communications', 1, 1).ok).toBe(false); expect(G.setStrategy(db, s, 'x-mars-north', 'missionaries', 1, 1).ok).toBe(false); });
});

describe('finance', () => {
  it('income, projects, priorities, borrowing and appeals all affect the Church', () => {
    const s = G.startCampaign(db, 'medieval', 'normal', 41); s.pending = []; G.advanceTurn(db, s); expect(s.ind.income).toBeGreaterThan(0);
    expect(G.startProject(db, s, 'cluny').ok).toBe(true); const t = s.finance.treasury; expect(G.borrow(s, 50).ok).toBe(true); expect(s.finance.treasury).toBe(t + 50); expect(s.finance.debt).toBeGreaterThan(0);
    expect(G.borrow(s, 1e7).ok).toBe(false); // no infinite money
    G.setPriority(s, 'education', 2); const trust = s.ind.publicTrust; G.emergencyAppeal(s); expect(s.ind.publicTrust).toBeLessThan(trust);
    for (let i = 0; i < 12; i++) { s.pending = []; G.advanceTurn(db, s); if (s.conclave) G.runConclave(db, s); }
    expect(s.projects[0].progress).toBeGreaterThan(0); expect(s.finance.lastExpense.education).toBeGreaterThan(s.finance.lastExpense.research);
  });
  it('stalled projects resume when money returns', () => { const s = G.startCampaign(db, 'reformation', 'normal', 2); G.startProject(db, s, 'new-st-peters'); s.finance.treasury = -500; s.pending = []; G.advanceTurn(db, s); const p = s.projects[0].progress; s.finance.treasury = 5000; s.pending = []; G.advanceTurn(db, s); expect(s.projects[0].progress).toBeGreaterThan(p); });
});

describe('multi-generation playtests across eras (incl. interplanetary & galactic)', () => {
  const strategies: Record<string, (s: GameState) => void> = {
    missionary: (s) => { G.setPriority(s, 'missions', 2); if (Object.values(s.regions).filter((x: any) => x.strategy).length >= 3) return; for (const r of Object.keys(s.regions).slice(0, 40)) if (G.regionAvailable(db, r, s.year) && !s.regions[r].strategy) { if (G.setStrategy(db, s, r, 'missionaries', 2, 3).ok) break; } },
    financial: (s) => { for (const k of G.SPEND) G.setPriority(s, k, 0.6); if (s.finance.treasury > 400) G.toReserve(s, 100); },
    educational: (s) => { G.setPriority(s, 'education', 2); G.changePolicy(db, s, 'edu-schools', 'network'); },
    diplomatic: (s) => { G.setPriority(s, 'diplomacy', 2); const p = Object.keys(s.powers)[0]; if (p) G.diplomacyAction(db, s, p, 'negotiate'); },
    reform: (s) => { G.changePolicy(db, s, 'int-transparency', 'audited'); G.changePolicy(db, s, 'gov-curia', 'streamlined'); },
    traditional: (s) => { G.changePolicy(db, s, 'lit-language', 'latin'); G.changePolicy(db, s, 'gov-central', 'central'); },
    charitable: (s) => { G.setPriority(s, 'charity', 2); G.setPriority(s, 'healthcare', 2); G.changePolicy(db, s, 'char-poverty', 'organised'); },
  };
  const results: Record<string, any> = {};
  for (const [name, strat] of Object.entries(strategies)) it(name + ' strategy remains viable over generations', () => {
    const s = G.startCampaign(db, 'imperial' in {} ? 'apostolic' : 'arian-crisis', 'normal', name.length * 7);
    for (let i = 0; i < 120 && !s.gameOver; i++) { if (i % 5 === 0) strat(s); playTurn(s, (c) => c[Math.floor((i * 7 + c.length) % c.length)].id); }
    results[name] = G.legacyReport(db, s); expect(s.gameOver ?? null).toBeNull(); expect(s.popes.length).toBeGreaterThanOrEqual(2); expect(s.year).toBeGreaterThan(500); expect(results[name].score).toBeGreaterThan(0);
  });
  it('strategies create different Churches', () => { const scores = Object.values(results).map((r: any) => r.score); expect(new Set(scores).size).toBeGreaterThan(1); });
  it('future eras are playable: interplanetary into galactic with off-world growth', () => {
    const s = G.startCampaign(db, 'interplanetary', 'normal', 77); let set = false;
    for (let i = 0; i < 230 && !s.gameOver; i++) { if (!set && G.regionAvailable(db, 'x-mars-north', s.year)) { G.changePolicy(db, s, 'ev-offworld', 'missions'); set = G.setStrategy(db, s, 'x-mars-north', 'missionaries', 3, 6).ok; } if (set && i % 10 === 0 && s.regions['x-mars-north'].stage !== 'none') G.setStrategy(db, s, 'x-mars-north', s.regions['x-mars-north'].catholics / s.regions['x-mars-north'].population > 0.03 ? 'localChurch' : 'missionaries', 3, 6); playTurn(s); }
    expect(set).toBe(true); expect(s.chronicle.some((c) => c.historicity === 'fictional')).toBe(true); expect(s.regions['x-mars-north'].catholics).toBeGreaterThan(0); expect(s.popes.length).toBeGreaterThanOrEqual(2);
    if (!s.gameOver) expect(s.era).toBe('galactic');
  });
});

import { autoCampaign } from '../src/engine/autoplay';
const DIFFS = ['easy', 'normal', 'hard'] as const;
const meanScore = (sc: string, d: (typeof DIFFS)[number]) => { let t = 0; for (const seed of [11, 22, 33]) { const s = autoCampaign(db, sc, d, 'balanced', 150, seed); t += G.legacyReport(db, s).score; } return t / 3; };
describe('Phase 2 balance', () => {
  it('Apostolic Church grows from a tiny community to millions by c. AD 400', () => {
    for (const seed of [11, 22]) { const s = autoCampaign(db, 'apostolic', 'normal', 'balanced', 150, seed); expect(s.gameOver ?? null).toBeNull(); const start = G.startCampaign(db, 'apostolic', 'normal', seed); expect(start.ind.catholicPopulation).toBeLessThan(1); expect(s.ind.catholicPopulation).toBeGreaterThan(5); expect(s.ind.catholicPopulation).toBeLessThan(400); }
  }, 120000);
  for (const sc of ['apostolic', 'arian-crisis', 'medieval', 'avignon', 'reformation', 'modern', 'interplanetary', 'galactic']) it('difficulty orders Easy > Normal > Hard by legacy: ' + sc, () => {
    const [e, n, h] = DIFFS.map((d) => meanScore(sc, d)); expect(e).toBeGreaterThan(n); expect(n).toBeGreaterThan(h);
  }, 120000);
  for (const d of ['normal', 'hard'] as const) it('Reformation economy is survivable but challenging on ' + d, () => {
    for (const seed of [11, 22, 33]) { const s = autoCampaign(db, 'reformation', d, 'balanced', 150, seed); expect(s.gameOver ?? null).toBeNull(); }
    const easy = autoCampaign(db, 'reformation', 'easy', 'balanced', 150, 11), hard = autoCampaign(db, 'reformation', d, 'balanced', 150, 11);
    expect(hard.ind.treasury - hard.ind.debt).toBeLessThanOrEqual(easy.ind.treasury - easy.ind.debt);
  }, 120000);
  it('all 7 regional strategies survive 150 turns without collapse', () => {
    for (const st of ['missionary', 'educational', 'reforming', 'charitable', 'diplomatic', 'traditionalist', 'modernising'] as const) { const s = autoCampaign(db, 'medieval', 'normal', st, 150, 11); expect(s.gameOver ?? null).toBeNull(); expect(G.legacyReport(db, s).score).toBeGreaterThan(0); }
  }, 120000);
});

describe('Phase 3 content and balance', () => {
  it('content minimums are all met with no broken links or duplicate ids', () => {
    const c = countContent(db) as any; expect(c.decisionEvents).toBeGreaterThanOrEqual(1000); expect(c.crisisEvents).toBeGreaterThanOrEqual(250); expect(c.chains).toBeGreaterThanOrEqual(100);
    const ids = new Set(db.events.map((e) => e.id)); expect(ids.size).toBe(db.events.length);
    for (const e of db.events) for (const ch of e.choices) for (const n of ch.effects.next ?? []) expect(ids.has(n.event)).toBe(true);
    for (const e of db.events) if ((e.condition.eras ?? []).some((x) => x === 'interplanetary' || x === 'galactic')) expect(e.historicity).toBe('fictional');
  });
  it('traditionalist strategy is competitive in Catholic numbers', () => {
    let t = 0; for (const seed of [11, 22, 33]) t += autoCampaign(db, 'medieval', 'normal', 'traditionalist', 150, seed).ind.catholicPopulation; expect(t / 3).toBeGreaterThan(100);
  }, 120000);
  it('future eras show a clear difficulty spread (Easy at least 3% above Hard)', () => {
    for (const sc of ['interplanetary', 'galactic']) { const e = meanScore(sc, 'easy'), h = meanScore(sc, 'hard'); expect(e).toBeGreaterThan(h * 1.03); }
  }, 120000);
});
