import type { ContentDB, GameState, MethodId, FactionId, PolicyArea, DocumentType, PendingEvent, EventDef, Choice, Character, SpendCategory } from './types';
import { clamp, stepIndicators } from './indicators';
import { econScale, newGame, rand, applyEffects, checkCondition, eraFor, eraDef, regionAvailable, regionName, refreshCharacters, livingElectors, makePope, traitModifiers, syncPowers, recomputeDerived, FACTIONS, SPEND, generateCleric } from './core';

const DIFF = { easy: { income: 1.2, crisis: 0.6, death: 0.8, growth: 1.15, expense: 0.9, attrition: -0.0002 }, normal: { income: 1, crisis: 1, death: 1, growth: 1, expense: 1, attrition: 0 }, hard: { income: 0.85, crisis: 1.5, death: 1.15, growth: 0.85, expense: 1.12, attrition: 0.0004 } };
/** Underlying evangelistic momentum per year by era (early Christianity grew c. 3% a year; Stark 1996). */
const ERA_GROWTH: Record<string, number> = { apostolic: 0.03, imperial: 0.011, medieval: 0.006, renaissance: 0.004, modernity: 0.004, modern: 0.002, interplanetary: 0.0015, galactic: 0.0012 };
const log = (s: GameState, text: string, kind: GameState['chronicle'][number]['kind'], hist: GameState['chronicle'][number]['historicity'] = 'alternate') => s.chronicle.push({ turn: s.turn, year: s.year, pope: s.pope.regnalName, text, kind, historicity: hist });

// =============== MISSIONS & MAP ===============
/** Method fit: how well each approach suits a region's circumstances (0.2 .. 1.6). Different regions need different approaches. */
export function methodFit(s: GameState, rid: string, m: MethodId): number {
  const r = s.regions[rid]; const pct = (r.catholics / Math.max(0.001, r.population)) * 100; const hostile = r.govAttitude < 35 || r.religiousFreedom < 30;
  switch (m) {
    case 'missionaries': return hostile ? 0.35 : pct < 5 ? 1.3 : 0.8;
    case 'education': return r.education < 40 ? 1.3 : 0.8;
    case 'healthcare': return r.charity < 35 || s.flags.includes('famine:' + rid) ? 1.5 : 0.85;
    case 'culture': return r.rapport < 40 ? 1.35 : 0.8;
    case 'diplomacy': return hostile ? 1.6 : 0.5;
    case 'orders': return pct > 2 ? 1.1 : 0.75;
    case 'communications': return s.ind.mediaReach > 40 ? 1.2 : 0.7;
    case 'pilgrimage': return pct > 10 ? 1.25 : 0.4;
    case 'localChurch': return pct > 3 ? 1.5 : 0.3;
  }
}
export function setStrategy(db: ContentDB, s: GameState, rid: string, method: MethodId, level: number, personnel: number): { ok: boolean; reason?: string } {
  const md = db.methods.find((m) => m.id === method)!; const r = s.regions[rid];
  if (!r || !regionAvailable(db, rid, s.year)) return { ok: false, reason: 'Region not reachable in this era.' };
  if (s.year < md.minYear) return { ok: false, reason: md.name + ' is not available until ' + md.minYear + '.' };
  if (level < 0 || level > 5) return { ok: false, reason: 'Level must be 0–5.' };
  if (level === 0) { if (r.strategy) { r.history.push(s.year + ': ' + md.name + ' withdrawn'); log(s, 'Withdrew ' + r.strategy.method + ' strategy from ' + regionName(db, rid, s.year), 'mission'); } r.strategy = undefined; return { ok: true }; }
  const avail = availablePersonnel(s) + (r.strategy?.personnel ?? 0);
  if (personnel > avail) return { ok: false, reason: 'Only ' + Math.floor(avail) + ' missionaries available.' };
  r.strategy = { method, level, personnel, since: r.strategy?.method === method ? r.strategy.since : s.turn };
  if (r.stage === 'none' && method !== 'diplomacy') r.stage = 'mission';
  r.history.push(s.year + ': ' + md.name + ' (level ' + level + ', ' + personnel + ' personnel)');
  log(s, md.name + ' strategy begun in ' + regionName(db, rid, s.year), 'mission'); recomputeDerived(db, s);
  return { ok: true };
}
export const availablePersonnel = (s: GameState) => Math.max(0, Math.floor(s.ind.missionaryPresence * 2 + s.ind.missionaryVocations) - Object.values(s.regions).reduce((a, r) => a + (r.strategy?.personnel ?? 0), 0));
export function missionCost(db: ContentDB, s: GameState): number { let c = 0; for (const r of Object.values(s.regions)) if (r.strategy) c += db.methods.find((m) => m.id === r.strategy!.method)!.costPerLevel * r.strategy.level; return c; }
const STAGES = ['none', 'mission', 'prefecture', 'vicariate', 'diocese', 'province'] as const;
function resolveMissions(db: ContentDB, s: GameState, fundedShare: number, lines: string[]): void {
  const years = eraDef(db, s.era).turnYears;
  for (const r of Object.values(s.regions)) {
    if (!regionAvailable(db, r.id, s.year)) continue;
    const def = db.regions.find((x) => x.id === r.id)!;
    // population follows historical / projected anchors
    const anchors = def.pop as any[]; let target = anchors[anchors.length - 1].millions; for (let i = 1; i < anchors.length; i++) if (s.year <= anchors[i].year) { const a = anchors[i - 1], b = anchors[i]; target = a.millions + ((b.millions - a.millions) * (s.year - a.year)) / (b.year - a.year); break; }
    const ratio = target / Math.max(0.0001, r.population); r.population = target; r.catholics = Math.min(r.population, r.catholics * ratio);
    // natural dynamics of existing Catholic communities
    const pct = r.catholics / Math.max(0.001, r.population);
    const sat = Math.max(0, 1 - pct / 0.95); // saturation: growth slows as a region becomes Catholic
    const momentum = ERA_GROWTH[s.era] * sat * (0.6 + s.ind.communityGrowth / 125) * (0.5 + r.religiousFreedom / 100) * DIFF[s.difficulty].growth;
    const natural = (momentum - DIFF[s.difficulty].attrition * (s.era === 'interplanetary' || s.era === 'galactic' ? 3 : 1) /* secular drift: harder difficulties lose more nominal Catholics each year */ + Math.max(0, s.ind.devotionalLife + s.ind.liturgicalVitality - 100) / 40000 /* retention: strong devotional and liturgical life keeps Catholics practising */ - (s.ind.lapsation - 30) / 6000 - (50 - r.religiousFreedom) / 20000 - (s.ind.persecution - 30) / 40000) * years;
    r.catholics = Math.min(r.population * 0.97, Math.max(0, r.catholics * Math.exp(natural)));
    // diffusion: faith spreads along trade routes to neighbouring regions without any Church yet
    if (r.stage === 'none' && r.catholics < 1e-6 && s.ind.catholicPopulation > 0) {
      const near = db.regions.some((o) => o.id !== r.id && o.kind === def.kind && Math.hypot(o.x - def.x, o.y - def.y) < 130 && s.regions[o.id].catholics / Math.max(0.001, s.regions[o.id].population) > 0.005);
      const chance = years * (near ? 0.035 : def.kind === 'earth' ? 0.002 : 0.004) * (r.religiousFreedom / 50) * DIFF[s.difficulty].growth;
      if (rand(s) < chance) { r.catholics = r.population * 0.0008; r.stage = 'mission'; r.history.push(s.year + ': first Christian community'); lines.push('A Christian community has taken root in ' + regionName(db, r.id, s.year) + '.'); log(s, 'First Christian community in ' + regionName(db, r.id, s.year), 'mission'); }
    }
    r.participation = clamp(r.participation + 0.1 * (s.ind.massParticipation - r.participation));
    if (r.strategy) {
      const st = r.strategy; const md = db.methods.find((m) => m.id === st.method)!; const fit = methodFit(s, r.id, st.method);
      const pers = Math.min(1.5, st.personnel / Math.max(1, md.personnelPerLevel * st.level));
      const freedom = r.religiousFreedom / 100; const gov = r.govAttitude / 100;
      const power = st.level * fit * (0.4 + 0.6 * pers) * fundedShare * (0.6 + 0.8 * s.ind.missionaryEffectiveness / 100) * (0.5 + freedom) * (0.6 + 0.6 * gov) * (0.75 + rand(s) * 0.5);
      // method-specific regional development
      const bump: Record<MethodId, () => void> = {
        missionaries: () => { r.missionaryPresence = clamp(r.missionaryPresence + power * 4); },
        education: () => { r.education = clamp(r.education + power * 3); },
        healthcare: () => { r.charity = clamp(r.charity + power * 3); r.publicOpinion = clamp(r.publicOpinion + power); s.flags = s.flags.filter((f) => f !== 'famine:' + r.id); },
        culture: () => { r.rapport = clamp(r.rapport + power * 3); },
        diplomacy: () => { r.religiousFreedom = clamp(r.religiousFreedom + power * 2.5); r.govAttitude = clamp(r.govAttitude + power * 2); },
        orders: () => { r.missionaryPresence = clamp(r.missionaryPresence + power * 2); r.education = clamp(r.education + power); r.institutions.includes('monastery') || r.institutions.push('monastery'); },
        communications: () => { r.publicOpinion = clamp(r.publicOpinion + power * 2); r.rapport = clamp(r.rapport + power); },
        pilgrimage: () => { r.participation = clamp(r.participation + power * 2); r.institutions.includes('shrine') || r.institutions.push('shrine'); },
        localChurch: () => { r.clergy += r.catholics * 0.0003 * power; r.stageProgress += power * 3; },
      };
      bump[st.method]();
      const growth = st.method === 'diplomacy' ? 0.002 * power : 0.02 * power * (0.5 + r.rapport / 100) * (0.6 + r.charity / 200 + r.education / 200) * years / 2;
      const base = Math.max(r.catholics, r.population * 0.0005 * Math.min(1, power));
      r.catholics = Math.min(r.population * 0.97, r.catholics + base * growth + (r.catholics < 0.001 ? r.population * 0.0002 * power : 0));
      r.clergy += r.catholics * 0.0002 * (s.ind.localClergy / 50) * power;
      r.stageProgress += power * (st.method === 'localChurch' ? 1.5 : 0.6);
      // backlash: pushing hard where the state is hostile
      if (r.govAttitude < 30 && st.method !== 'diplomacy' && st.method !== 'healthcare' && rand(s) < 0.25 * st.level / 5 * DIFF[s.difficulty].crisis) {
        r.govAttitude = clamp(r.govAttitude - 4); r.religiousFreedom = clamp(r.religiousFreedom - 3); r.missionaryPresence = clamp(r.missionaryPresence - 8);
        if (rand(s) < 0.4) { r.strategy = undefined; r.history.push(s.year + ': missionaries expelled'); lines.push('Missionaries were expelled from ' + regionName(db, r.id, s.year) + '.'); log(s, 'Missionaries expelled from ' + regionName(db, r.id, s.year), 'mission'); s.flags.push('expelled:' + r.id); }
        else lines.push('Authorities in ' + regionName(db, r.id, s.year) + ' harassed the mission.');
      }
    }
    // Local Church development: Mission → Prefecture → Vicariate → Diocese → Province
    const need = [0, 8, 18, 30, 55][STAGES.indexOf(r.stage)] ?? 999;
    const pctNow = (r.catholics / Math.max(0.001, r.population)) * 100; const pctNeed = [0, 0.3, 1, 3, 15][STAGES.indexOf(r.stage)] ?? 100;
    if (r.stage !== 'none' && r.stage !== 'province' && r.stageProgress >= need && pctNow >= pctNeed && r.clergy >= r.catholics * 0.0002) {
      const next = STAGES[STAGES.indexOf(r.stage) + 1]; r.stage = next; r.stageProgress = 0;
      if (next === 'diocese') r.dioceses = Math.max(1, r.dioceses); if (next === 'province') r.dioceses = Math.max(4, r.dioceses + 3);
      lines.push(regionName(db, r.id, s.year) + ' advanced to ' + next + '.'); log(s, regionName(db, r.id, s.year) + ' raised to ' + next, 'mission'); r.history.push(s.year + ': raised to ' + next);
      if (next === 'diocese' && r.id.startsWith('x-mars')) s.flags.includes('first-martian-bishop') || s.flags.push('first-martian-bishop');
    }
    if ((r.stage === 'diocese' || r.stage === 'province') && r.catholics > (r.dioceses + 1) * 1.2 && rand(s) < 0.25) r.dioceses++;
    if (r.strategy == null) r.missionaryPresence = clamp(r.missionaryPresence - 1);
  }
}

