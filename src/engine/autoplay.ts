/** Automated player used by the playtest script and tests. It plays like a human with a declared long-term strategy:
 * it sets regional evangelisation strategies, enacts policies, commissions projects, manages money and answers cards. */
import type { ContentDB, GameState, MethodId, SpendCategory, Choice } from './types';
import * as S from './systems';
import { regionAvailable, SPEND } from './core';

export type StrategyId = 'missionary' | 'educational' | 'reforming' | 'charitable' | 'diplomatic' | 'traditionalist' | 'modernising' | 'balanced';
interface Profile { priorities: Partial<Record<SpendCategory, number>>; policies: string[]; methods: MethodId[]; projectKinds: string[]; focus: string[]; maxStrategies: number; theology: number; }
export const PROFILES: Record<StrategyId, Profile> = {
  missionary: { priorities: { missions: 2, formation: 1.5, research: 0.5, maintenance: 0.6 }, policies: ['ev-overseas:propaganda', 'ev-localformation:local', 'ev-orders:many', 'ev-translation:approved', 'ev-emerging:support', 'orders-autonomy:free', 'ev-accommodation:accommodate', 'ev-regional:fast', 'ev-offworld:missions'], methods: ['missionaries', 'localChurch', 'orders'], projectKinds: ['mission', 'seminary'], focus: ['missionaryEffectiveness', 'missionaryPresence', 'localClergy', 'missionaryVocations'], maxStrategies: 7, theology: 0.1 },
  educational: { priorities: { education: 2, research: 1.8, missions: 0.7, maintenance: 0.7 }, policies: ['edu-schools:network', 'edu-universities:research', 'edu-libraries:vatican', 'theo-scholarship:academies', 'edu-scholarships:scholarships', 'edu-women:expanded', 'edu-research:observatory', 'cler-education:degree', 'edu-publishing:broad'], methods: ['education', 'orders'], projectKinds: ['university', 'school', 'library', 'archive', 'observatory'], focus: ['education', 'universities', 'scholarship', 'libraries'], maxStrategies: 3, theology: 0 },
  reforming: { priorities: { administration: 1.8, maintenance: 0.6, diplomacy: 0.7 }, policies: ['int-transparency:audited', 'int-accountability:tribunal', 'gov-curia:streamlined', 'gov-nepotism:banned', 'int-simony:prohibited', 'int-indulgences:reformed', 'cler-discipline:firm', 'int-safeguarding:robust', 'int-misconduct:remove', 'int-admin:reform', 'int-investigations:external'], methods: ['localChurch', 'culture'], projectKinds: ['administration', 'finance'], focus: ['integrity', 'transparency', 'safeguarding', 'curiaEfficiency'], maxStrategies: 3, theology: 0.3 },
  charitable: { priorities: { charity: 2, healthcare: 2, research: 0.5, maintenance: 0.6 }, policies: ['char-poverty:organised', 'char-health:hospitals', 'char-disaster:fund', 'char-orphans:homes', 'char-dignity:condemn', 'char-workers:advocate', 'char-refugees:active', 'char-development:caritas', 'char-offworld:welfare'], methods: ['healthcare'], projectKinds: ['hospital', 'charity'], focus: ['charity', 'povertyRelief', 'healthcare', 'refugeeSupport'], maxStrategies: 4, theology: 0.2 },
  diplomatic: { priorities: { diplomacy: 2, communications: 1.3, missions: 0.7, maintenance: 0.6 }, policies: ['dip-govts:cooperative', 'dip-nuncios:nuncios', 'dip-mediation:active', 'dip-neutrality:neutral', 'dip-un:observer', 'dip-humanitarian:active', 'dip-religions:dialogue', 'dip-ecumenism:dialogue', 'dip-earthmars:bridge'], methods: ['diplomacy', 'culture'], projectKinds: ['administration', 'palace'], focus: ['diplomacy', 'influence', 'legitimacy', 'religiousFreedom'], maxStrategies: 3, theology: 0 },
  traditionalist: { priorities: { maintenance: 1.6, formation: 1.4, missions: 1.3, communications: 0.6, research: 0.6 }, policies: ['lit-language:latin', 'gov-central:central', 'lit-music:polyphony', 'theo-disputes:papal', 'cler-celibacy:enforced', 'theo-catechesis:catechism', 'lit-rites:uniform', 'theo-index:index', 'lit-art:rich', 'lit-calendar:full'], methods: ['missionaries', 'localChurch', 'orders', 'pilgrimage'], projectKinds: ['shrine', 'chapel', 'monastery', 'cathedral'], focus: ['liturgicalVitality', 'doctrinalClarity', 'canonicalOrder', 'patronage'], maxStrategies: 5, theology: -0.7 },
  modernising: { priorities: { communications: 2, research: 1.5, maintenance: 0.6 }, policies: ['lit-language:vernacular', 'gov-central:local', 'gov-synods:regular', 'gov-conferences:conferences', 'theo-contemporary:engaged', 'ev-digital:digital', 'edu-media:independent', 'lit-digital:broadcast', 'fut-science:patron', 'edu-intellect:dialogue'], methods: ['communications', 'culture', 'education'], projectKinds: ['media', 'observatory'], focus: ['mediaReach', 'science', 'collegiality', 'inculturation'], maxStrategies: 3, theology: 0.7 },
  balanced: { priorities: {}, policies: ['cler-seminary:diocesan', 'edu-schools:parish', 'char-poverty:organised', 'ev-localformation:local', 'int-transparency:audited', 'dip-nuncios:nuncios'], methods: ['missionaries', 'localChurch', 'education', 'healthcare'], projectKinds: ['seminary', 'cathedral', 'hospital', 'university'], focus: ['unity', 'publicTrust', 'communityGrowth'], maxStrategies: 4, theology: 0 },
};

