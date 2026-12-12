import type { ContentDB, GameState } from './types';
import { ACHIEVEMENTS, achievementProgress, type AchievementSpec } from './achievements';

// ---------- Open loops: upcoming countdowns shown on the HUD ----------
export interface Countdown { id: string; label: string; turns: number; kind: 'jubilee' | 'era' | 'council' | 'project' | 'policy' | 'story' | 'danger' | 'conclave'; }
export function countdowns(db: ContentDB, s: GameState): Countdown[] {
  const era = db.eras.find((e) => e.id === s.era)!; const ty = Math.max(1, era.turnYears); const out: Countdown[] = [];
  const inTurns = (years: number) => Math.max(1, Math.ceil(years / ty));
  if (s.year >= 1250) { const next = Math.max(1300, Math.ceil((s.year + 1) / 25) * 25); out.push({ id: 'jubilee', label: 'Jubilee Year AD ' + next, turns: inTurns(next - s.year), kind: 'jubilee' }); }
  const idx = db.eras.findIndex((e) => e.id === s.era); const nextEra = db.eras[idx + 1] as any;
  if (nextEra && typeof nextEra.start === 'number') out.push({ id: 'era', label: nextEra.name + ' begins', turns: inTurns(nextEra.start - s.year), kind: 'era' });
  for (const c of s.councils) if (!c.result && c.turnsLeft > 0) out.push({ id: 'council-' + c.id, label: c.name + ' concludes', turns: c.turnsLeft, kind: 'council' });
  for (const p of s.projects) if (p.status === 'active') { const d = db.projects.find((x) => x.id === p.defId); if (d) out.push({ id: 'project-' + p.defId, label: d.name + ' completes', turns: Math.max(1, Math.ceil(((100 - p.progress) / 100) * d.turns)), kind: 'project' }); }
  for (const [id, ps] of Object.entries(s.policies)) if (ps.pending && ps.turnsLeft > 0) { const d = db.policies.find((x) => x.id === id); out.push({ id: 'policy-' + id, label: (d?.name ?? id) + ' takes effect', turns: ps.turnsLeft, kind: 'policy' }); }
  const story = s.scheduledEvents.filter((e) => e.dueTurn > s.turn).sort((a, b) => a.dueTurn - b.dueTurn)[0];
  if (story) { const ev = db.events.find((e) => e.id === story.eventId); out.push({ id: 'story', label: 'Story continues: ' + (ev?.title ?? 'a letter is on its way'), turns: story.dueTurn - s.turn, kind: 'story' }); }
  for (const g of dangerGauges(s)) if (g.turnsLeft !== undefined) out.push({ id: 'danger-' + g.key, label: g.label + ' escalates', turns: g.turnsLeft, kind: 'danger' });
  if (s.pope.age >= 75 || s.pope.health < 35) out.push({ id: 'conclave', label: 'The Pope is frail: a conclave may come', turns: 1, kind: 'conclave' });
  return out.sort((a, b) => a.turns - b.turns).slice(0, 6);
}