// =============== POLICIES / DOCUMENTS / COUNCILS ===============
export const policyCost = (s: GameState, base: number) => Math.max(1, Math.round(base * econScale(s)));
export function changePolicy(db: ContentDB, s: GameState, policyId: string, option: string): { ok: boolean; reason?: string } {
  const p = db.policies.find((x) => x.id === policyId); const st = s.policies[policyId];
  if (!p || !st) return { ok: false, reason: 'Unknown policy' };
  if (s.year < p.minYear || (p.maxYear && s.year > p.maxYear)) return { ok: false, reason: 'Not possible in this period (' + p.minYear + (p.maxYear ? '–' + p.maxYear : '+') + ').' };
  const opt = p.options.find((o) => o.id === option); if (!opt) return { ok: false, reason: 'Unknown option' };
  if (st.position === option && !st.pending) return { ok: false, reason: 'Already in force' };
  const pcost = policyCost(s, p.cost); if (s.finance.treasury < pcost) return { ok: false, reason: 'Implementation costs ' + pcost + ' talents.' };
  s.finance.treasury -= pcost; st.pending = option; st.turnsLeft = p.turns;
  for (const [f, v] of Object.entries(opt.fac)) s.factions[f as FactionId].satisfaction = clamp(s.factions[f as FactionId].satisfaction + (v as number) * 0.5);
  log(s, 'Policy initiated: ' + p.name + ' → ' + opt.label, 'policy');
  return { ok: true };
}
function progressPolicies(db: ContentDB, s: GameState, lines: string[]): void {
  for (const p of db.policies) { const st = s.policies[p.id]; if (!st.pending) continue; st.turnsLeft -= 1 + (s.ind.curiaEfficiency > 70 ? 1 : 0);
    if (st.turnsLeft <= 0) { const opt = p.options.find((o) => o.id === st.pending)!; st.history.push({ turn: s.turn, from: st.position, to: st.pending, pope: s.pope.regnalName }); st.position = st.pending; st.pending = undefined; st.since = s.turn; st.setByPope = s.pope.regnalName;
      for (const [f, v] of Object.entries(opt.fac)) s.factions[f as FactionId].satisfaction = clamp(s.factions[f as FactionId].satisfaction + (v as number) * 0.5);
      lines.push('Policy in force: ' + p.name + ' — ' + opt.label + '.'); log(s, p.name + ': ' + opt.label + ' takes effect', 'policy'); } }
}
export function policyModifiers(db: ContentDB, s: GameState): Record<string, number> {
  const m: Record<string, number> = {};
  for (const p of db.policies) { const st = s.policies[p.id]; const opt = p.options.find((o) => o.id === st.position); if (!opt) continue; const age = Math.min(1, (s.turn - st.since + 1) / 6); // effects mature over time
    for (const [k, v] of Object.entries(opt.mod)) m[k] = (m[k] ?? 0) + v * (v > 0 ? age : 1); }
  return m;
}
const DOC_WEIGHT: Record<DocumentType, number> = { encyclical: 1.0, constitution: 1.2, exhortation: 0.7, motuProprio: 0.8, declaration: 0.6, pastoralLetter: 0.4 };
const AREA_IND: Record<PolicyArea, string[]> = { theology: ['doctrinalClarity', 'scholarship'], liturgy: ['liturgicalVitality', 'devotionalLife'], clergy: ['clergyMorale', 'vocations'], governance: ['curiaEfficiency', 'collegiality'], education: ['education', 'universities'], charity: ['charity', 'socialImpact'], evangelisation: ['missionaryEffectiveness', 'missionaryVocations'], diplomacy: ['diplomacy', 'influence'], integrity: ['integrity', 'safeguarding'], future: ['science', 'aiEthics'] };
export function issueDocument(db: ContentDB, s: GameState, type: DocumentType, area: PolicyArea, title: string, stance: number): { ok: boolean; reason?: string; impact?: number } {
  if (type === 'encyclical' && s.year < 1740) return { ok: false, reason: 'Encyclicals in the modern sense begin with Benedict XIV (1740).' };
  if (type === 'motuProprio' && s.year < 1484) return { ok: false, reason: 'The motu proprio form appears from Innocent VIII (1484).' };
  if (s.documents.some((d) => d.turn === s.turn)) return { ok: false, reason: 'One major document per turn.' };
  const w = DOC_WEIGHT[type]; const skill = (s.pope.abilities.learning + s.pope.abilities.leadership) / 20; const reach = s.ind.mediaReach / 100;
  const impact = Math.round(w * (2 + 6 * skill) * (0.5 + reach) * 10) / 10;
  for (const k of AREA_IND[area]) s.ind[k] = clamp(s.ind[k] + impact);
  s.ind.doctrinalClarity = clamp(s.ind.doctrinalClarity + impact * 0.3);
  // stance: -1 (restatement/tradition) .. +1 (renewal/engagement): divides factions
  s.factions.cardinals.satisfaction = clamp(s.factions.cardinals.satisfaction - stance * impact * 0.8);
  s.factions.public.satisfaction = clamp(s.factions.public.satisfaction + stance * impact * 0.8);
  s.factions.clergy.satisfaction = clamp(s.factions.clergy.satisfaction + (1 - Math.abs(stance)) * impact * 0.5);
  if (Math.abs(stance) > 0.7) s.ind.unity = clamp(s.ind.unity - impact * 0.4);
  const doc = { id: 'doc-' + ++s.uidCounter, type, title, area, stance, turn: s.turn, pope: s.pope.regnalName, impact }; s.documents.push(doc);
  log(s, s.pope.regnalName + ' issued the ' + type + ' "' + title + '"', 'document'); s.headlines.push(headline(s, 'The Pope publishes "' + title + '"'));
  return { ok: true, impact };
}
export function convokeCouncil(db: ContentDB, s: GameState, kind: 'council' | 'synod', name: string, agenda: string[], participants: string[], funding: number, advisers: string[] = []): { ok: boolean; reason?: string } {
  if (s.councils.some((c) => !c.result)) return { ok: false, reason: 'A council or synod is already in session.' };
  if (kind === 'synod' && s.year < 1965 && s.year > 400) { /* local synods existed throughout; the Synod of Bishops dates from 1965 */ }
  if (funding > s.finance.treasury) return { ok: false, reason: 'Insufficient funds.' };
  if (agenda.length < 1 || agenda.length > 4) return { ok: false, reason: 'Agenda must contain 1–4 policy questions.' };
  s.finance.treasury -= funding;
  s.councils.push({ id: 'cncl-' + ++s.uidCounter, name, kind, agenda, participants, funding, advisers, turnsLeft: kind === 'council' ? 3 : 1, opened: s.turn });
  log(s, 'Convoked ' + name, 'council'); return { ok: true };
}
function progressCouncils(db: ContentDB, s: GameState, lines: string[]): void {
  for (const c of s.councils) { if (c.result) continue; c.turnsLeft--; if (c.turnsLeft > 0) continue;
    const parts = c.participants.map((id) => s.characters[id]).filter(Boolean) as Character[];
    const accepted: string[] = [], rejected: string[] = []; let tot = 0;
    for (const item of c.agenda) { const [pid, opt] = item.split(':'); const p = db.policies.find((x) => x.id === pid); if (!p) continue; const o = p.options.find((x) => x.id === opt)!;
      const reformish = (o.fac.public ?? 0) - (o.fac.cardinals ?? 0);
      let support = 50 + (c.funding / 20) + s.pope.abilities.leadership * 2 + (s.ind.collegiality - 50) * 0.3 + c.advisers.length * 3;
      for (const ch of parts) support += (ch.theology * reformish * 0.8) + (ch.loyalty - 50) * 0.1;
      support += (rand(s) - 0.5) * 20; tot += support;
      if (support >= 55) { accepted.push(item); s.policies[pid].pending = opt; s.policies[pid].turnsLeft = 1; } else rejected.push(item); }
    c.result = { accepted, rejected, support: Math.round(tot / Math.max(1, c.agenda.length)) };
    s.ind.collegiality = clamp(s.ind.collegiality + 4); s.ind.unity = clamp(s.ind.unity + (accepted.length > rejected.length ? 3 : -3));
    lines.push(c.name + ' concluded: ' + accepted.length + ' proposals adopted, ' + rejected.length + ' rejected.'); log(s, c.name + ' concluded (' + accepted.length + ' adopted, ' + rejected.length + ' rejected)', 'council'); }
}

