// Pontifex 1.5.0: the College of Cardinals. The cardinals a Pope creates shape the conclave that elects his successor.
// Included in the Full Game Unlock. British English.
// Sources: Code of Canon Law, canons 349–359 (cardinals) and 349, 351; Universi Dominici Gregis (1996) on the election of the Roman Pontiff.
import type { PapalState, RegionId } from './types';

export type LeaningId = 'pastor' | 'diplomat' | 'reformer' | 'scholar' | 'missionary' | 'steward';
export const LEANING_IDS: LeaningId[] = ['pastor', 'diplomat', 'reformer', 'scholar', 'missionary', 'steward'];
export const LEANINGS: Record<LeaningId, { label: string; desc: string }> = {
  pastor: { label: 'Pastor', desc: 'Close to ordinary families and parishes.' },
  diplomat: { label: 'Diplomat', desc: 'Skilled in relations with governments.' },
  reformer: { label: 'Reformer', desc: 'Keen to renew the Church’s structures.' },
  scholar: { label: 'Scholar', desc: 'A careful guardian of doctrine and tradition.' },
  missionary: { label: 'Missionary', desc: 'Focused on the Church in mission lands.' },
  steward: { label: 'Steward', desc: 'Careful with the Church’s finances and order.' },
};

export interface CollegeCardinal {
  id: string; name: string; see: string; origin: RegionId; leaning: LeaningId;
  /** Loyalty to the reigning Pope and his line, 0–100. */
  loyalty: number; age: number;
  /** Index of the pontificate that created him (s.popes.length at the time); -1 for cardinals inherited at the start. */
  by: number;
  created: number;
}
export interface College {
  members: CollegeCardinal[];
  nextId: number;
  /** Turn of the last consistory held by the player. */
  lastConsistory?: number;
  /** Consistories held by the player across the dynasty. */
  consistories: number;
  /** Cardinals created by the player across the dynasty. */
  created: number;
}
export interface Ballot { round: number; votes: Record<string, number> }
export interface ConclaveOutcome {
  electors: number; needed: number;
  candidates: { id: string; name: string; origin: RegionId; trait: LeaningId; age: number; leaning: LeaningId; loyalty: number; by: number; votes: number }[];
  ballots: Ballot[];
  winner: string;
  /** Share of electors created by the Pope whose reign has just ended, 0–1. */
  appointedShare: number;
}

export const COLLEGE_SIZE = 12;
export const CONSISTORY_EVERY = 12;
export const CONSISTORY_PICKS = 3;
export const CONSISTORY_INFLUENCE = 4;
export const ELECTOR_AGE_LIMIT = 80;

const FIRST = ['Matteo', 'Kwame', 'Luis', 'Jan', 'Joseph', 'Antonio', 'Emmanuel', 'Peter', 'Miguel', 'Francis', 'Charles', 'Pietro', 'Tomas', 'Gabriel', 'Stephen', 'Paulo'];
const LAST = ['Rossi', 'Mensah', 'Ortega', 'Nowak', 'Tagle-Cruz', 'Bianchi', 'Okafor', 'Walsh', 'Silva', 'Nguyen', 'Kowalski', 'Fernández', 'Dubois', 'Kim'];
const SEES: Record<RegionId, string[]> = {
  europe: ['Milan', 'Lisbon', 'Kraków', 'Lyon', 'Cologne', 'Madrid'],
  latam: ['São Paulo', 'Lima', 'Bogotá', 'Buenos Aires'],
  africa: ['Lagos', 'Kinshasa', 'Nairobi', 'Accra'],
  asia: ['Manila', 'Osaka', 'Mumbai', 'Seoul'],
  namerica: ['Boston', 'Chicago', 'Toronto', 'Los Angeles'],
  mideast: ['Beirut', 'Baghdad', 'Jerusalem'],
};
const REGIONS: RegionId[] = ['europe', 'latam', 'africa', 'asia', 'namerica', 'mideast'];

/** Small deterministic generator that never touches the game's own random state. */
function gen(seed: number) { let x = (seed | 0) || 1; return () => { x ^= x << 13; x |= 0; x ^= x >>> 17; x ^= x << 5; x |= 0; return ((x >>> 0) % 100000) / 100000; }; }
function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h | 0; }

function makeCardinal(c: College, r: () => number, leaning: LeaningId, by: number, turn: number, loyalty: number): CollegeCardinal {
  const origin = REGIONS[Math.floor(r() * REGIONS.length)];
  const sees = SEES[origin];
  const used = new Set(c.members.map((m) => m.name));
  let name = '';
  for (let i = 0; i < 40 && (!name || used.has(name)); i++) name = 'Cardinal ' + FIRST[Math.floor(r() * FIRST.length)] + ' ' + LAST[Math.floor(r() * LAST.length)];
  if (used.has(name)) name += ' ' + (c.nextId + 1);
  const card: CollegeCardinal = { id: 'c' + c.nextId++, name, see: sees[Math.floor(r() * sees.length)], origin, leaning, loyalty, age: 58 + Math.floor(r() * 20), by, created: turn };
  c.members.push(card);
  return card;
}