// ---------- Stakes: danger gauges ----------
export interface Gauge { key: string; label: string; level: number; status: 'safe' | 'warning' | 'danger'; detail: string; turnsLeft?: number; }
export function dangerGauges(s: GameState): Gauge[] {
  const w = s.failureWatch ?? {};
  const limit = Math.max(300, (s.ind.creditworthiness / 100) * Math.max(200, s.ind.income * 3)) * 1.6;
  const mk = (key: string, label: string, level: number, detail: string): Gauge => { const lv = Math.max(0, Math.min(1, level)); const status = (w[key] ?? 0) > 0 || lv >= 0.85 ? 'danger' : lv >= 0.6 ? 'warning' : 'safe'; return { key, label, level: lv, status, detail, turnsLeft: (w[key] ?? 0) > 0 ? Math.max(1, 4 - (w[key] ?? 0)) : undefined }; };
  const lowFactions = (['cardinals', 'clergy', 'faithful', 'powers', 'mission', 'public'] as const).filter((f) => s.factions[f].satisfaction < 20).length;
  return [
    mk('schism', 'Schism', (40 - s.ind.unity) / 32, 'Church unity ' + Math.round(s.ind.unity) + ' (schism below 8)'),
    mk('bankrupt', 'Bankruptcy', s.finance.debt / limit, 'Debt ' + Math.round(s.finance.debt) + ' of a ' + Math.round(limit) + ' limit'),
    mk('authority', 'Loss of authority', Math.min((30 - s.ind.legitimacy) / 24, (34 - s.ind.approval) / 24), 'Legitimacy ' + Math.round(s.ind.legitimacy) + ' · approval ' + Math.round(s.ind.approval)),
    mk('rebellion', 'Faction revolt', lowFactions / 3, lowFactions + ' factions near revolt'),
  ];
}

// ---------- Near-miss achievement nudges ----------
export function nearMisses(s: GameState, unlocked: string[] = [], min = 0.6): { a: AchievementSpec; progress: number }[] {
  const got = new Set([...unlocked, ...s.achievements]);
  return ACHIEVEMENTS.filter((a) => !got.has(a.id)).map((a) => ({ a, progress: achievementProgress(s, a) })).filter((x) => x.progress >= min && x.progress < 1).sort((x, y) => y.progress - x.progress).slice(0, 3);
}