// =============== TREASURY & PROJECTS ===============
export function computeIncome(db: ContentDB, s: GameState): Record<string, number> {
  const k = DIFF[s.difficulty].income * eraDef(db, s.era).turnYears; const cath = s.ind.catholicPopulation; const scale = Math.sqrt(Math.max(0.01, cath)) * 20;
  const pilgrim = Object.values(s.regions).filter((r) => r.institutions.includes('shrine')).length;
  const pd = Object.values(s.powers); const gifts = pd.reduce((a, p) => a + Math.max(0, p.relation - 50), 0) / 10;
  return { offerings: scale * (s.ind.massParticipation / 50) * (s.ind.publicTrust / 60) * k, dioceses: s.ind.dioceses * 0.6 * (s.ind.collegiality / 50) * k, rulers: gifts * k, endowments: s.finance.investments * 0.035 * (eraDef(db, s.era).turnYears), property: 8 * (s.ind.patronage / 50) * k, pilgrimage: pilgrim * 3 * (s.ind.devotionalLife / 50) * k, benefactors: 5 * (s.ind.reputation / 50) * k, reserveInterest: s.finance.reserves * 0.01 };
}
export function computeExpenses(db: ContentDB, s: GameState): Record<string, number> {
  const k = eraDef(db, s.era).turnYears; const cath = Math.sqrt(Math.max(0.01, s.ind.catholicPopulation)) * 20; const base = cath * 0.06 * k * DIFF[s.difficulty].expense;
  const out: Record<string, number> = {}; for (const c of SPEND) out[c] = base * s.finance.priorities[c];
  out.missions += missionCost(db, s) * k / 2 * Math.min(3, Math.max(0.15, Math.sqrt(Math.max(0.001, s.ind.catholicPopulation)) / 6)); // missions cost in proportion to the Church's means out.administration += Math.max(0, s.finance.treasury - 1000) * 0.02 * k; // stewardship of large holdings: prevents runaway hoarding out.interest = s.finance.debt * s.finance.interestRate * k;
  out.upkeep = s.projects.filter((p) => p.status === 'complete').reduce((a, p) => a + db.projects.find((d) => d.id === p.defId)!.upkeep, 0) * k;
  return out;
}
export function setPriority(s: GameState, cat: SpendCategory, level: number) { s.finance.priorities[cat] = Math.max(0, Math.min(2, level)); }
export function borrow(s: GameState, amount: number): { ok: boolean; reason?: string } {
  const cap = (s.ind.creditworthiness / 100) * Math.max(200, s.ind.income * 3); if (s.finance.debt + amount > cap) return { ok: false, reason: 'Lenders will extend at most ' + Math.floor(cap - s.finance.debt) + ' more.' };
  s.finance.debt += amount; s.finance.treasury += amount; s.finance.interestRate = 0.04 + (100 - s.ind.creditworthiness) / 1000 + s.finance.debt / Math.max(1, cap) * 0.04; s.ind.creditworthiness = clamp(s.ind.creditworthiness - amount / Math.max(50, cap) * 10); log(s, 'Borrowed ' + Math.round(amount) + ' talents', 'finance'); return { ok: true };
}
export function repay(s: GameState, amount: number) { const a = Math.min(amount, s.finance.debt, s.finance.treasury); s.finance.debt -= a; s.finance.treasury -= a; s.ind.creditworthiness = clamp(s.ind.creditworthiness + a / 50); }
export function emergencyAppeal(s: GameState): number { const amt = Math.round(30 + s.ind.catholicPopulation * 0.5 * (s.ind.publicTrust / 50)); s.finance.treasury += amt; s.ind.publicTrust = clamp(s.ind.publicTrust - 4); s.factions.faithful.satisfaction = clamp(s.factions.faithful.satisfaction - 5); s.flags.push('appeal-t' + s.turn); log(s, 'Emergency appeal raised ' + amt + ' talents', 'finance'); return amt; }
export function invest(s: GameState, amount: number): boolean { if (amount <= 0 || amount > s.finance.treasury) return false; s.finance.treasury -= amount; s.finance.investments += amount; return true; }
export function divest(s: GameState, amount: number) { const a = Math.min(amount, s.finance.investments); s.finance.investments -= a; s.finance.treasury += a * 0.97; }
export function toReserve(s: GameState, amount: number) { const a = Math.min(amount, s.finance.treasury); s.finance.treasury -= a; s.finance.reserves += a; }
export function startProject(db: ContentDB, s: GameState, defId: string, region?: string): { ok: boolean; reason?: string } {
  const d = db.projects.find((p) => p.id === defId); if (!d) return { ok: false, reason: 'Unknown project' };
  if (s.year < d.minYear || (d.maxYear && s.year > d.maxYear)) return { ok: false, reason: 'Not available in this period.' };
  if (s.projects.some((p) => p.defId === defId && p.status !== 'cancelled' && (!region || p.region === region))) return { ok: false, reason: 'Already commissioned.' };
  const rg = d.region ?? region; if (d.regionKind && rg && !d.regionKind.includes(db.regions.find((r) => r.id === rg)!.kind)) return { ok: false, reason: 'Unsuitable location.' };
  if (rg && s.regions[rg].stage === 'none') return { ok: false, reason: 'No Catholic presence there yet.' };
  if (s.projects.filter((p) => p.status === 'active').length >= 6) return { ok: false, reason: 'At most six major projects at once.' };
  s.projects.push({ defId, region: rg, progress: 0, funded: 0, started: s.turn, startedBy: s.pope.regnalName, stalledTurns: 0, status: 'active' }); log(s, 'Commissioned ' + d.name + (rg ? ' in ' + regionName(db, rg, s.year) : ''), 'project', d.historicity); return { ok: true };
}
export function cancelProject(db: ContentDB, s: GameState, index: number) { const p = s.projects[index]; if (p?.status !== 'active') return false; p.status = 'cancelled'; s.finance.treasury += p.funded * 0.2; s.factions.faithful.satisfaction = clamp(s.factions.faithful.satisfaction - 3); log(s, 'Cancelled ' + db.projects.find((d) => d.id === p.defId)!.name, 'project'); return true; }
function progressProjects(db: ContentDB, s: GameState, lines: string[]): void {
  for (const p of s.projects) { if (p.status !== 'active') continue; const d = db.projects.find((x) => x.id === p.defId)!; const per = d.cost / d.turns;
    const pay = Math.min(per, Math.max(0, s.finance.treasury)); s.finance.treasury -= pay; p.funded += pay; // always resumes when money returns: never permanently stuck
    if (pay < per * 0.5) { p.stalledTurns++; if (p.stalledTurns === 3) lines.push(d.name + ' has stalled for lack of funds.'); } else p.stalledTurns = 0;
    p.progress = Math.min(100, (p.funded / d.cost) * 100);
    if (p.progress >= 99.999) { p.status = 'complete'; applyEffects(db, s, d.effects, { region: p.region, note: d.name }); if (p.region) { applyEffects(db, s, { region: d.regionEffects }, { region: p.region }); s.regions[p.region].institutions.push(d.kind); }
      lines.push(d.name + ' completed' + (p.startedBy !== s.pope.regnalName ? ' (begun under ' + p.startedBy + ')' : '') + '.'); log(s, 'Completed ' + d.name, 'project', d.historicity); } }
}

