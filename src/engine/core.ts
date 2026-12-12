import type { ContentDB, GameState, Effects, Condition, FactionId, EraId, RegionState, MethodId, Pope, Character, PopeTrait, Difficulty, SpendCategory, PendingEvent, EventDef, ChurchStage, DocumentType, PolicyArea } from './types';
import { INDICATORS, defaultIndicators, stepIndicators, clamp, INVERTED } from './indicators';

export const SAVE_VERSION = 1;
export const FACTIONS: FactionId[] = ['cardinals', 'clergy', 'faithful', 'powers', 'mission', 'public'];
export const SPEND: SpendCategory[] = ['administration', 'formation', 'missions', 'charity', 'education', 'healthcare', 'maintenance', 'diplomacy', 'research', 'communications'];
const DIFF: Record<Difficulty, { income: number; harm: number; crisis: number; death: number }> = { easy: { income: 1.25, harm: 0.7, crisis: 0.6, death: 0.8 }, normal: { income: 1, harm: 1, crisis: 1, death: 1 }, hard: { income: 0.82, harm: 1.3, crisis: 1.5, death: 1.15 } };

// ---------- RNG (deterministic, stored in state) ----------
export function rand(s: GameState): number { let t = (s.rng = (s.rng + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pick = <T,>(s: GameState, a: T[]): T => a[Math.floor(rand(s) * a.length)];
const uid = (s: GameState, p: string) => p + '-' + ++s.uidCounter;

// ---------- Eras ----------
export function eraFor(db: ContentDB, year: number): EraId { const e = db.eras.find((x) => year >= x.start && year < x.end); return (e ?? db.eras[db.eras.length - 1]).id; }
export const eraDef = (db: ContentDB, id: EraId) => db.eras.find((e) => e.id === id)!;
export function regionName(db: ContentDB, id: string, year: number): string { const r = db.regions.find((x) => x.id === id)!; let n = r.names[0].name; for (const x of r.names) if (year >= x.from) n = x.name; return n; }
function interp(points: { year: number }[], year: number, key: string): number { const p = points as any[]; if (year <= p[0].year) return p[0][key]; for (let i = 1; i < p.length; i++) if (year <= p[i].year) { const a = p[i - 1], b = p[i]; return a[key] + ((b[key] - a[key]) * (year - a.year)) / (b.year - a.year); } return p[p.length - 1][key]; }
export const regionAvailable = (db: ContentDB, id: string, year: number) => db.regions.find((r) => r.id === id)!.availableFrom <= year;

// ---------- Conditions ----------
export function checkCondition(db: ContentDB, s: GameState, c: Condition, ctx: { region?: string; power?: string } = {}): boolean {
  if (c.eras && !c.eras.includes(s.era)) return false;
  if (c.minYear != null && s.year < c.minYear) return false;
  if (c.maxYear != null && s.year > c.maxYear) return false;
  if (c.ind) for (const [k, [lo, hi]] of Object.entries(c.ind)) { const v = s.ind[k]; if (v == null || v < lo || v > hi) return false; }
  if (c.fac) for (const [k, r] of Object.entries(c.fac)) { const v = s.factions[k as FactionId].satisfaction; if (v < r![0] || v > r![1]) return false; }
  if (c.treasury && (s.finance.treasury < c.treasury[0] || s.finance.treasury > c.treasury[1])) return false;
  if (c.debtAbove != null && s.finance.debt <= c.debtAbove) return false;
  if (c.flags && !c.flags.every((f) => s.flags.includes(f))) return false;
  if (c.notFlags && c.notFlags.some((f) => s.flags.includes(f))) return false;
  if (c.policy) for (const [p, pos] of Object.entries(c.policy)) if (s.policies[p]?.position !== pos) return false;
  if (c.popeTraits && !c.popeTraits.some((t) => s.pope.traits.includes(t))) return false;
  if (c.needsPower && !ctx.power) return false;
  const needsRegion = c.regionStage || c.regionKind || c.regionGovBelow != null || c.regionFreedomBelow != null || c.regionCatholicsAbove != null || c.regionMethod;
  if (needsRegion) { if (!ctx.region) return false; const r = s.regions[ctx.region]; const def = db.regions.find((x) => x.id === ctx.region)!;
    if (c.regionStage && !c.regionStage.includes(r.stage)) return false; if (c.regionKind && !c.regionKind.includes(def.kind)) return false;
    if (c.regionGovBelow != null && r.govAttitude >= c.regionGovBelow) return false; if (c.regionFreedomBelow != null && r.religiousFreedom >= c.regionFreedomBelow) return false;
    if (c.regionCatholicsAbove != null && r.catholics / Math.max(0.001, r.population) * 100 <= c.regionCatholicsAbove) return false;
    if (c.regionMethod && (!r.strategy || !c.regionMethod.includes(r.strategy.method))) return false; }
  return true;
}

/** Money in authored content is written for a mid-sized Church; scale it to the Church's actual means so early and future eras stay coherent. */
export function econScale(s: GameState): number { return Math.min(3, Math.max(0.15, Math.sqrt(Math.max(0.001, s.ind.catholicPopulation)) / 6)); }

// ---------- Effects ----------
export function applyEffects(db: ContentDB, s: GameState, e: Effects, ctx: { region?: string; power?: string; character?: string; note?: string } = {}): void {
  const harm = DIFF[s.difficulty].harm;
  if (e.ind) for (const [k, v] of Object.entries(e.ind)) { if (!(k in s.ind)) continue; const bad = INVERTED.has(k) ? v > 0 : v < 0; s.ind[k] = clamp(s.ind[k] + (bad ? v * harm : v)); }
  if (e.fac) for (const [k, v] of Object.entries(e.fac)) { const f = s.factions[k as FactionId]; const d = (v as number) < 0 ? (v as number) * harm : (v as number); f.satisfaction = clamp(f.satisfaction + d); if (ctx.note) { f.memory.push({ turn: s.turn, note: ctx.note, delta: d }); if (f.memory.length > 30) f.memory.shift(); } }
  if (e.treasury) s.finance.treasury += e.treasury * econScale(s);
  if (e.debt) s.finance.debt = Math.max(0, s.finance.debt + e.debt);
  if (e.region && ctx.region) { const r = s.regions[ctx.region]; for (const [k, v] of Object.entries(e.region)) { if (k === 'catholics') r.catholics = Math.min(r.population, Math.max(0, r.catholics * (1 + (v as number) / 100))); else (r as any)[k] = clamp((r as any)[k] + (v as number)); } }
  if (e.power && ctx.power) { const p = s.powers[ctx.power]; if (p) { if (e.power.attitude) p.attitude = clamp(p.attitude + e.power.attitude); if (e.power.relation) p.relation = clamp(p.relation + e.power.relation); if (ctx.note) p.memory.push({ turn: s.turn, note: ctx.note, delta: e.power.relation ?? 0 }); } }
  if (e.character && ctx.character) { const c = s.characters[ctx.character]; if (c) { if (e.character.loyalty) c.loyalty = clamp(c.loyalty + e.character.loyalty); if (e.character.reputation) c.reputation = clamp(c.reputation + e.character.reputation); c.memory.push({ turn: s.turn, tag: ctx.note ?? 'decision', sentiment: e.character.loyalty ?? 0 }); } }
  for (const f of e.setFlags ?? []) if (!s.flags.includes(f)) s.flags.push(f);
  for (const f of e.clearFlags ?? []) s.flags = s.flags.filter((x) => x !== f);
  for (const d of e.delayed ?? []) s.scheduledEffects.push({ dueTurn: s.turn + d.turns, effects: d.effects, note: d.note ?? ctx.note ?? 'consequence', region: ctx.region, power: ctx.power, character: ctx.character });
  for (const n of e.next ?? []) s.scheduledEvents.push({ dueTurn: s.turn + n.turns, eventId: n.event, region: ctx.region, power: ctx.power, character: ctx.character });
}

// ---------- Characters ----------
function makeCharFromDef(def: ContentDB['characters'][number], year: number): Character {
  return { id: def.id, defId: def.id, name: def.name, age: Math.max(18, year - def.born), role: def.role, region: def.region, traits: def.traits, theology: def.theology, politics: def.politics, abilities: { ...def.abilities }, loyalty: 55, ambition: 40 + (def.papabile ? 25 : 0), reputation: 55, faction: def.faction, cardinal: def.role === 'cardinal', alive: true, memory: [], relationships: {}, generated: false, historicity: def.historicity };
}
const TRAITS: PopeTrait[] = ['reformer', 'traditionalist', 'diplomat', 'scholar', 'missionary', 'administrator', 'builder', 'strategist', 'spiritual', 'preacher', 'conservative', 'pragmatist', 'visionary'];
export function generateCleric(db: ContentDB, s: GameState, role: Character['role'], region?: string): Character {
  const regs = Object.keys(s.regions).filter((r) => s.regions[r].stage !== 'none');
  const reg = region ?? (regs.length ? pick(s, regs) : 'italia');
  const kind = db.regions.find((r) => r.id === reg)?.kind ?? 'earth';
  const pool = db.names[kind === 'earth' ? (db.names[reg] ? reg : 'default') : 'future'] ?? db.names.default;
  const first = pick(s, pool); const second = pick(s, db.names.surnames ?? ['']);
  const name = (s.era === 'apostolic' || s.era === 'imperial' ? first + ' of ' + regionName(db, reg, s.year) : first + ' ' + second).trim();
  const c: Character = { id: uid(s, 'gen'), name, age: 45 + Math.floor(rand(s) * 25), role, region: reg, traits: [pick(s, TRAITS)], theology: Math.round((rand(s) * 2 - 1) * 100) / 100, politics: Math.round((rand(s) * 2 - 1) * 100) / 100,
    abilities: { admin: 3 + Math.floor(rand(s) * 6), diplomacy: 3 + Math.floor(rand(s) * 6), leadership: 3 + Math.floor(rand(s) * 6), learning: 3 + Math.floor(rand(s) * 6) }, loyalty: 50, ambition: 30 + Math.floor(rand(s) * 50), reputation: 45, faction: pick(s, ['cardinals', 'clergy', 'mission'] as FactionId[]), cardinal: role === 'cardinal', alive: true, memory: [], relationships: {}, generated: true, historicity: s.year > 2026 ? 'fictional' : 'alternate' };
  s.characters[c.id] = c; return c;
}
export function refreshCharacters(db: ContentDB, s: GameState): void {
  for (const d of db.characters) if (!s.characters[d.id] && s.year >= d.born + 25 && s.year <= (d.died ?? d.born + 85) - 1 && regionAvailable(db, d.region, s.year)) s.characters[d.id] = makeCharFromDef(d, s.year);
  for (const c of Object.values(s.characters)) { if (!c.alive) continue; const def = c.defId ? db.characters.find((d) => d.id === c.defId) : undefined; if ((def?.died && s.year >= def.died) || c.age > 92) { c.alive = false; c.office = undefined; } }
  const minElectors = s.era === 'apostolic' ? 6 : s.era === 'imperial' ? 8 : 12;
  const electors = Object.values(s.characters).filter((c) => c.alive && (c.cardinal || c.role === 'presbyter'));
  for (let i = electors.length; i < minElectors; i++) generateCleric(db, s, s.year < 1059 ? 'presbyter' : 'cardinal');
}
export const livingElectors = (s: GameState) => Object.values(s.characters).filter((c) => c.alive && (c.cardinal || c.role === 'presbyter') && c.age < (s.year >= 1970 ? 80 : 200));
export function appointCardinal(s: GameState, charId: string): boolean { const c = s.characters[charId]; if (!c || !c.alive || c.cardinal) return false; c.cardinal = true; c.loyalty = clamp(c.loyalty + 20); s.factions.cardinals.satisfaction = clamp(s.factions.cardinals.satisfaction + (c.faction === 'cardinals' ? 3 : -2)); s.chronicle.push({ turn: s.turn, year: s.year, pope: s.pope.regnalName, text: c.name + ' created a cardinal', kind: 'decision', historicity: 'alternate' }); return true; }
export function appointOffice(s: GameState, charId: string, office: string): boolean { const c = s.characters[charId]; if (!c?.alive) return false; for (const o of Object.values(s.characters)) if (o.office === office) o.office = undefined; c.office = office; c.loyalty = clamp(c.loyalty + 10); s.ind.curiaEfficiency = clamp(s.ind.curiaEfficiency + (c.abilities.admin - 5) * 1.5); return true; }

// ---------- Pope ----------
export function makePope(name: string, regnal: string, age: number, traits: PopeTrait[], year: number, src?: Partial<Character>): Pope {
  const ab = src?.abilities ?? { admin: 5, diplomacy: 5, leadership: 6, learning: 5 };
  const rel = {} as Record<FactionId, number>; for (const f of FACTIONS) rel[f] = 50;
  for (const t of traits) { if (t === 'missionary') rel.mission += 15; if (t === 'diplomat') rel.powers += 15; if (t === 'traditionalist' || t === 'conservative') { rel.cardinals += 10; rel.public -= 5; } if (t === 'reformer') { rel.public += 10; rel.cardinals -= 10; } if (t === 'spiritual' || t === 'preacher') rel.faithful += 12; if (t === 'scholar') rel.clergy += 8; if (t === 'administrator') rel.cardinals += 5; }
  return { id: 'pope-' + year + '-' + regnal.replace(/\W/g, ''), name, regnalName: regnal, age, health: 80 - Math.max(0, age - 60), traits, theology: src?.theology ?? 0, politics: src?.politics ?? 0, abilities: { ...ab }, electedYear: year, reputation: 50, achievements: [], factionRel: rel };
}
/** Trait effects: persistent target modifiers and per-event-choice biases. Traits genuinely change play. */
export function traitModifiers(p: Pope): Record<string, number> {
  const m: Record<string, number> = {}; const add = (k: string, v: number) => (m[k] = (m[k] ?? 0) + v);
  for (const t of p.traits) switch (t) {
    case 'reformer': add('integrity', 4); add('transparency', 4); add('unity', -2); break;
    case 'traditionalist': add('liturgicalVitality', 4); add('doctrinalClarity', 3); add('ecumenism', -2); break;
    case 'diplomat': add('diplomacy', 6); add('legitimacy', 3); break;
    case 'scholar': add('scholarship', 6); add('universities', 3); break;
    case 'missionary': add('missionaryEffectiveness', 5); add('missionaryVocations', 4); break;
    case 'administrator': add('curiaEfficiency', 6); add('corruption', -3); break;
    case 'builder': add('patronage', 6); add('devotionalLife', 2); break;
    case 'strategist': add('influence', 5); add('legitimacy', 2); break;
    case 'spiritual': add('devotionalLife', 5); add('vocations', 3); break;
    case 'preacher': add('mediaReach', 4); add('conversionRate', 4); break;
    case 'conservative': add('canonicalOrder', 4); add('youthEngagement', -2); break;
    case 'pragmatist': add('adminCapacity', 3); add('unity', 2); break;
    case 'visionary': add('science', 4); add('inculturation', 3); add('cohesion', 3); break;
  }
  return m;
}

// ---------- New game ----------
export function newGame(db: ContentDB, scenarioId: string, difficulty: Difficulty, seed = 12345): GameState {
  const sc = db.scenarios.find((x) => x.id === scenarioId); if (!sc) throw new Error('Unknown scenario ' + scenarioId);
  const ind = { ...defaultIndicators(), ...sc.indicators };
  const factions = {} as GameState['factions']; for (const f of FACTIONS) factions[f] = { satisfaction: sc.factions[f], influence: 50, memory: [], lowTurns: 0 };
  const s: GameState = { version: SAVE_VERSION, seed, rng: seed, turn: 0, year: sc.year, era: eraFor(db, sc.year), difficulty, scenario: sc.id, pope: makePope(sc.popeName, sc.popeName, sc.popeAge, sc.popeTraits, sc.year), popes: [], ind, factions, regions: {}, characters: {}, powers: {}, policies: {}, projects: [],
    finance: { treasury: sc.treasury, debt: sc.debt, investments: 0, reserves: 0, priorities: Object.fromEntries(SPEND.map((k) => [k, 1])) as any, lastIncome: {}, lastExpense: {}, interestRate: 0.05 },
    pending: [], seen: {}, seenCount: {}, scheduledEffects: [], scheduledEvents: [], flags: [...sc.flags], chronicle: [], milestones: [], achievements: [], documents: [], councils: [], reports: [], headlines: [], delegate: false, settings: { sound: true, haptics: true }, uidCounter: 0, failureWatch: {} };
  for (const r of db.regions) s.regions[r.id] = initRegion(db, r.id, sc.year);
  for (const p of db.policies) s.policies[p.id] = { position: sc.policies?.[p.id] ?? p.default, turnsLeft: 0, since: 0, setByPope: 'inherited', history: [] };
  syncPowers(db, s); refreshCharacters(db, s); recomputeDerived(db, s);
  // Calibrate clergy counts to the scenario's Catholic population if scenario didn't specify.
  if (!sc.indicators.priests) s.ind.priests = Math.max(0.05, s.ind.catholicPopulation * 0.9);
  if (!sc.indicators.bishops) s.ind.bishops = Math.max(12, Math.round(s.ind.dioceses * 1.1));
  if (!sc.indicators.parishes) s.ind.parishes = Math.max(0.05, s.ind.catholicPopulation * 0.0012);
  s.chronicle.push({ turn: 0, year: sc.year, pope: s.pope.regnalName, text: 'Campaign begins: ' + sc.name + '. ' + sc.desc, kind: 'era', historicity: sc.historicity });

  return s;
}
function initRegion(db: ContentDB, id: string, year: number): RegionState {
  const d = db.regions.find((r) => r.id === id)!; const pop = interp(d.pop, year, 'millions'); const pct = d.startCatholicPct?.length ? interp(d.startCatholicPct, year, 'pct') : 0; const avail = d.availableFrom <= year;
  const catholics = avail ? (pop * pct) / 100 : 0;
  const stage: ChurchStage = !avail || pct <= 0 ? 'none' : pct > 25 ? 'province' : pct > 6 ? 'diocese' : pct > 2 ? 'vicariate' : pct > 0.6 ? 'prefecture' : 'mission';
  const dioc = stage === 'province' ? Math.max(4, Math.round(catholics * 0.6)) : stage === 'diocese' ? Math.max(1, Math.round(catholics * 0.4)) : 0;
  return { id, population: pop, catholics, participation: 55, clergy: catholics * 0.8, dioceses: dioc, stage, missionaryPresence: stage === 'none' ? 0 : 20, religiousFreedom: d.baseFreedom, govAttitude: d.baseGov, education: 20, charity: 20, rapport: 30, publicOpinion: 50, institutions: [], history: [], stageProgress: 0 };
}
export function syncPowers(db: ContentDB, s: GameState): void {
  for (const p of db.powers) { const active = s.year >= p.from && s.year < p.to; if (active && !s.powers[p.id]) s.powers[p.id] = { id: p.id, attitude: p.attitude, relation: p.attitude, freedom: p.freedom, leader: p.leaderTitle, agreements: [], memory: [], envoy: false }; if (!active && s.powers[p.id]) delete s.powers[p.id]; }
  // Powers shape the religious freedom and government attitude of the regions they hold
  for (const p of db.powers) { const ps = s.powers[p.id]; if (!ps) continue; for (const rid of p.regions) { const r = s.regions[rid]; if (!r) continue; r.govAttitude = clamp(r.govAttitude + 0.25 * (ps.attitude - r.govAttitude)); r.religiousFreedom = clamp(r.religiousFreedom + 0.25 * (ps.freedom - r.religiousFreedom)); } }
}
export function recomputeDerived(db: ContentDB, s: GameState): void {
  let cath = 0, pop = 0, dioc = 0, comm = 0, off = 0;
  for (const r of Object.values(s.regions)) { if (!regionAvailable(db, r.id, s.year)) continue; cath += r.catholics; pop += r.population; dioc += r.dioceses; if (r.stage !== 'none') comm++; if (r.id.startsWith('x-')) off += r.catholics; }
  s.ind.catholicPopulation = Math.round(cath * 1000) / 1000; s.ind.dioceses = dioc; s.ind.newCommunities = comm; s.ind.regionalEvangelisation = pop ? Math.round((cath / pop) * 10000) / 100 : 0; s.ind.offWorld = Math.round(off * 1000) / 1000;
  s.ind.treasury = Math.round(s.finance.treasury); s.ind.debt = Math.round(s.finance.debt); s.ind.investments = Math.round(s.finance.investments); s.ind.reserves = Math.round(s.finance.reserves);
  s.ind.projectCommitments = Math.round(s.projects.filter((p) => p.status === 'active').reduce((a, p) => { const d = db.projects.find((x) => x.id === p.defId)!; return a + Math.max(0, d.cost - p.funded); }, 0));
}
export { INDICATORS };