/** Creates the starting college for a save that has none (new games and saves from earlier versions). */
export function ensureCollege(s: PapalState): College {
  if (s.college && Array.isArray(s.college.members)) return s.college;
  const c: College = { members: [], nextId: 1, consistories: 0, created: 0 };
  const r = gen(hash(s.pope.name + ':' + s.startYear + ':' + s.turn));
  for (let i = 0; i < COLLEGE_SIZE; i++) {
    const leaning = LEANING_IDS[i % LEANING_IDS.length];
    makeCardinal(c, r, leaning, -1, s.turn, 35 + Math.floor(r() * 30));
  }
  s.college = c;
  return c;
}

export const electors = (c: College) => c.members.filter((m) => m.age < ELECTOR_AGE_LIMIT);

export function leaningCounts(s: PapalState): Record<LeaningId, number> {
  const c = ensureCollege(s);
  const out = Object.fromEntries(LEANING_IDS.map((l) => [l, 0])) as Record<LeaningId, number>;
  for (const m of electors(c)) out[m.leaning]++;
  return out;
}

export function leadingLeaning(s: PapalState): LeaningId {
  const counts = leaningCounts(s);
  return LEANING_IDS.slice().sort((a, b) => counts[b] - counts[a])[0];
}

export function consistoryWait(s: PapalState): number {
  const c = ensureCollege(s);
  return c.lastConsistory === undefined ? 0 : Math.max(0, CONSISTORY_EVERY - (s.turn - c.lastConsistory));
}

/** Three bishops the Pope may create as cardinals at the next consistory. Stable for a given turn. */
export function consistoryCandidates(s: PapalState): { key: number; name: string; see: string; origin: RegionId; leaning: LeaningId; age: number }[] {
  const c = ensureCollege(s);
  const r = gen(hash('consistory:' + s.turn + ':' + c.nextId + ':' + s.popes.length));
  const used = new Set(c.members.map((m) => m.name));
  const out = [];
  const offset = Math.floor(r() * LEANING_IDS.length);
  for (let i = 0; i < CONSISTORY_PICKS; i++) {
    const origin = REGIONS[Math.floor(r() * REGIONS.length)];
    const sees = SEES[origin];
    let name = '';
    for (let k = 0; k < 40 && (!name || used.has(name)); k++) name = FIRST[Math.floor(r() * FIRST.length)] + ' ' + LAST[Math.floor(r() * LAST.length)];
    used.add('Cardinal ' + name);
    out.push({ key: i, name, see: sees[Math.floor(r() * sees.length)], origin, leaning: LEANING_IDS[(offset + i * 2 + (i === 2 ? 1 : 0)) % LEANING_IDS.length], age: 55 + Math.floor(r() * 18) });
  }
  // Guarantee distinct leanings among the three.
  const seen = new Set<LeaningId>();
  for (const o of out) { while (seen.has(o.leaning)) o.leaning = LEANING_IDS[(LEANING_IDS.indexOf(o.leaning) + 1) % LEANING_IDS.length]; seen.add(o.leaning); }
  return out;
}

export function consistoryStatus(s: PapalState, fullUnlock: boolean): string | null {
  if (!fullUnlock) return 'The College of Cardinals is included in the Full Game Unlock.';
  if (s.ended) return 'The see is vacant.';
  const wait = consistoryWait(s);
  if (wait > 0) return 'The next consistory can be held in ' + wait + ' month' + (wait === 1 ? '' : 's') + '.';
  if (s.influence < CONSISTORY_INFLUENCE) return 'Needs ' + CONSISTORY_INFLUENCE + ' Influence.';
  return null;
}