// =============== DIPLOMACY & MEDIA ===============
export type DiploAction = 'envoy' | 'negotiate' | 'mediate' | 'requestFreedom' | 'agreement' | 'condemn' | 'neutral' | 'humanitarian';
export function diplomacyAction(db: ContentDB, s: GameState, powerId: string, a: DiploAction): { ok: boolean; result: string } {
  const p = s.powers[powerId]; if (!p) return { ok: false, result: 'Power not present in this era.' }; const def = db.powers.find((x) => x.id === powerId)!;
  const skill = s.pope.abilities.diplomacy / 10 + (p.envoy ? 0.15 : 0) + s.ind.diplomacy / 200; const roll = rand(s) + skill * 0.6;
  const cost: Record<DiploAction, number> = { envoy: 15, negotiate: 10, mediate: 20, requestFreedom: 5, agreement: 25, condemn: 0, neutral: 0, humanitarian: 30 };
  const dc = Math.round(cost[a] * econScale(s)); if (s.finance.treasury < dc) return { ok: false, result: 'Insufficient funds.' }; s.finance.treasury -= dc;
  let result = '';
  switch (a) {
    case 'envoy': p.envoy = true; p.relation = clamp(p.relation + 5); result = 'A legate now resides at the court of ' + def.name + '.'; break;
    case 'negotiate': if (roll > 0.7) { p.relation = clamp(p.relation + 8); result = 'Talks with ' + def.name + ' went well.'; } else { p.relation = clamp(p.relation - 2); result = 'Talks with ' + def.name + ' stalled.'; } break;
    case 'mediate': if (roll > 0.85) { p.relation = clamp(p.relation + 10); s.ind.influence = clamp(s.ind.influence + 6); s.factions.powers.satisfaction = clamp(s.factions.powers.satisfaction + 6); result = 'Papal mediation succeeded.'; } else { s.ind.influence = clamp(s.ind.influence - 2); result = 'The mediation failed.'; } break;
    case 'requestFreedom': if (roll > 0.6 + (50 - p.attitude) / 100) { p.freedom = clamp(p.freedom + 10); result = def.name + ' eased restrictions on Catholics.'; } else { p.relation = clamp(p.relation - 4); result = def.name + ' refused.'; } break;
    case 'agreement': if (p.relation >= 55 && roll > 0.65) { const ag = s.year < 1100 ? 'privilege' : s.year < 1800 ? 'concordat' : s.year < 2100 ? 'concordat' : 'accord'; p.agreements.push(ag + '-' + s.year); p.freedom = clamp(p.freedom + 8); s.ind.legitimacy = clamp(s.ind.legitimacy + 5); s.factions.cardinals.satisfaction = clamp(s.factions.cardinals.satisfaction + 2); result = 'A ' + ag + ' was signed with ' + def.name + '.'; log(s, 'Signed a ' + ag + ' with ' + def.name, 'diplomacy'); } else { result = def.name + ' is not ready for an agreement.'; } break;
    case 'condemn': p.relation = clamp(p.relation - 12); p.attitude = clamp(p.attitude - 5); s.ind.reputation = clamp(s.ind.reputation + 3); s.factions.public.satisfaction = clamp(s.factions.public.satisfaction + 4); s.factions.powers.satisfaction = clamp(s.factions.powers.satisfaction - 5); result = 'The Holy See publicly condemned ' + def.name + '.'; break;
    case 'neutral': p.relation = clamp(p.relation + 2); s.factions.public.satisfaction = clamp(s.factions.public.satisfaction - 2); result = 'The Holy See remained neutral.'; break;
    case 'humanitarian': s.ind.charity = clamp(s.ind.charity + 4); s.ind.reputation = clamp(s.ind.reputation + 4); p.relation = clamp(p.relation + 4); result = 'Papal relief reached the people of ' + def.name + '.'; break;
  }
  p.memory.push({ turn: s.turn, note: a, delta: 0 }); return { ok: true, result };
}
function evolvePowers(db: ContentDB, s: GameState, lines: string[]): void {
  syncPowers(db, s);
  for (const p of Object.values(s.powers)) { const def = db.powers.find((x) => x.id === p.id)!; p.attitude = clamp(p.attitude + 0.08 * (def.attitude - p.attitude) + (rand(s) - 0.5) * 4); p.relation = clamp(p.relation + 0.1 * (p.attitude - p.relation) + (p.envoy ? 0.5 : 0)); p.freedom = clamp(p.freedom + 0.05 * (def.freedom - p.freedom));
    if (rand(s) < 0.04 * eraDef(db, s.era).turnYears) { p.attitude = clamp(p.attitude + (rand(s) - 0.5) * 30); lines.push('A new ' + def.leaderTitle + ' rules ' + def.name + '.'); p.leader = def.leaderTitle; } }
}
export function headline(s: GameState, text: string): string { const ch: Record<string, string> = { apostolic: 'Letter circulating among the churches', imperial: 'From the imperial court', medieval: 'Chronicle entry', renaissance: 'Broadsheet', modernity: 'Newspaper', modern: 'Breaking news', interplanetary: 'Solnet bulletin', galactic: 'Relay packet' }; return (ch[s.era] ?? 'Report') + ': ' + text; }
export function issueStatement(s: GameState, tone: 'conciliatory' | 'firm' | 'pastoral'): string { const t = { conciliatory: { public: 3, cardinals: -1, powers: 2 }, firm: { cardinals: 3, public: -2, faithful: 1 }, pastoral: { faithful: 4, public: 1 } }[tone]; for (const [k, v] of Object.entries(t)) s.factions[k as FactionId].satisfaction = clamp(s.factions[k as FactionId].satisfaction + v * (s.ind.mediaReach / 50)); const h = headline(s, 'Pope ' + s.pope.regnalName + ' issues a ' + tone + ' statement'); s.headlines.push(h); return h; }