function choiceScore(s: GameState, c: Choice, p: Profile): number {
  const e = c.effects; let sc = 0;
  for (const k of p.focus) sc += (e.ind?.[k] ?? 0) * 2;
  for (const [k, v] of Object.entries(e.ind ?? {})) sc += (['corruption', 'lapsation', 'persecution'].includes(k) ? -v : v) * 0.3;
  for (const v of Object.values(e.fac ?? {})) sc += (v as number) * 0.25;
  for (const v of Object.values(e.region ?? {})) sc += (v as number) * 0.1;
  const cost = -(e.treasury ?? 0) + (c.costTreasury ?? 0); const room = s.finance.treasury - Math.max(50, s.ind.expenditure * 0.5);
  sc -= cost > room ? 50 : cost / Math.max(40, s.ind.income || 40);
  return sc;
}

export function manageFinances(s: GameState, p: Profile): void {
  for (const k of SPEND) S.setPriority(s, k, p.priorities[k] ?? 1);
  const inc = s.ind.income || 1, exp = s.ind.expenditure || 1;
  if (s.finance.treasury < exp * 0.6 || inc < exp * 0.92) { // austerity: protect only the focus areas
    for (const k of SPEND) if (!(p.priorities[k] && p.priorities[k]! > 1)) S.setPriority(s, k, 0.5); }
  if (s.finance.treasury < 0 && s.finance.investments > 0) S.divest(s, -s.finance.treasury + 20);
  if (s.finance.treasury > exp * 4 && s.finance.debt > 0) S.repay(s, Math.min(s.finance.debt, s.finance.treasury * 0.3));
  if (s.finance.treasury > exp * 5) S.toReserve(s, s.finance.treasury * 0.1);
}