// ---------- Variable-ratio surprises (seeded per turn so the campaign RNG is untouched) ----------
const hash = (a: number, b: number) => { let h = (a ^ 0x9e3779b9) + Math.imul(b, 0x85ebca6b); h = Math.imul(h ^ (h >>> 16), 0x7feb352d); h = Math.imul(h ^ (h >>> 15), 0x846ca68b); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export interface Surprise { kind: 'miracle' | 'breakthrough' | 'intrigue'; headline: string; effects: Record<string, number>; }
const SURPRISES: Surprise[] = [
  { kind: 'miracle', headline: 'A healing at a shrine is declared inexplicable by physicians; pilgrims pour in.', effects: { devotionalLife: 3, conversionRate: 1 } },
  { kind: 'miracle', headline: 'A beloved local holy figure is raised to the altars; crowds fill the square.', effects: { devotionalLife: 2, unity: 2 } },
  { kind: 'breakthrough', headline: 'Missionaries report a whole village asking for baptism.', effects: { missionaryEffectiveness: 3, communityGrowth: 1 } },
  { kind: 'breakthrough', headline: 'A new translation of the Gospels is welcomed by a people who never had one.', effects: { scriptureTranslation: 3, inculturation: 2 } },
  { kind: 'breakthrough', headline: 'A surge of young vocations fills a seminary to its last bed.', effects: { vocations: 3 } },
  { kind: 'intrigue', headline: 'Curial rivals leak a draft document to the press.', effects: { curiaEfficiency: -2, transparency: 1 } },
  { kind: 'intrigue', headline: 'Two cardinals feud openly over an appointment.', effects: { unity: -1, collegiality: -1 } },
];
export function rollSurprise(s: GameState): Surprise | null {
  if (hash(s.seed, s.turn) >= 0.09) return null;
  return SURPRISES[Math.floor(hash(s.seed + 7, s.turn) * SURPRISES.length) % SURPRISES.length];
}
export function applySurprise(s: GameState, lines: string[]): Surprise | null {
  const sp = rollSurprise(s); if (!sp) return null;
  for (const [k, v] of Object.entries(sp.effects)) if (typeof s.ind[k] === 'number') s.ind[k] = Math.max(0, Math.min(100, s.ind[k] + v));
  lines.push('Gazette: ' + sp.headline); s.headlines.push(sp.headline); return sp;
}

// ---------- Papal Gazette breaking dispatch ----------
export interface Dispatch { kicker: string; headline: string; tone: 'crisis' | 'council' | 'saint' | 'conclave' | 'era' | 'surprise'; }
export function breakingDispatch(db: ContentDB, s: GameState): Dispatch | null {
  const now = s.chronicle.filter((c) => c.turn === s.turn);
  if (s.conclave) return { kicker: "L'Osservatore · Sede vacante", headline: 'The cardinals gather in conclave. The world watches the chimney.', tone: 'conclave' };
  const era = now.find((c) => c.kind === 'era'); if (era) return { kicker: "L'Osservatore · A new age", headline: era.text, tone: 'era' };
  const council = now.find((c) => c.kind === 'council'); if (council) return { kicker: "L'Osservatore · Council", headline: council.text, tone: 'council' };
  const crisis = s.pending.map((p) => db.events.find((e) => e.id === p.eventId)).find((e) => e?.kind === 'crisis'); if (crisis) return { kicker: "L'Osservatore · Breaking", headline: crisis.title, tone: 'crisis' };
  const saint = now.find((c) => /canonis|beatif|saint/i.test(c.text)); if (saint) return { kicker: "L'Osservatore · Canonisation", headline: saint.text, tone: 'saint' };
  const last = s.reports.at(-1); const g = last?.lines.find((l) => l.startsWith('Gazette: ')); if (g && last!.turn === s.turn) return { kicker: "L'Osservatore · Dispatch", headline: g.slice(9), tone: 'surprise' };
  return null;
}

// ---------- End-of-pontificate report card ----------
export type Grade = 'S' | 'A' | 'B' | 'C' | 'D' | 'F';
export interface ReportCard { pope: string; years: string; grade: Grade; epithet: string; composite: number; documents: number; encyclicals: number; councils: number; achievements: string[]; highlights: string[]; }
export function gradeFor(c: number): Grade { return c >= 75 ? 'S' : c >= 65 ? 'A' : c >= 55 ? 'B' : c >= 45 ? 'C' : c >= 35 ? 'D' : 'F'; }
export function reportCard(db: ContentDB, s: GameState, popeName = s.pope.regnalName, from = s.pope.electedYear, to = s.year): ReportCard {
  const i = s.ind; const composite = Math.round((i.unity + i.publicTrust + i.integrity + i.approval + i.influence + Math.min(100, i.devotionalLife)) / 6);
  const grade = gradeFor(composite);
  const themes: [string, number][] = [['the Evangelist', (i.missionaryEffectiveness + i.missionaryPresence) / 2], ['the Scholar', (i.education + i.scholarship) / 2], ['the Reformer', (i.integrity + i.transparency + i.safeguarding) / 3], ['the Guardian', (i.liturgicalVitality + i.doctrinalClarity) / 2], ['the Good Shepherd', (i.charity + i.povertyRelief) / 2], ['the Peacemaker', (i.diplomacy + i.influence) / 2]];
  themes.sort((a, b) => b[1] - a[1]);
  const epithet = grade === 'S' ? 'the Great' : grade === 'F' ? 'the Unfortunate' : themes[0][0];
  const docs = s.documents.filter((d) => d.pope === popeName); const councils = s.councils.filter((c) => c.opened >= 0 && c.result && s.chronicle.some((e) => e.kind === 'council' && e.pope === popeName && e.text.includes(c.name)));
  const ach = s.chronicle.filter((c) => c.pope === popeName && c.text.startsWith('Achievement: ')).map((c) => c.text.slice(13));
  const highlights = s.chronicle.filter((c) => c.pope === popeName && ['milestone', 'council', 'mission', 'era'].includes(c.kind) && !c.text.startsWith('Achievement: ')).slice(-4).map((c) => c.year + ': ' + c.text);
  return { pope: popeName, years: from + '–' + to, grade, epithet, composite, documents: docs.length, encyclicals: docs.filter((d) => d.type === 'encyclical').length, councils: councils.length, achievements: ach, highlights };
}