// =============== EVENTS ===============
function bindContext(db: ContentDB, s: GameState, e: EventDef): { region?: string; power?: string; character?: string } | null {
  const ctx: { region?: string; power?: string; character?: string } = {};
  if (e.regionBind) { const cands = Object.keys(s.regions).filter((r) => regionAvailable(db, r, s.year) && checkCondition(db, s, e.condition, { region: r })); if (!cands.length) return null; ctx.region = cands[Math.floor(rand(s) * cands.length)]; }
  if (e.powerBind) { const ps = Object.keys(s.powers); if (!ps.length) return null; ctx.power = ps[Math.floor(rand(s) * ps.length)]; }
  if (e.sender) { const cs = Object.values(s.characters).filter((c) => c.alive && (c.role === e.sender || (e.sender === 'cardinal' && c.cardinal))); ctx.character = cs.length ? cs[Math.floor(rand(s) * cs.length)].id : generateCleric(db, s, e.sender).id; }
  if (!e.regionBind && !checkCondition(db, s, e.condition, ctx)) return null;
  return ctx;
}
/** Conditional selector with anti-repetition: unseen content is strongly preferred, recently seen content is on cooldown. */
export function eligibleEvents(db: ContentDB, s: GameState): EventDef[] {
  return db.events.filter((e) => { if (e.chain && e.chain.stage > 1) return false; if (e.kind === 'conclave') return false; if (e.once !== false && s.seen[e.id] != null && (e.once || e.kind !== 'crisis')) { const cd = e.cooldown ?? 9999; if (s.turn - s.seen[e.id] < cd) return false; }
    if (s.pending.some((p) => p.eventId === e.id)) return false; if (e.regionBind) return Object.keys(s.regions).some((r) => regionAvailable(db, r, s.year) && checkCondition(db, s, e.condition, { region: r })); return checkCondition(db, s, e.condition, { power: e.powerBind ? Object.keys(s.powers)[0] : undefined }); });
}
export function drawEvents(db: ContentDB, s: GameState, n = 3): void {
  // scheduled follow-ons first (event chains & delayed consequences)
  for (const se of s.scheduledEvents.filter((x) => x.dueTurn <= s.turn)) { const e = db.events.find((x) => x.id === se.eventId); if (e && checkCondition(db, s, { ...e.condition, regionStage: undefined, regionKind: undefined, regionGovBelow: undefined, regionFreedomBelow: undefined, regionCatholicsAbove: undefined, regionMethod: undefined }, se)) s.pending.push({ uid: 'ev-' + ++s.uidCounter, eventId: e.id, region: se.region, power: se.power, character: se.character, turn: s.turn }); }
  s.scheduledEvents = s.scheduledEvents.filter((x) => x.dueTurn > s.turn);
  const pool = eligibleEvents(db, s); const crises = pool.filter((e) => e.kind === 'crisis'); const rest = pool.filter((e) => e.kind !== 'crisis');
  const chosen: EventDef[] = [];
  if (crises.length && rand(s) < 0.35 * DIFF[s.difficulty].crisis) chosen.push(crises[Math.floor(rand(s) * crises.length)]);
  const weighted = rest.map((e) => ({ e, w: (e.weight ?? 1) * (s.seen[e.id] == null ? 6 : 1) / (1 + (s.seenCount[e.id] ?? 0)) }));
  while (chosen.length < n && weighted.length) { const tot = weighted.reduce((a, x) => a + x.w, 0); let r = rand(s) * tot; let i = 0; for (; i < weighted.length - 1; i++) { r -= weighted[i].w; if (r <= 0) break; } chosen.push(weighted[i].e); weighted.splice(i, 1); }
  for (const e of chosen) { const ctx = bindContext(db, s, e); if (!ctx) continue; s.pending.push({ uid: 'ev-' + ++s.uidCounter, eventId: e.id, ...ctx, turn: s.turn }); s.seen[e.id] = s.turn; s.seenCount[e.id] = (s.seenCount[e.id] ?? 0) + 1; }
}
export function renderText(db: ContentDB, s: GameState, p: PendingEvent, text: string): string {
  return text.replace(/\{region\}/g, p.region ? regionName(db, p.region, s.year) : 'the region').replace(/\{power\}/g, p.power ? db.powers.find((x) => x.id === p.power)?.name ?? 'the court' : 'the court').replace(/\{char\}/g, p.character ? s.characters[p.character]?.name ?? 'a correspondent' : 'a correspondent').replace(/\{pope\}/g, s.pope.regnalName).replace(/\{year\}/g, String(s.year));
}
export function resolveEvent(db: ContentDB, s: GameState, pendingUid: string, choiceId: string): { ok: boolean; reason?: string } {
  const i = s.pending.findIndex((p) => p.uid === pendingUid); if (i < 0) return { ok: false, reason: 'No such event' };
  const p = s.pending[i]; const e = db.events.find((x) => x.id === p.eventId)!; const ch = e.choices.find((c) => c.id === choiceId); if (!ch) return { ok: false, reason: 'No such choice' };
  if (ch.requires && !checkCondition(db, s, ch.requires, p)) return { ok: false, reason: 'Requirements not met' };
  if (ch.costTreasury && s.finance.treasury < ch.costTreasury) return { ok: false, reason: 'Needs ' + ch.costTreasury + ' talents' };
  if (ch.costTreasury) s.finance.treasury -= ch.costTreasury;
  // trait affinity: a Pope's personality colours outcomes
  const fx = structuredClone(ch.effects); const tags = ch.tags ?? [];
  if (tags.length && fx.fac) for (const t of tags) if (s.pope.traits.includes(t as any)) for (const k of Object.keys(fx.fac)) (fx.fac as any)[k] = Math.round((fx.fac as any)[k] * 1.3);
  applyEffects(db, s, fx, { region: p.region, power: p.power, character: p.character, note: e.title });
  s.pending.splice(i, 1); s.seen[e.id] = s.turn;
  if (e.chain) s.flags.push('chain:' + e.chain.id + ':' + e.chain.stage + ':' + ch.id);
  log(s, renderText(db, s, p, fx.chronicle ?? e.title + ' — ' + ch.label), e.kind === 'crisis' ? 'crisis' : 'decision', e.historicity);
  s.headlines.push(headline(s, renderText(db, s, p, e.title)));
  return { ok: true };
}
function delegateRoutine(db: ContentDB, s: GameState): void {
  if (!s.delegate) return; const official = s.delegateTo ? s.characters[s.delegateTo] : undefined;
  for (const p of [...s.pending]) { const e = db.events.find((x) => x.id === p.eventId)!; if (!e.routine) continue; const opts = e.choices.filter((c) => !c.costTreasury || c.costTreasury <= s.finance.treasury);
    const score = (c: Choice) => Object.values(c.effects.fac ?? {}).reduce((a, v) => a + (v as number), 0) + (c.effects.treasury ?? 0) / 10 * ((official?.abilities.admin ?? 5) / 5); const best = opts.sort((a, b) => score(b) - score(a))[0]; if (best) resolveEvent(db, s, p.uid, best.id); }
}