export function autoTurn(db: ContentDB, s: GameState, strategy: StrategyId, i: number): void {
  const p = PROFILES[strategy];
  if (s.conclave) { const cands = s.conclave.candidates; const best = cands.slice().sort((a, b) => Math.abs(s.characters[a].theology - p.theology) - Math.abs(s.characters[b].theology - p.theology))[0]; S.lobbyConclave(s, best); S.runConclave(db, s); return; }
  manageFinances(s, p);
  if ((s.ind.income || 1) < (s.ind.expenditure || 1) * 0.85 || s.finance.debt > Math.max(100, s.ind.income * 2)) { const act = Object.values(s.regions).filter((r) => r.strategy).sort((a, b) => b.strategy!.level - a.strategy!.level)[0]; if (act) S.setStrategy(db, s, act.id, act.strategy!.method, act.strategy!.level - 1, act.strategy!.personnel); }
  const reserve = Math.max(60, s.ind.expenditure * 0.8);
  if (i % 2 === 0) for (const item of p.policies) { const [id, opt] = item.split(':'); const st = s.policies[id]; const def = db.policies.find((x) => x.id === id); if (!st || !def || st.position === opt || st.pending) continue; if (s.finance.treasury - S.policyCost(s, def.cost) < reserve) break; if (S.changePolicy(db, s, id, opt).ok) break; }
  if (i % 3 === 0) {
    const active = Object.values(s.regions).filter((r) => r.strategy);
    for (const r of active) { const pct = r.catholics / Math.max(0.001, r.population); if (p.methods.includes('localChurch') && pct > 0.03 && r.strategy!.method === 'missionaries') S.setStrategy(db, s, r.id, 'localChurch', r.strategy!.level, r.strategy!.personnel); }
    if (active.length < p.maxStrategies && s.finance.treasury > reserve) {
      const avail = S.availablePersonnel(s); let best: { r: string; m: MethodId; f: number } | null = null;
      for (const r of Object.keys(s.regions)) { if (!regionAvailable(db, r, s.year) || s.regions[r].strategy) continue; for (const m of p.methods) { const md = db.methods.find((x) => x.id === m)!; if (s.year < md.minYear) continue; const f = S.methodFit(s, r, m) * (1 + s.regions[r].population / 200); if (!best || f > best.f) best = { r, m, f }; } }
      if (best && avail >= 2) S.setStrategy(db, s, best.r, best.m, 2, Math.min(avail, 6));
    }
  }
  if (i % 4 === 1 && s.projects.filter((x) => x.status === 'active').length < 2) {
    const cand = db.projects.filter((d) => p.projectKinds.includes(d.kind) && s.year >= d.minYear && (!d.maxYear || s.year <= d.maxYear) && d.cost < (s.finance.treasury - reserve) * 3 && !s.projects.some((x) => x.defId === d.id));
    for (const d of cand) { const target = d.region ?? Object.keys(s.regions).find((r) => ['diocese', 'province', 'vicariate'].includes(s.regions[r].stage) && (!d.regionKind || d.regionKind.includes(db.regions.find((x) => x.id === r)!.kind))); if (S.startProject(db, s, d.id, target).ok) break; }
  }
  if (strategy === 'diplomatic' && i % 2 === 0) { const ps = Object.keys(s.powers); if (ps.length) { const pw = ps[i % ps.length]; S.diplomacyAction(db, s, pw, s.powers[pw].envoy ? (s.powers[pw].relation > 60 ? 'agreement' : 'negotiate') : 'envoy'); } }
  for (const pe of [...s.pending]) { const e = db.events.find((x) => x.id === pe.eventId)!; const opts = e.choices.filter((c) => !c.costTreasury || c.costTreasury <= s.finance.treasury); const best = (opts.length ? opts : e.choices).slice().sort((a, b) => choiceScore(s, b, p) - choiceScore(s, a, p))[0]; S.resolveEvent(db, s, pe.uid, best.id); }
  S.advanceTurn(db, s);
}

export function autoCampaign(db: ContentDB, scenario: string, difficulty: GameState['difficulty'], strategy: StrategyId, turns: number, seed: number): GameState {
  const s = S.startCampaign(db, scenario, difficulty, seed);
  for (let i = 0; i < turns && !s.gameOver; i++) autoTurn(db, s, strategy, i);
  return s;
}