/** Holds a consistory and creates one new cardinal from the three proposed bishops. */
export function holdConsistory(s: PapalState, key: number, fullUnlock: boolean): string | null {
  const err = consistoryStatus(s, fullUnlock);
  if (err) return err;
  const pick = consistoryCandidates(s).find((x) => x.key === key);
  if (!pick) return 'Choose one of the bishops proposed.';
  const c = ensureCollege(s);
  // Keep the college at its size: the oldest cardinal retires from the active college.
  while (c.members.length >= COLLEGE_SIZE) {
    let oldest = 0;
    c.members.forEach((m, i) => { if (m.age > c.members[oldest].age) oldest = i; });
    c.members.splice(oldest, 1);
  }
  const loyalty = Math.round(55 + s.kpi.unity * 0.3);
  c.members.push({ id: 'c' + c.nextId++, name: 'Cardinal ' + pick.name, see: pick.see, origin: pick.origin, leaning: pick.leaning, loyalty: Math.max(40, Math.min(90, loyalty)), age: pick.age, by: s.popes.length, created: s.turn });
  c.lastConsistory = s.turn;
  c.consistories++;
  c.created++;
  s.influence = Math.round((s.influence - CONSISTORY_INFLUENCE) * 10) / 10;
  s.log.unshift('Consistory: ' + 'Cardinal ' + pick.name + ' of ' + pick.see + ' created (' + LEANINGS[pick.leaning].label + ').');
  s.log = s.log.slice(0, 60);
  return null;
}

/** Monthly: cardinals grow older; those who share the Pope's outlook grow closer to him, others drift if the Curia is unsettled. */
export function tickCollege(s: PapalState, lines: string[]) {
  if (!s.college) return;
  const c = s.college;
  const trait = s.pope.trait as LeaningId;
  for (const m of c.members) {
    if (m.leaning === trait) m.loyalty = Math.min(100, m.loyalty + 1);
    else if (s.kpi.unity < 45) m.loyalty = Math.max(0, m.loyalty - 1);
    else if (s.kpi.unity >= 65) m.loyalty = Math.min(100, m.loyalty + 0.5);
    m.loyalty = Math.round(m.loyalty * 10) / 10;
  }
  if (s.turn % 12 === 0) {
    for (const m of c.members) m.age++;
    const retired = c.members.filter((m) => m.age >= 80 && m.age - 1 < 80);
    for (const m of retired) lines.push(m.name + ' has turned 80 and no longer votes in a conclave.');
  }
}

/**
 * Simulates the conclave. Each elector votes for the papabile closest to his own leaning, favouring
 * loyal cardinals and those created by the late Pope. Only a two-thirds majority elects.
 */
export function runConclave(s: PapalState): ConclaveOutcome {
  const c = ensureCollege(s);
  let pool = electors(c);
  if (pool.length < 3) pool = c.members.slice();
  const reign = s.popes.length;
  const weight = (m: CollegeCardinal) => m.loyalty + (m.by === reign ? 15 : 0) + (m.age >= 64 && m.age <= 77 ? 5 : 0);
  const leanCount = (l: LeaningId) => pool.filter((m) => m.leaning === l).length;
  const ranked = pool.slice().sort((a, b) => (weight(b) + leanCount(b.leaning) * 6) - (weight(a) + leanCount(a.leaning) * 6) || a.id.localeCompare(b.id));
  const papabili: CollegeCardinal[] = [];
  for (const m of ranked) { if (papabili.length < 3 && !papabili.some((p) => p.leaning === m.leaning)) papabili.push(m); }
  for (const m of ranked) { if (papabili.length < 3 && !papabili.includes(m)) papabili.push(m); }
  const n = pool.length;
  const needed = Math.ceil((n * 2) / 3);
  const r = gen(hash('conclave:' + s.turn + ':' + reign + ':' + c.nextId));
  const ballots: Ballot[] = [];
  let active = papabili.slice();
  let winner: CollegeCardinal | null = null;
  let leader: CollegeCardinal | null = null;
  for (let round = 1; round <= 12 && !winner; round++) {
    const votes: Record<string, number> = Object.fromEntries(active.map((p) => [p.id, 0]));
    for (const e of pool) {
      let best = active[0], bs = -1e9;
      for (const p of active) {
        let sc = p.leaning === e.leaning ? 40 : 0;
        sc += p.loyalty * 0.25 + (p.by === reign ? 6 : 0);
        // Loyal electors lean towards continuity with the late Pope's outlook.
        if (p.leaning === s.pope.trait) sc += e.loyalty * 0.15;
        if (p.id === e.id) sc += 8;
        // Later ballots narrow the choice; cardinals gradually rally behind the leading candidates.
        if (leader && round > 2 && p.id === leader.id) sc += Math.min(4, round - 2) * 8;
        sc += r() * 6;
        if (sc > bs) { bs = sc; best = p; }
      }
      votes[best.id]++;
    }
    ballots.push({ round, votes });
    const top = active.slice().sort((a, b) => votes[b.id] - votes[a.id] || weight(b) - weight(a));
    leader = top[0];
    if (votes[top[0].id] >= needed) winner = top[0];
    else if (round >= 3 && active.length > 2) active = top.slice(0, 2);
  }
  if (!winner && leader) {
    // Final ballot between the two leading cardinals: the college reaches the required two thirds.
    const prev = ballots[ballots.length - 1].votes;
    const finalTwo = papabili.slice().sort((a, b) => (prev[b.id] ?? 0) - (prev[a.id] ?? 0) || weight(b) - weight(a)).slice(0, 2);
    const chosen = finalTwo[0];
    const solid = pool.filter((e) => e.leaning === chosen.leaning).length;
    const count = Math.min(n, Math.max(needed, solid));
    const votes: Record<string, number> = { [chosen.id]: count };
    if (finalTwo[1]) votes[finalTwo[1].id] = n - count;
    else votes[chosen.id] = n;
    ballots.push({ round: ballots.length + 1, votes });
    winner = chosen;
  }
  if (!winner) winner = papabili[0];
  const last = ballots[ballots.length - 1].votes;
  return {
    electors: n, needed, ballots, winner: winner.id,
    candidates: papabili.map((p) => ({ id: p.id, name: p.name, origin: p.origin, trait: p.leaning, age: p.age, leaning: p.leaning, loyalty: p.loyalty, by: p.by, votes: last[p.id] ?? 0 })),
    appointedShare: n ? pool.filter((m) => m.by === reign).length / n : 0,
  };
}

