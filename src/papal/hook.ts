// Pontifex Build 6: the monthly turn hook (advisers and morning papers) and on-device achievements.
// Pure functions only, so they are unit-tested and work the same on every device. British English.
import { KPI_IDS, KPI_INFO, eventDef, nextFeast, legacyScore, approval, REGION_IDS, type PapalState, type KpiId } from './engine';

const CORE: KpiId[] = ['faith', 'unity', 'reach', 'stability', 'authority'];
const ADVISERS: Record<KpiId, string> = {
  faith: 'Cardinal Prefect for Worship', treasury: 'Prefect for the Economy', unity: 'Dean of the College of Cardinals',
  reach: 'Prefect for Evangelisation', stability: 'Cardinal Secretary of State', authority: 'Substitute of the Secretariat',
};

/** The weakest measure that needs attention now (Treasury counts when it is low). */
export function weakest(s: PapalState): KpiId {
  if (s.kpi.treasury < 25) return 'treasury';
  return [...CORE].sort((a, b) => s.kpi[a] - s.kpi[b])[0];
}

/** One line of advice per matter from the adviser responsible for your weakest measure. */
export function advice(s: PapalState, eventId: string): { choice: number; who: string; text: string } | null {
  const e = eventDef(eventId, s); if (!e || e.choices.length < 2) return null;
  const w = weakest(s);
  const score = (i: number) => { const fx = e.choices[i].fx; const k = fx.k ?? {}; let v = (k[w] ?? 0) * 3; for (const x of KPI_IDS) if (x !== w) v += (k[x] ?? 0) * (x === 'treasury' ? 0.4 : 1); v += (fx.inf ?? 0) * 0.5; for (const g of Object.values(fx.g ?? {})) v += (g ?? 0) * 0.3; return v; };
  let best = 0; for (let i = 1; i < e.choices.length; i++) if (score(i) > score(best)) best = i;
  const why = (e.choices[best].fx.k ?? {})[w] ? KPI_INFO[w].label + ' is our weakest measure, and this protects it.' : 'It does the least harm to ' + KPI_INFO[w].label + ', our weakest measure.';
  return { choice: best, who: ADVISERS[w], text: 'I would “' + e.choices[best].label.replace(/\.$/, '') + '”. ' + why };
}