// =============== FACTIONS, FAILURE, SUCCESSION ===============
function updateFactions(db: ContentDB, s: GameState, lines: string[]): void {
  const pull: Record<FactionId, number> = { cardinals: (s.ind.canonicalOrder + s.ind.curiaEfficiency + s.ind.unity) / 3, clergy: (s.ind.clergyMorale + s.ind.seminaryCapacity + s.ind.religiousOrders) / 3, faithful: (s.ind.sacramentalLife + s.ind.charity + s.ind.publicTrust) / 3, powers: (s.ind.diplomacy + s.ind.legitimacy) / 2, mission: (s.ind.missionaryPresence + s.ind.missionaryEffectiveness + s.ind.localClergy) / 3, public: (s.ind.reputation + s.ind.safeguarding + s.ind.transparency + (100 - s.ind.corruption)) / 4 };
  for (const f of FACTIONS) { const st = s.factions[f]; st.satisfaction = clamp(st.satisfaction + 0.12 * (pull[f] - st.satisfaction) + (s.pope.factionRel[f] - 50) * 0.02); st.influence = clamp(st.influence + (st.satisfaction > 70 ? 0.5 : st.satisfaction < 30 ? 0.8 : -0.2));
    st.lowTurns = st.satisfaction < 15 ? st.lowTurns + 1 : 0; if (st.lowTurns === 3) { lines.push('The ' + f + ' are close to open revolt.'); s.flags.includes('revolt-risk:' + f) || s.flags.push('revolt-risk:' + f); } }
  // rivalries: dominance of one faction irritates its rivals
  const rivals: [FactionId, FactionId][] = [['cardinals', 'public'], ['powers', 'mission'], ['clergy', 'public']];
  for (const [a, b] of rivals) if (s.factions[a].influence > 75) s.factions[b].satisfaction = clamp(s.factions[b].satisfaction - 1);
}
function checkFailure(db: ContentDB, s: GameState): void {
  const w = s.failureWatch; const bump = (k: string, cond: boolean) => (w[k] = cond ? (w[k] ?? 0) + 1 : 0);
  bump('bankrupt', s.finance.debt > Math.max(300, (s.ind.creditworthiness / 100) * Math.max(200, s.ind.income * 3)) * 1.6);
  bump('schism', s.ind.unity < 8); bump('authority', s.ind.legitimacy < 6 && s.ind.approval < 10); bump('rebellion', FACTIONS.filter((f) => s.factions[f].satisfaction < 8).length >= 3); bump('breakdown', s.ind.curiaEfficiency < 5 && s.ind.adminCapacity < 5);
  const fatal: Record<string, string> = { bankrupt: 'Financial collapse', schism: 'Major schism', authority: 'Loss of Church authority', rebellion: 'Faction rebellion', breakdown: 'Severe institutional breakdown' };
  for (const [k, reason] of Object.entries(fatal)) if ((w[k] ?? 0) >= 4 && !s.gameOver) { s.gameOver = { reason, turn: s.turn }; log(s, 'The campaign ends: ' + reason, 'crisis'); }
  if (s.finance.treasury < 0) { s.ind.creditworthiness = clamp(s.ind.creditworthiness - 3); s.factions.clergy.satisfaction = clamp(s.factions.clergy.satisfaction - 2); }
}
export function popeDies(db: ContentDB, s: GameState, cause: 'death' | 'resignation' = 'death'): void {
  s.popes.push({ name: s.pope.regnalName, from: s.pope.electedYear, to: s.year, traits: s.pope.traits, legacy: Math.round(s.pope.reputation) });
  log(s, s.pope.regnalName + (cause === 'death' ? ' died' : ' resigned') + ' after ' + (s.year - s.pope.electedYear) + ' years', 'succession');
  beginConclave(db, s);
}
export function electionMechanism(year: number): string {
  if (year < 769) return 'Election by the clergy and people of Rome, with neighbouring bishops';
  if (year < 1059) return 'Election by the Roman clergy, often under lay pressure (Lateran Synod of 769 restricted eligibility)';
  if (year < 1179) return 'In nomine Domini (1059): cardinal bishops lead the election';
  if (year < 1274) return 'Licet de vitanda (1179): two-thirds of cardinals required';
  if (year < 1904) return 'Ubi periculum (1274): cardinals enclosed in conclave, two-thirds majority';
  if (year < 1970) return 'Commissum Nobis (1904): conclave, secular veto abolished';
  if (year < 2100) return 'Universi Dominici Gregis: cardinal electors under 80, two-thirds majority';
  return 'Interplanetary conclave: electors gathered in Rome, distant cardinals by licensed delegation (fictional future procedure)';
}
export function beginConclave(db: ContentDB, s: GameState): void {
  refreshCharacters(db, s);
  const electors = livingElectors(s).map((c) => c.id);
  const sc = db.conclaves.filter((c) => checkCondition(db, s, c.condition)); const scen = sc.length ? sc[Math.floor(rand(s) * sc.length)] : undefined;
  const papabili = Object.values(s.characters).filter((c) => c.alive && c.age >= 40 && c.age < 85 && (c.cardinal || c.role === 'presbyter' || c.role === 'bishop')).sort((a, b) => b.reputation + b.ambition - (a.reputation + a.ambition)).slice(0, 5).map((c) => c.id);
  while (papabili.length < 3) papabili.push(generateCleric(db, s, s.year < 1059 ? 'presbyter' : 'cardinal').id);
  s.conclave = { scenario: scen?.id, electors, candidates: papabili, rounds: [], mechanism: electionMechanism(s.year), lobbyUsed: false };
  s.pending = s.pending.filter((p) => db.events.find((e) => e.id === p.eventId)?.kind === 'chain');
}
/** The player may lobby once for a favoured candidate; it helps but never guarantees the result. */
export function lobbyConclave(s: GameState, candidateId: string): boolean { if (!s.conclave || s.conclave.lobbyUsed || !s.conclave.candidates.includes(candidateId)) return false; s.conclave.lobbyUsed = true; s.conclave.favoured = candidateId; return true; }
export function runConclave(db: ContentDB, s: GameState): string {
  const cv = s.conclave!; const scen = db.conclaves.find((c) => c.id === cv.scenario); const mod = scen?.modifiers ?? {};
  const electors = cv.electors.map((id) => s.characters[id]).filter(Boolean);
  const maxRounds = mod.rounds ?? 8; const needed = Math.ceil(electors.length * (s.year >= 1179 ? 2 / 3 : 0.5)) || 1;
  let winner: string | undefined; const lastPope = s.popes[s.popes.length - 1]; const legacyPull = lastPope ? (lastPope.legacy - 50) / 100 : 0;
  for (let round = 0; round < maxRounds && !winner; round++) {
    const tallies: Record<string, number> = {};
    for (const e of electors) { let best = cv.candidates[0], bestScore = -1e9;
      for (const cid of cv.candidates) { const c = s.characters[cid]; let sc = -Math.abs(c.theology - e.theology) * 3 - Math.abs(c.politics - e.politics) * 1.5 + c.reputation / 20 + (e.relationships[cid] ?? 0) / 20;
        sc += (mod.reformBias ?? 0) * c.theology + (mod.ageBias ?? 0) * (c.age - 65) / 10 + legacyPull * (c.theology * (lastPope && lastPope.traits.includes('reformer') ? 1 : -1));
        if (cv.favoured === cid) sc += 1.2 + e.loyalty / 100; if (mod.compromise && round > 3) sc -= Math.abs(c.theology) * 2;
        sc += (rand(s) - 0.5) * 2.5; if (sc > bestScore) { bestScore = sc; best = cid; } }
      tallies[best] = (tallies[best] ?? 0) + 1; }
    cv.rounds.push({ tallies }); const top = Object.entries(tallies).sort((a, b) => b[1] - a[1])[0]; if (top && top[1] >= needed) winner = top[0];
    if (!winner && round >= 2) { const low = Object.entries(tallies).sort((a, b) => a[1] - b[1]); const drop = cv.candidates.find((c) => !tallies[c]) ?? low[0]?.[0]; if (cv.candidates.length > 2 && drop) cv.candidates = cv.candidates.filter((c) => c !== drop); }
  }
  if (!winner) { // deadlock: compromise or outside candidate — the player can't fully control the outcome
    const outsider = (mod.outsiderChance ?? 0.3) > rand(s); winner = outsider ? generateCleric(db, s, 'bishop').id : cv.candidates[Math.floor(rand(s) * cv.candidates.length)];
    s.ind.unity = clamp(s.ind.unity - (mod.unityHit ?? 5)); log(s, 'Deadlocked election resolved by compromise', 'succession'); }
  cv.winner = winner; const w = s.characters[winner];
  const regnalPool = db.names.regnal ?? ['Gregory', 'Leo', 'Innocent', 'Clement', 'Benedict', 'Pius', 'John', 'Paul', 'Urban', 'Sixtus'];
  const base = regnalPool[Math.floor(rand(s) * regnalPool.length)]; const count = s.popes.filter((p) => p.name.startsWith(base)).length + 1 + (db.names.regnalStart ? Number((db.names.regnalStart as any)[base] ?? 0) : 0);
  const roman = (n: number) => { const m: [number, string][] = [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let r = ''; for (const [v, sy] of m) while (n >= v) { r += sy; n -= v; } return r; };
  const regnal = s.year < 533 ? w.name.split(' ')[0] : base + ' ' + roman(count + (s.year > 1900 ? 1 : 0));
  const traits = Array.from(new Set([...(w.traits.length ? w.traits : ['pragmatist' as const]), ...(rand(s) < 0.5 ? [(['reformer', 'traditionalist', 'diplomat', 'scholar', 'missionary', 'administrator', 'builder', 'spiritual'] as const)[Math.floor(rand(s) * 8)]] : [])])).slice(0, 3);
  s.pope = makePope(w.name, regnal, w.age, traits as any, s.year, w); w.alive = false; w.office = 'Bishop of Rome';
  if (mod.powerVeto) s.factions.powers.satisfaction = clamp(s.factions.powers.satisfaction + (cv.favoured === winner ? -5 : 5));
  log(s, w.name + ' elected as ' + regnal + ' (' + cv.mechanism + ')' + (scen ? ' — ' + scen.title : ''), 'succession', w.historicity);
  s.conclave = undefined; drawEvents(db, s); return regnal;
}

// =============== TURN ===============
export function advanceTurn(db: ContentDB, s: GameState): { ok: boolean; reason?: string; report?: GameState['reports'][number] } {
  if (s.gameOver) return { ok: false, reason: 'Campaign over' };
  if (s.conclave) return { ok: false, reason: 'A conclave is in progress' };
  delegateRoutine(db, s);
  const blocking = s.pending.filter((p) => db.events.find((e) => e.id === p.eventId)?.kind === 'crisis');
  if (blocking.length) return { ok: false, reason: 'Crises demand a decision first' };
  // unresolved non-crisis events simply lapse (with a mild cost) — no forced waiting
  for (const p of s.pending) { s.ind.curiaEfficiency = clamp(s.ind.curiaEfficiency - 0.5); } s.pending = [];
  const era = eraDef(db, s.era); const lines: string[] = []; s.headlines = [];
  s.turn++; s.year += era.turnYears; const newEra = eraFor(db, s.year);
  if (newEra !== s.era) { s.era = newEra; const ed = eraDef(db, newEra); lines.push('A new age begins: ' + ed.name + '.'); log(s, 'The ' + ed.name + ' begins', 'era', newEra === 'interplanetary' || newEra === 'galactic' ? 'fictional' : 'historical'); }
  // finances
  const inc = computeIncome(db, s); const exp = computeExpenses(db, s); const incT = Object.values(inc).reduce((a, b) => a + b, 0); const expT = Object.values(exp).reduce((a, b) => a + b, 0);
  const avail = s.finance.treasury + incT; const fundedShare = expT > 0 ? Math.max(0.25, Math.min(1, avail / expT)) : 1;
  s.finance.treasury += incT - expT; s.finance.lastIncome = inc; s.finance.lastExpense = exp; s.ind.income = Math.round(incT); s.ind.expenditure = Math.round(expT);
  s.finance.investments *= 1 + (rand(s) - 0.35) * 0.06 * era.turnYears / 2; // volatile returns, mean modestly positive, can lose
  if (s.finance.investments > 50 && rand(s) < 0.03 * (s.ind.corruption / 30)) { const loss = s.finance.investments * 0.3; s.finance.investments -= loss; s.ind.transparency = clamp(s.ind.transparency - 8); s.ind.publicTrust = clamp(s.ind.publicTrust - 5); lines.push('Financial scandal: ' + Math.round(loss) + ' talents lost on a corrupt investment.'); log(s, 'Investment scandal', 'finance'); }
  if (s.finance.treasury < 0 && s.finance.reserves > 0) { const t = Math.min(s.finance.reserves, -s.finance.treasury); s.finance.reserves -= t; s.finance.treasury += t; lines.push('Reserves drawn down to cover a deficit.'); }
  if (s.finance.treasury < 0) { const need = -s.finance.treasury; s.finance.debt += need * 1.1; s.finance.treasury = 0; s.finance.interestRate = Math.min(0.15, s.finance.interestRate + 0.005); s.ind.creditworthiness = clamp(s.ind.creditworthiness - 2); lines.push('Bankers covered a deficit of ' + Math.round(need) + ' talents with an emergency loan.'); }
  const share: Record<string, number> = {}; for (const c of SPEND) share[c] = exp[c] / Math.max(1, incT + 1) * fundedShare; share.missions = Math.min(0.4, share.missions);
  // policies, documents, councils
  progressPolicies(db, s, lines); progressCouncils(db, s, lines);
  // missions & map
  resolveMissions(db, s, fundedShare, lines);
  progressProjects(db, s, lines);
  evolvePowers(db, s, lines);
  // indicators (causal web + persistent modifiers from policies, Pope traits and difficulty)
  const mods = policyModifiers(db, s); for (const [k, v] of Object.entries(traitModifiers(s.pope))) mods[k] = (mods[k] ?? 0) + v;
  stepIndicators(s, share, mods);
  // clergy counts follow vocations, formation and population
  const yrs = era.turnYears; s.ind.priests = Math.max(0.01, s.ind.priests * (1 + ((s.ind.vocations - 45) / 2500 + (s.ind.seminaryCapacity - 50) / 5000) * yrs) + s.ind.catholicPopulation * 0.00002 * yrs * (s.ind.vocations / 50));
  s.ind.parishes = Math.max(0.01, s.ind.parishes + (s.ind.priests * 0.9 - s.ind.parishes) * 0.05);
  s.ind.bishops = Math.max(s.ind.dioceses, Math.round(s.ind.bishops + (s.ind.dioceses * 1.15 - s.ind.bishops) * 0.2));
  // scheduled consequences
  for (const se of s.scheduledEffects.filter((x) => x.dueTurn <= s.turn)) { applyEffects(db, s, se.effects, { region: se.region, power: se.power, character: se.character }); lines.push('Consequence: ' + se.note); }
  s.scheduledEffects = s.scheduledEffects.filter((x) => x.dueTurn > s.turn);
  updateFactions(db, s, lines); recomputeDerived(db, s);
  // milestones
  for (const m of db.milestones) if (!s.milestones.includes(m.id) && s.year >= m.year && s.year < m.year + 60 && (!m.condition || checkCondition(db, s, m.condition))) { s.milestones.push(m.id); if (m.effects) applyEffects(db, s, m.effects, { note: m.title }); log(s, m.title, 'milestone', m.historicity); lines.push('Milestone: ' + m.title); }
  // characters age; Pope ages and may die
  for (const c of Object.values(s.characters)) if (c.alive) c.age += yrs; refreshCharacters(db, s);
  s.pope.age += yrs; s.pope.health = clamp(s.pope.health - yrs * (s.pope.age > 70 ? 2.2 : 0.8) + (s.era === 'interplanetary' || s.era === 'galactic' ? yrs * 0.6 : 0));
  s.pope.reputation = clamp(s.pope.reputation + (s.ind.approval - 50) / 25);
  const mortality = DIFF[s.difficulty].death * yrs * (s.pope.age < 60 ? 0.01 : s.pope.age < 75 ? 0.03 : 0.07) * (1 + (60 - s.pope.health) / 100);
  checkFailure(db, s); checkAchievements(db, s);
  if (!s.gameOver && (rand(s) < mortality || s.pope.health <= 0 || s.pope.age > 98)) { lines.push(s.pope.regnalName + ' has died. The See of Peter is vacant.'); popeDies(db, s); }
  else if (!s.gameOver) drawEvents(db, s);
  const report = { turn: s.turn, year: s.year, lines, headlines: [...s.headlines], income: Math.round(incT), expenditure: Math.round(expT) }; s.reports.push(report); if (s.reports.length > 40) s.reports.shift();
  if (s.chronicle.length > 2000) s.chronicle.splice(0, s.chronicle.length - 2000);
  return { ok: true, report };
}

// =============== ACHIEVEMENTS & LEGACY ===============
/** Diminishing returns on wealth: a rich Church scores more, but hoarding cannot dominate the legacy. */
export const financialLegacy = (net: number) => (net >= 0 ? 300 * Math.log10(1 + net / 100) : -Math.min(1000, -net / 20));
const ACH: Record<string, (s: GameState) => boolean> = {
  'eternal-church': (s) => s.popes.length >= 20, 'great-evangelist': (s) => s.ind.regionalEvangelisation >= 25, peacemaker: (s) => s.chronicle.filter((c) => c.text.startsWith('Signed')).length >= 5,
  'great-builder': (s) => s.projects.filter((p) => p.status === 'complete').length >= 10, 'defender-of-faith': (s) => s.ind.religiousFreedom >= 75 && s.ind.persecution <= 20, 'educational-reformer': (s) => s.ind.education >= 80 && s.ind.universities >= 70,
  'missionary-pioneer': (s) => Object.values(s.regions).filter((r) => r.stage === 'diocese' || r.stage === 'province').length >= 15, 'financial-steward': (s) => s.finance.debt === 0 && s.finance.reserves >= 500, 'galactic-papacy': (s) => s.era === 'galactic' && Object.values(s.regions).some((r) => r.id.startsWith('x-exo') && r.stage !== 'none'),
  'first-martian-bishop': (s) => s.flags.includes('first-martian-bishop'), 'council-father': (s) => s.councils.filter((c) => c.result).length >= 3, 'clean-hands': (s) => s.ind.integrity >= 85 && s.ind.corruption <= 10,
};
export function checkAchievements(db: ContentDB, s: GameState): void { for (const a of db.achievements) if (!s.achievements.includes(a.id) && ACH[a.id]?.(s)) { s.achievements.push(a.id); log(s, 'Achievement: ' + a.name, 'milestone'); } }
export function legacyReport(db: ContentDB, s: GameState) {
  const regionsReached = Object.values(s.regions).filter((r) => r.stage !== 'none').length; const est = Object.values(s.regions).filter((r) => r.stage === 'diocese' || r.stage === 'province').length; const completed = s.projects.filter((p) => p.status === 'complete').length;
  const policies = Object.values(s.policies).reduce((a, p) => a + p.history.length, 0); const crises = s.chronicle.filter((c) => c.kind === 'crisis').length; const diplo = s.chronicle.filter((c) => c.kind === 'diplomacy').length;
  const score = Math.round(s.ind.catholicPopulation * 2 + est * 40 + regionsReached * 10 + completed * 30 + s.milestones.length * 15 + s.achievements.length * 100 + (s.ind.unity + s.ind.publicTrust + s.ind.integrity) * 2 + diplo * 10 + financialLegacy(s.finance.treasury + s.finance.investments + s.finance.reserves - s.finance.debt) - (s.gameOver ? 500 : 0) + s.popes.length * 5);
  return { reigns: s.popes.length + 1, achievements: s.achievements, milestones: s.milestones.length, catholicPopulation: s.ind.catholicPopulation, regionsReached, establishedChurches: est, institutions: completed, finances: { treasury: Math.round(s.finance.treasury), debt: Math.round(s.finance.debt), investments: Math.round(s.finance.investments) }, policiesChanged: policies, crises, diplomaticAchievements: diplo, failure: s.gameOver?.reason, score };
}

/** Start a campaign: builds state then deals the first decision cards. */
export function startCampaign(db: ContentDB, scenarioId: string, difficulty: import('./types').Difficulty, seed = 12345): GameState {
  const s = newGame(db, scenarioId, difficulty, seed); drawEvents(db, s); return s;
}