/** Legacy points from the college: loyal cardinals and a college shaped by this Pope carry his work forward. */
export function collegeLegacy(s: PapalState): number {
  if (!s.college) return 0;
  const pool = electors(s.college);
  if (!pool.length) return 0;
  const avg = pool.reduce((a, m) => a + m.loyalty, 0) / pool.length;
  const own = pool.filter((m) => m.by === s.popes.length).length;
  return Math.round(Math.max(0, avg - 40) / 10) + Math.min(4, own);
}

export function conclaveEpilogue(s: PapalState): string {
  if (!s.college) return '';
  const o = runConclave(s);
  const w = o.candidates.find((x) => x.id === o.winner)!;
  return ' In the conclave, ' + w.name + ' (' + LEANINGS[w.leaning].label + ') received ' + w.votes + ' of ' + o.electors + ' votes.';
}

/** Called after a successor is elected: the new Pope leaves the college, which then judges him on his own merits. */
export function afterSuccession(s: PapalState, electedName: string) {
  if (!s.college) return;
  const c = s.college;
  const elected = c.members.find((m) => m.name === electedName);
  c.members = c.members.filter((m) => m.name !== electedName);
  const r = gen(hash('fill:' + s.turn + ':' + c.nextId));
  while (electors(c).length < 8 && c.members.length >= COLLEGE_SIZE - 1) {
    const old = c.members.filter((m) => m.age >= ELECTOR_AGE_LIMIT).sort((a, b) => b.age - a.age)[0];
    if (!old) break;
    c.members.splice(c.members.indexOf(old), 1);
  }
  while (electors(c).length < 8 && c.members.length < COLLEGE_SIZE) makeCardinal(c, r, LEANING_IDS[Math.floor(r() * 6)], -1, s.turn, 40 + Math.floor(r() * 20));
  if (elected) {
    // The predecessor's relationship with the college carries into the new pontificate.
    const voters = electors(c);
    const avg = voters.length ? voters.reduce((a, m) => a + m.loyalty, 0) / voters.length : 50;
    const concord = (avg + elected.loyalty) / 2;
    const unity = concord >= 75 ? 4 : concord >= 60 ? 2 : concord >= 40 ? 0 : -3;
    const same = voters.filter((m) => m.leaning === elected.leaning).length;
    const continuity = elected.leaning === s.popes[s.popes.length - 1]?.trait;
    s.kpi.unity = Math.max(0, Math.min(100, Math.round((s.kpi.unity + unity) * 10) / 10));
    if (continuity) s.kpi.stability = Math.max(0, Math.min(100, Math.round((s.kpi.stability + Math.min(3, same)) * 10) / 10));
    s.log.unshift('The college ' + (unity > 0 ? 'gives the new Pope a united beginning.' : unity < 0 ? 'begins the new pontificate divided.' : 'awaits the direction of the new Pope.'));
    s.log = s.log.slice(0, 60);
  }
  for (const m of c.members) m.loyalty = Math.round(((m.loyalty + 50) / 2) * 10) / 10;
  c.lastConsistory = undefined;
}

export const COLLEGE_ACHIEVEMENTS = [
  { id: 'pontifex_consistory', title: 'Princes of the Church', points: 10,
    before: 'Hold a consistory and create a cardinal.',
    after: 'You held a consistory and created a cardinal.' },
  { id: 'pontifex_college_shaped', title: 'Shaping the Succession', points: 15,
    before: 'Create four cardinals across your dynasty.',
    after: 'You created four cardinals and shaped the college.' },
];