const PAPERS = ['Rome Courier', 'Catholic Tribune', 'World Gazette'];
/** The morning papers after each month: two headlines that react to what just happened. */
export function pressHeadlines(s: PapalState): { paper: string; headline: string }[] {
  const r = s.report; if (!r) return [];
  const out: string[] = [];
  const promo = r.lines.find((l) => l.startsWith('Promulgated: ')); if (promo) out.push('Pope signs “' + promo.slice(13) + '” into law');
  const obj = r.lines.find((l) => l.startsWith('Objective complete: ')); if (obj) out.push('Vatican hails success: ' + obj.slice(20));
  const dip = r.lines.find((l) => l.startsWith('Market dip')); if (dip) out.push('Vatican investments hit by market slump');
  const shock = r.lines.find((l) => !l.startsWith('Promulgated') && !l.startsWith('Objective') && !l.startsWith('Market dip')); if (shock) out.push(shock.replace(/\.$/, ''));
  const moves = KPI_IDS.filter((k) => k !== 'treasury').map((k) => [k, r.deltas[k] ?? 0] as [KpiId, number]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const [k, v] = moves[0] ?? ['faith', 0];
  if (Math.abs(v) >= 1) out.push(v > 0 ? KPI_INFO[k].label + ' rises under ' + s.pope.name + ', say observers' : 'Concern in Rome as ' + KPI_INFO[k].label.toLowerCase() + ' slips');
  const ap = Math.round(approval(s)); out.push(ap >= 65 ? 'Poll: faithful warm to Pope ' + s.pope.name + ' (' + ap + '%)' : ap >= 50 ? 'Poll: faithful divided on Pope ' + s.pope.name + ' (' + ap + '%)' : 'Poll: approval of Pope ' + s.pope.name + ' falls to ' + ap + '%');
  if (s.kpi.treasury < 0) out.unshift('Vatican in the red, accounts show');
  if (out.length < 2) out.push(s.pending.length > 1 ? s.pending.length + ' matters wait on the Papal Desk' : 'A quiet month in Rome as Pope ' + s.pope.name + ' prepares for ' + nextFeast(s).replace(/ collections.*$/, ''));
  return out.slice(0, 2).map((headline, i) => ({ paper: PAPERS[(s.turn + i) % PAPERS.length], headline }));
}

export interface AchievementDef { id: string; title: string; desc: string; test: (s: PapalState) => boolean }
export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-month', title: 'Habemus Papam', desc: 'Complete your first month as Pope.', test: (s) => s.turn - s.pope.startTurn >= 1 },
  { id: 'first-year', title: 'A Year in Rome', desc: 'Complete a full year of your pontificate.', test: (s) => s.turn - s.pope.startTurn >= 12 },
  { id: 'five-years', title: 'Steady Hand', desc: 'Reign for five years.', test: (s) => s.turn - s.pope.startTurn >= 60 },
  { id: 'ten-years', title: 'A Long Pontificate', desc: 'Reign for ten years.', test: (s) => s.turn - s.pope.startTurn >= 120 },
  { id: 'first-decree', title: 'Ink on Parchment', desc: 'Promulgate your first decree.', test: (s) => s.stats.decrees >= 1 },
  { id: 'ten-decrees', title: 'Lawgiver', desc: 'Promulgate ten decrees.', test: (s) => s.stats.decrees >= 10 },
  { id: 'first-budget', title: 'Books Balanced', desc: 'Pass a budget through the Council.', test: (s) => s.stats.budgets >= 1 },
  { id: 'pilgrim', title: 'Pilgrim Pope', desc: 'Make five apostolic journeys.', test: (s) => s.stats.journeys >= 5 },
  { id: 'saint-maker', title: 'Saint Maker', desc: 'Hold three canonisations.', test: (s) => s.stats.canonisations >= 3 },
  { id: 'synodal', title: 'Walking Together', desc: 'Convene two synods.', test: (s) => s.stats.synods >= 2 },
  { id: 'missions', title: 'To the Ends of the Earth', desc: 'Complete five world missions.', test: (s) => s.stats.world >= 5 },
  { id: 'objectives-5', title: 'Faithful Servant', desc: 'Complete five objectives.', test: (s) => s.completed >= 5 },
  { id: 'objectives-15', title: 'Good and Faithful', desc: 'Complete fifteen objectives.', test: (s) => s.completed >= 15 },
  { id: 'faith-80', title: 'Fire on the Earth', desc: 'Raise Faith to 80.', test: (s) => s.kpi.faith >= 80 },
  { id: 'unity-80', title: 'That They May Be One', desc: 'Raise Unity to 80.', test: (s) => s.kpi.unity >= 80 },
  { id: 'reach-75', title: 'Fishers of Men', desc: 'Raise Reach to 75.', test: (s) => s.kpi.reach >= 75 },
  { id: 'rich', title: 'Patrimony of Peter', desc: 'Hold €150m in the Treasury.', test: (s) => s.kpi.treasury >= 150 },
  { id: 'beloved', title: 'Beloved Shepherd', desc: 'Reach 75% approval of the faithful.', test: (s) => approval(s) >= 75 },
  { id: 'all-ties', title: 'Catholic Means Universal', desc: 'Raise ties above 70 in every region.', test: (s) => REGION_IDS.every((r) => s.regions[r].ties >= 70) },
  { id: 'chain-done', title: 'Seen It Through', desc: 'Finish a story chain to its last chapter.', test: (s) => ['wb-3', 'ap-3', 'pb-3', 'cf-3', 'yf-3', 'sc-2a', 'sc-2b', 'lf-3', 'rn-3', 'pv-3a', 'pv-3b', 'ab-3', 'rf-3'].some((id) => s.seen[id] !== undefined && !s.pending.some((p) => p.id === id)) },
  { id: 'legacy-100', title: 'A Legacy for the Ages', desc: 'Reach a legacy score of 100.', test: (s) => legacyScore(s) >= 100 },
  { id: 'dynasty', title: 'Papal Dynasty', desc: 'See a successor elected.', test: (s) => s.popes.length >= 1 },
  { id: 'hardcore-year', title: 'Through the Fire', desc: 'Complete a year on Hardcore.', test: (s) => s.difficulty === 'hard' && s.turn - s.pope.startTurn >= 12 },
  { id: 'crisis-recovery', title: 'Out of the Storm', desc: 'Bring the Treasury back above €40m after falling into debt.', test: (s) => s.kpi.treasury >= 40 && (s.history.treasury ?? []).some((v) => v < 0) },
];

/** Achievements newly earned in this state that are not yet in have. */
export function newAchievements(s: PapalState, have: string[]): AchievementDef[] { return ACHIEVEMENTS.filter((a) => !have.includes(a.id) && a.test(s)); }
