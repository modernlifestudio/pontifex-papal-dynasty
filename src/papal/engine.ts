// Pontifex Papal Desk engine: a clear month-by-month loop modelled on President Sim. Pure functions over JSON state.
import type { PapalState, KpiId, GroupId, LeverId, RegionId, Fx, Difficulty, Driver, StatId, DecreeDef, ActionDef, Region, IncomeId, StreamId } from './types';
import { DECREES, ACTIONS, WORLD_ACTIONS, EVENTS, OBJECTIVES, REGION_START } from './content';
import { packDef, PACK_EVENTS } from './packs';
import * as ORD from './orders';
import * as COL from './college';
import * as CAU from './causes';
/** Base events plus scenario pack events. Pack events only appear inside their own pack. */
const ALL_EVENTS = () => EVENTS.concat(PACK_EVENTS);
export * from './types';
export { DECREES, ACTIONS, WORLD_ACTIONS, EVENTS, OBJECTIVES };

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const START_YEAR = 2029;
export const KPI_IDS: KpiId[] = ['faith', 'treasury', 'unity', 'reach', 'stability', 'authority'];
export const KPI_INFO: Record<KpiId, { label: string; short: string; desc: string; movedBy: { tab: TabId; how: string }[] }> = {
  faith: { label: 'Faith & Devotion', short: 'Faith', desc: 'How alive the faith is: Mass attendance, prayer and conversions. Falls slowly each month as the world grows more secular.', movedBy: [{ tab: 'decrees', how: 'Doctrine & Liturgy decrees' }, { tab: 'treasury', how: 'Media & Evangelisation funding' }, { tab: 'faithful', how: 'Canonisations, Christmas and Easter' }] },
  treasury: { label: 'Vatican Treasury', short: 'Treasury', desc: 'Funds of the Holy See in millions of euros. Five income streams pay in each month (Peter’s Pence, Museums & Pilgrimages, Diocesan Contributions, Investments and Feast Collections); your six spending sliders pay out.', movedBy: [{ tab: 'treasury', how: 'Income sliders: Peter’s Pence, Museums, Levy, Investments' }, { tab: 'treasury', how: 'Spending sliders and fundraising actions' }, { tab: 'faithful', how: 'Benefactors, Museums Late Opening, concerts' }, { tab: 'decrees', how: 'Finance reforms in Curia Reform' }] },
  unity: { label: 'Curia Unity', short: 'Unity', desc: 'How united the cardinals, bishops and Vatican offices are behind you. Unity makes budgets easier to pass.', movedBy: [{ tab: 'treasury', how: 'Curia Administration funding' }, { tab: 'faithful', how: 'Consistories and Synods' }, { tab: 'decrees', how: 'Curia Reform pays off over time' }] },
  reach: { label: 'Global Reach', short: 'Reach', desc: 'How far the Church’s voice and presence extend across the world. Follows the strength and ties of your regions.', movedBy: [{ tab: 'world', how: 'Missionary Orders and Diplomatic Ties' }, { tab: 'treasury', how: 'Missionary Work funding' }, { tab: 'faithful', how: 'Apostolic Journeys' }] },
  stability: { label: 'Church Stability', short: 'Stability', desc: 'Strong seminaries, sound finances and calm dioceses. Falls when the treasury is in deficit.', movedBy: [{ tab: 'treasury', how: 'Seminaries & Schools funding' }, { tab: 'decrees', how: 'Safeguarding and audits' }, { tab: 'world', how: 'Diplomatic Ties' }] },
  authority: { label: 'Moral Authority', short: 'Authority', desc: 'How much the world listens to the Pope. Rises with charity and peacemaking and follows how the faithful feel about you.', movedBy: [{ tab: 'treasury', how: 'Charities & the Poor funding' }, { tab: 'decrees', how: 'Charity & Social and Peace decrees' }, { tab: 'world', how: 'Relief Missions' }] },
};
export type TabId = 'desk' | 'treasury' | 'decrees' | 'faithful' | 'world';
export const GROUP_IDS: GroupId[] = ['laity', 'clergy', 'bishops', 'youth', 'south', 'trad'];
export const GROUP_INFO: Record<GroupId, { label: string; weight: number }> = { laity: { label: 'Laity', weight: 0.25 }, clergy: { label: 'Clergy', weight: 0.15 }, bishops: { label: 'Bishops', weight: 0.15 }, youth: { label: 'Youth', weight: 0.15 }, south: { label: 'Global South', weight: 0.2 }, trad: { label: 'Traditionalists', weight: 0.1 } };
export const LEVER_IDS: LeverId[] = ['charity', 'missions', 'seminaries', 'heritage', 'media', 'curia'];
export const LEVER_INFO: Record<LeverId, { label: string; cost: number; desc: string; fx: Fx }> = {
  charity: { label: 'Charities & the Poor', cost: 1.4, desc: 'Raises Moral Authority and the Global South.', fx: { k: { authority: 0.3, faith: 0.05 }, g: { south: 0.3, laity: 0.1 } } },
  missions: { label: 'Missionary Work', cost: 1.2, desc: 'Grows Global Reach and every region’s Church.', fx: { k: { reach: 0.3, faith: 0.05 }, g: { south: 0.2 } } },
  seminaries: { label: 'Seminaries & Schools', cost: 1.0, desc: 'Builds Stability and wins the Clergy.', fx: { k: { stability: 0.3 }, g: { clergy: 0.3, trad: 0.1, youth: 0.1 } } },
  heritage: { label: 'Vatican Heritage & Basilica', cost: 0.8, desc: 'Restores the Basilica and Museums: each level adds visitor income and pleases Traditionalists.', fx: { k: { authority: 0.05 }, g: { trad: 0.25 } } },
  media: { label: 'Media & Evangelisation', cost: 0.9, desc: 'Lifts Faith and Youth; Traditionalists grumble.', fx: { k: { faith: 0.25, reach: 0.1 }, g: { youth: 0.3, trad: -0.1 } } },
  curia: { label: 'Curia Administration', cost: 1.1, desc: 'Keeps the Curia united and offices running.', fx: { k: { unity: 0.35, stability: 0.1 }, g: { bishops: 0.2, laity: -0.05 } } },
};
export const LEVER_MAX = 5; export const LEVER_BASE = 2;
export const DECREE_CAP = 3; export const FATIGUE_LIMIT = 4;
export const CATEGORY_INFO: Record<DecreeDef['cat'], string> = { doctrine: 'Doctrine & Liturgy', charity: 'Charity & Social', missions: 'Missions & Youth', curia: 'Curia Reform', peace: 'Ecumenism & Peace' };
export const ACTION_KINDS: Record<ActionDef['kind'], string> = { journey: 'Journeys', canonisation: 'Saints', audience: 'Audiences', synod: 'Synods', event: 'Vatican Events', media: 'Media' };
export const REGION_IDS: RegionId[] = ['europe', 'latam', 'africa', 'asia', 'namerica', 'mideast'];
export const REGION_INFO: Record<RegionId, { name: string; x: number; y: number }> = { europe: { name: 'Europe', x: 520, y: 120 }, latam: { name: 'Latin America', x: 320, y: 320 }, africa: { name: 'Africa', x: 540, y: 270 }, asia: { name: 'Asia & Pacific', x: 780, y: 190 }, namerica: { name: 'North America', x: 230, y: 130 }, mideast: { name: 'Middle East', x: 610, y: 175 } };
export const PAPAL_NAMES = ['Leo', 'Gregory', 'Benedict', 'Pius', 'Clement', 'Innocent', 'Paul', 'Urban', 'Celestine', 'Martin', 'Adrian', 'Sixtus'];
export const TRAITS: Record<string, { label: string; fx: Fx }> = {
  pastor: { label: 'Pastor', fx: { g: { laity: 6 }, k: { faith: 3 } } },
  diplomat: { label: 'Diplomat', fx: { k: { authority: 4, stability: 2 } } },
  reformer: { label: 'Reformer', fx: { g: { youth: 6, trad: -3 }, k: { unity: -1, authority: 2 } } },
  scholar: { label: 'Scholar', fx: { g: { clergy: 5, trad: 4 }, k: { authority: 1 } } },
  missionary: { label: 'Missionary', fx: { k: { reach: 4 }, g: { south: 5 } } },
  steward: { label: 'Steward', fx: { k: { treasury: 15, unity: 2 } } },
};
export const FREE_MONTHS = 30;
export const SUPPORT = { email: 'hello@modernlife.studio', privacyUrl: 'https://modernlife.studio/pontifex-privacy-policy/', termsUrl: 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/' };
/** Difficulty tuning (Build 5 balance review, see BUILD-5-BALANCE.md).
 * drift: secular and news-cycle pressure each month. inf: base Influence per month. odds: Council goodwill.
 * gain / harm: scale on good and bad effects to the Church's measures. income: scale on regular income.
 * revert: the mood the groups of the faithful drift towards each month. shock: monthly chance of a major crisis. */
export const DIFF: Record<Difficulty, { drift: number; inf: number; odds: number; gain: number; harm: number; income: number; revert: number; shock: number; label: string }> = {
  easy: { drift: 0.8, inf: 1, odds: 8, gain: 0.9, harm: 1, income: 1, revert: 51, shock: 0.01, label: 'Gentle' },
  normal: { drift: 1.4, inf: -0.5, odds: 0, gain: 0.72, harm: 1.15, income: 1, revert: 48.9, shock: 0.035, label: 'Standard' },
  hard: { drift: 1.4, inf: -1, odds: -8, gain: 0.72, harm: 1.3, income: 0.95, revert: 49.4, shock: 0.04, label: 'Hardcore' },
};
export const DIFFICULTY_LABEL = (d: Difficulty) => DIFF[d].label;

/** Gains shrink as a score nears 100, so excellence is hard won. */
export const soften = (cur: number, v: number) => (v > 0 && cur > 55 ? v * Math.max(0.08, (100 - cur) / 45) : v);
const clamp = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const r1 = (v: number) => Math.round(v * 10) / 10;
function rand(s: PapalState): number { let t = (s.rng = (s.rng + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const monthOf = (s: PapalState) => s.turn % 12;
export const yearOf = (s: PapalState) => s.startYear + Math.floor(s.turn / 12);
export const pontificateYear = (s: PapalState) => Math.floor((s.turn - s.pope.startTurn) / 12) + 1;
export const dateLabel = (s: PapalState) => MONTHS[monthOf(s)] + ' ' + yearOf(s) + ' · Year ' + pontificateYear(s);
export const popeTitle = (p: { name: string }) => 'Pope ' + p.name;
export const approval = (s: PapalState) => r1(GROUP_IDS.reduce((a, g) => a + s.groups[g] * GROUP_INFO[g].weight, 0));
export const decree = (id: string) => DECREES.find((d) => d.id === id)!;
export const action = (id: string) => ACTIONS.find((a) => a.id === id)!;

export function newGame(opts: { name: string; origin: RegionId; trait: string; difficulty: Difficulty; seed?: number; pack?: string }): PapalState {
  const s: PapalState = {
    v: 1, rng: (opts.seed ?? Date.now()) | 0, turn: 0, startYear: START_YEAR, difficulty: opts.difficulty,
    pope: { name: opts.name, age: 67, origin: opts.origin, trait: opts.trait, startTurn: 0 }, popes: [],
    kpi: { faith: 55, treasury: 80, unity: 60, reach: 48, stability: 58, authority: 60 },
    groups: { laity: 58, clergy: 56, bishops: 55, youth: 46, south: 56, trad: 52 }, influence: 10,
    levers: { charity: 2, missions: 2, seminaries: 2, heritage: 2, media: 2, curia: 2 }, draft: { charity: 2, missions: 2, seminaries: 2, heritage: 2, media: 2, curia: 2 }, negotiation: { used: [], bonus: 0 }, budgetTried: -1,
    inc: { ...INCOME_BASE }, incDraft: { ...INCOME_BASE }, fin: { bonds: [], savings: 0, jubilee: 0, feast: 0, dips: 0 },
    drafting: [], promulgated: [], ongoing: [], regions: JSON.parse(JSON.stringify(REGION_START)), cooldowns: {}, pending: [], seen: {}, queued: [],
    objectives: [], stats: { decrees: 0, journeys: 0, synods: 0, canonisations: 0, world: 0, budgets: 0, actions: 0 }, completed: 0,
    history: { faith: [], treasury: [], unity: [], reach: [], stability: [], authority: [], approval: [] }, report: null, log: [],
  };
  applyFx(s, TRAITS[opts.trait]?.fx ?? {}, 'Papal gifts');
  const pack = packDef(opts.pack);
  if (pack) {
    s.pack = pack.id; s.startYear = pack.start.year; s.pope.age = pack.start.popeAge;
    for (const [k, v] of Object.entries(pack.start.kpi) as [KpiId, number][]) s.kpi[k] = v;
    for (const [g, v] of Object.entries(pack.start.groups) as [GroupId, number][]) s.groups[g] = v;
    for (const [r, v] of Object.entries(pack.start.regions ?? {}) as [RegionId, Partial<Region>][]) Object.assign(s.regions[r], v);
    s.history = { faith: [], treasury: [], unity: [], reach: [], stability: [], authority: [], approval: [] };
  }
  pushHistory(s); fillObjectives(s); drawEvents(s); COL.ensureCollege(s);
  return s;
}

/** Applies an effect bundle. Region effects go to fx.regionId or the given region. */
export function applyFx(s: PapalState, fx: Fx, _label = '', region?: RegionId, scale = 1) {
  const t = DIFF[s.difficulty] ?? DIFF.normal; const dm = (v: number) => v * scale * (v > 0 ? t.gain : t.harm);
  for (const [k, v] of Object.entries(fx.k ?? {}) as [KpiId, number][]) s.kpi[k] = k === 'treasury' ? r1(s.kpi[k] + v * scale) : clamp(r1(s.kpi[k] + soften(s.kpi[k], dm(v))));
  for (const [g, v] of Object.entries(fx.g ?? {}) as [GroupId, number][]) s.groups[g] = clamp(r1(s.groups[g] + soften(s.groups[g], dm(v))));
  if (fx.inf) s.influence = clamp(r1(s.influence + fx.inf * scale), 0, 60);
  if (fx.age) s.pope.age += fx.age;
  const rid = fx.regionId ?? region; if (rid && fx.region) { const r = s.regions[rid]; for (const [k, v] of Object.entries(fx.region) as [keyof Region, number][]) (r as any)[k] = clamp(r1((r as any)[k] + v * scale)); }
}

// ---------- Treasury ----------
export const INCOME_IDS: IncomeId[] = ['pence', 'museums', 'levy', 'invest'];
export const INCOME_BASE: Record<IncomeId, number> = { pence: 2, museums: 2, levy: 2, invest: 2 };
export const INCOME_INFO: Record<IncomeId, { label: string; steps: string[]; desc: string; fx: Fx }> = {
  pence: { label: 'Peter’s Pence Appeal', steps: ['Silent', 'Gentle', 'Standard', 'Strong', 'Pressing', 'Relentless'], desc: 'More worldwide donations. Pushing hard tires the Laity and, from Pressing, costs Influence each month.', fx: { g: { laity: -0.12 } } },
  museums: { label: 'Museums & Pilgrimage Admission', steps: ['Open', 'Low', 'Standard', 'Raised', 'High', 'Premium'], desc: 'Higher prices earn more from visitors but cool Reach, Faith and the Laity. Low prices lift them.', fx: { k: { reach: -0.08, faith: -0.05 }, g: { laity: -0.08, youth: -0.05 } } },
  levy: { label: 'Diocesan Contribution Levy', steps: ['Waived', 'Light', 'Standard', 'Firm', 'Heavy', 'Crushing'], desc: 'Steady income from dioceses. Heavy levies frustrate Bishops and Clergy and strain Curia Unity.', fx: { k: { unity: -0.1 }, g: { bishops: -0.25, clergy: -0.15 } } },
  invest: { label: 'Vatican Investment Posture', steps: ['Ethical', 'Cautious', 'Balanced', 'Bold', 'Growth', 'Speculative'], desc: 'Higher yield on reserves. Growth investing erodes Moral Authority and risks a market dip.', fx: { k: { authority: -0.1 } } },
};
export const STREAM_INFO: Record<StreamId, { label: string; driver: string }> = {
  pence: { label: 'Peter’s Pence', driver: 'Global donations · Faith, Reach and your appeal' },
  museums: { label: 'Museums & Pilgrimages', driver: 'Stability, Reach, Heritage and your prices' },
  dioceses: { label: 'Diocesan Contributions', driver: 'Clergy and Bishops approval and your levy' },
  investments: { label: 'Heritage & Investments', driver: 'Reserves and your investment posture' },
  feasts: { label: 'Feast & Jubilee Collections', driver: 'Surges at Easter, Christmas, Jubilees and canonisations' },
};
export interface Plan { levers: Record<LeverId, number>; inc: Record<IncomeId, number> }
export const currentPlan = (s: PapalState): Plan => ({ levers: s.levers, inc: s.inc });
export const draftPlan = (s: PapalState): Plan => ({ levers: s.draft, inc: s.incDraft });
export const isHolyYear = (y: number) => y % 25 === 0 || y === 2033;
/** Feast collections for the current month, with the reason for any surge. */
export function feastIncome(s: PapalState): { value: number; reasons: string[] } {
  const m = monthOf(s); const f = Math.max(0.3, s.kpi.faith / 55); let v = 0.6; const reasons: string[] = [];
  if (m === 11) { v += 5 * f; reasons.push('Christmas'); } if (m === 3) { v += 4 * f; reasons.push('Easter'); }
  if ((s.fin?.jubilee ?? 0) > 0) { v += 3; reasons.push('Special Jubilee'); } if ((s.fin?.feast ?? 0) > 0) { v += 2; reasons.push('Canonisation pilgrims'); }
  if (isHolyYear(yearOf(s))) { v += 1.5; reasons.push('Holy Year ' + yearOf(s)); }
  return { value: r1(v), reasons };
}
/** The next seasonal surge, for the balance sheet hint. */
export function nextFeast(s: PapalState): string { const m = monthOf(s); const toEaster = (3 - m + 12) % 12, toXmas = (11 - m + 12) % 12; return toEaster < toXmas ? (toEaster ? 'Easter collections in ' + toEaster + ' month' + (toEaster > 1 ? 's' : '') : 'Easter collections this month') : (toXmas ? 'Christmas collections in ' + toXmas + ' month' + (toXmas > 1 ? 's' : '') : 'Christmas collections this month'); }
export function incomeStreams(s: PapalState, plan: Plan = currentPlan(s)): { total: number; parts: { id: StreamId; label: string; value: number; driver: string }[] } {
  const i = plan.inc ?? INCOME_BASE; const k = s.kpi, g = s.groups;
  const vals: Record<StreamId, number> = {
    pence: (1.2 + k.faith * 0.05 + k.reach * 0.04) * (0.7 + 0.15 * i.pence),
    museums: (1 + k.stability * 0.02 + k.reach * 0.02 + plan.levers.heritage * 0.5) * (0.6 + 0.2 * i.museums),
    dioceses: (1.5 + (g.clergy + g.bishops) * 0.015) * (0.5 + 0.25 * i.levy),
    investments: 0.8 + 0.5 * i.invest + Math.max(0, k.treasury) * (0.001 + 0.001 * i.invest),
    feasts: feastIncome(s).value,
  };
  const mult = (DIFF[s.difficulty] ?? DIFF.normal).income; vals.pence *= mult; vals.museums *= mult; vals.dioceses *= mult;
  const parts = (Object.keys(STREAM_INFO) as StreamId[]).map((id) => ({ id, label: STREAM_INFO[id].label, value: r1(vals[id]), driver: STREAM_INFO[id].driver }));
  return { total: r1(parts.reduce((a, p) => a + p.value, 0)), parts };
}
/** Back-compatible alias. */
export const income = (s: PapalState, plan: Plan = currentPlan(s)) => incomeStreams(s, plan);
/** Reserves above this draw press scrutiny: money is for mission, not hoarding. */
export const WEALTH_LINE = 120;
export const RUNNING_COSTS = 3.2; export const COST_CREEP = 0.01;
/** Curia running costs creep up with inflation (about €1.2m a month more after ten years). */
export const runningCosts = (s: PapalState) => r1(RUNNING_COSTS + Math.min(1.5, COST_CREEP * s.turn) - (s.fin?.savings ?? 0)); export const MAX_SAVINGS = 1.2;
export const bondServicing = (s: PapalState) => r1((s.fin?.bonds ?? []).reduce((a, b) => a + b.pay, 0));
export function spendingParts(s: PapalState, plan: Plan = currentPlan(s)): Driver[] {
  const out: Driver[] = LEVER_IDS.map((l) => ({ label: LEVER_INFO[l].label, value: r1(plan.levers[l] * LEVER_INFO[l].cost) }));
  out.push({ label: 'Curia running costs', value: runningCosts(s) });
  const b = bondServicing(s); if (b) out.push({ label: 'Restoration Bond repayments', value: b });
  return out;
}
export function spending(s: PapalState, plan: Plan = currentPlan(s)): number { return r1(spendingParts(s, plan).reduce((a, d) => a + d.value, 0)); }
export const monthlyNet = (s: PapalState, plan: Plan = currentPlan(s)) => ORD.activeOrder(s) ? r1(incomeStreams(s, plan).total - spending(s, plan) + (ORD.orderMonthlyFx(s).k?.treasury ?? 0)) : r1(incomeStreams(s, plan).total - spending(s, plan));
/** Monthly chance of a market dip at the current investment posture. */
export const dipChance = (lvl: number) => Math.max(0, lvl - 2) * 0.03;
export const influenceIncome = (s: PapalState): Driver[] => { const d: Driver[] = [ { label: 'Base', value: 1.5 + DIFF[s.difficulty].inf }, { label: 'Moral Authority', value: r1(s.kpi.authority / 40) }, { label: 'Curia Unity', value: r1(s.kpi.unity / 50) } ];
  if ((s.inc?.pence ?? 2) >= 4) d.push({ label: 'Appeal fatigue (Peter’s Pence)', value: r1(-0.3 * (s.inc.pence - 3)) }); return d; };
export const influencePerMonth = (s: PapalState) => r1(influenceIncome(s).reduce((a, d) => a + d.value, 0));

// ---------- Major crises ----------
/** Rare shocks that hit hard and linger for six months. A stable Church absorbs them better. */
export const SHOCKS: { id: string; title: string; fx: Fx; after: Fx }[] = [
  { id: 'scandal', title: 'A financial scandal engulfs the Vatican Bank', fx: { k: { treasury: -10, authority: -5, stability: -3 }, g: { laity: -3 } }, after: { k: { authority: -0.3 } } },
  { id: 'abuse', title: 'An abuse cover-up is exposed in a major diocese', fx: { k: { authority: -6, faith: -4 }, g: { laity: -4, youth: -3 } }, after: { k: { faith: -0.3 } } },
  { id: 'schism', title: 'A group of bishops threatens schism', fx: { k: { unity: -7, stability: -3 }, g: { bishops: -4, trad: -3 } }, after: { k: { unity: -0.3 } } },
  { id: 'persecution', title: 'A wave of persecution sweeps across the Middle East', fx: { k: { reach: -5, faith: -2 }, g: { south: -3 }, region: { strength: -8, freedom: -10 }, regionId: 'mideast' }, after: { k: { reach: -0.3 } } },
  { id: 'disaster', title: 'A devastating earthquake strikes Latin America', fx: { k: { treasury: -8, stability: -4, reach: -2 }, g: { south: -2 }, region: { strength: -6 }, regionId: 'latam' }, after: { k: { stability: -0.3 } } },
  { id: 'leak', title: 'Leaked Curia documents embarrass the Holy See', fx: { k: { unity: -5, authority: -4 }, g: { clergy: -3 } }, after: { k: { unity: -0.25 } } },
];
export const shockChance = (s: PapalState) => (s.turn - s.pope.startTurn < 6 ? 0 : (DIFF[s.difficulty] ?? DIFF.normal).shock);
function maybeShock(s: PapalState, lines: string[]) {
  if (rand(s) >= shockChance(s)) return; const sh = SHOCKS[Math.floor(rand(s) * SHOCKS.length)]; const sev = Math.max(0.6, 1.3 - s.kpi.stability / 100);
  applyFx(s, sh.fx, sh.title, undefined, sev); s.ongoing.push({ label: 'Aftermath: ' + sh.title, left: 6, fx: sh.after }); lines.push('Crisis: ' + sh.title); log(s, 'Crisis: ' + sh.title + '.');
}

// ---------- Fundraising ----------
export interface FundraiserDef { id: string; title: string; desc: string; inf: number; cd: number; fx: Fx; note: string }
export const FUNDRAISERS: FundraiserDef[] = [
  { id: 'appeal', title: 'Launch Global Peter’s Pence Appeal', desc: 'A special collection in every parish on earth.', inf: 4, cd: 6, fx: { g: { laity: -2 } }, note: 'Larger when Faith and Reach are high.' },
  { id: 'gala', title: 'Host Vatican Art & Heritage Gala', desc: 'Patrons and broadcasters dine beneath the Sistine ceiling.', inf: 2, cd: 5, fx: { k: { reach: 1, authority: -1 }, g: { trad: -3 } }, note: 'Larger with more Heritage funding.' },
  { id: 'jubilee', title: 'Proclaim Special Jubilee Collection', desc: 'A Holy Year of pilgrimage. Collections surge for 6 months.', inf: 6, cd: 24, fx: { k: { faith: 3, stability: -1 }, g: { laity: 2 } }, note: '+€6m now and +€3m a month for 6 months.' },
  { id: 'audit', title: 'Audit & Trim Curia Waste', desc: 'Auditors close duplicate offices and recover waste.', inf: 3, cd: 12, fx: { k: { unity: -3 }, g: { bishops: -2 } }, note: 'Refund now and lowers Curia running costs by €0.4m a month for good.' },
  { id: 'bond', title: 'Issue Vatican Restoration Bond', desc: 'Borrow against the Basilica restoration fund.', inf: 1, cd: 12, fx: { k: { stability: -1 } }, note: 'Repay €2.4m a month for 12 months (€28.8m in total).' },
];
export const BOND = { cash: 25, pay: 2.4, months: 12 };
export function fundGain(s: PapalState, id: string): number {
  if (id === 'appeal') return r1(6 + s.kpi.faith * 0.08 + s.kpi.reach * 0.06);
  if (id === 'gala') return r1(5 + s.kpi.reach * 0.06 + s.levers.heritage * 1);
  if (id === 'jubilee') return 6; if (id === 'audit') return 4; if (id === 'bond') return BOND.cash; return 0;
}
export function fundStatus(s: PapalState, id: string): string | null {
  const f = FUNDRAISERS.find((x) => x.id === id); if (!f) return 'Unknown fundraiser.';
  const cd = s.cooldowns['f:' + id] ?? 0; if (cd > s.turn) return 'Available in ' + (cd - s.turn) + ' month' + (cd - s.turn === 1 ? '' : 's');
  if (id === 'audit' && s.fin.savings >= MAX_SAVINGS - 0.01) return 'No waste left to trim';
  if (id === 'bond' && s.fin.bonds.length) return 'Repay the current bond first';
  if (s.influence < f.inf) return 'Needs ' + f.inf + ' Influence'; return null;
}
export function doFundraiser(s: PapalState, id: string): string | null {
  const err = fundStatus(s, id); if (err) return err; const f = FUNDRAISERS.find((x) => x.id === id)!; const gain = fundGain(s, id);
  s.influence = r1(s.influence - f.inf); s.kpi.treasury = r1(s.kpi.treasury + gain); applyFx(s, f.fx, f.title);
  if (id === 'jubilee') s.fin.jubilee = 6; if (id === 'audit') s.fin.savings = r1(Math.min(MAX_SAVINGS, s.fin.savings + 0.4)); if (id === 'bond') s.fin.bonds.push({ left: BOND.months, pay: BOND.pay });
  s.cooldowns['f:' + id] = s.turn + f.cd; s.stats.actions++; log(s, f.title + ' raised €' + gain + 'm.'); return null;
}

/** One month of the world without events: drift, levers, ongoing effects, money and regions. */
function tickEconomy(s: PapalState, add: (k: KpiId, v: number, label: string) => void) {
  const d = DIFF[s.difficulty].drift;
  add('faith', -0.4 * d, 'Secular pressure');
  add('authority', -0.1 * d, 'News cycle moves on');
  add('reach', -0.1 * d, 'Competing voices');
  const appr = approval(s);
  add('authority', (appr - s.kpi.authority) * 0.05, 'Mood of the faithful');
  add('unity', ((s.groups.clergy + s.groups.bishops + s.groups.trad) / 3 - s.kpi.unity) * 0.04, 'Clergy and bishops');
  add('stability', (50 - s.kpi.stability) * 0.02, 'Everyday wear');
  const gn = DIFF[s.difficulty]?.gain ?? 1;
  for (const l of LEVER_IDS) { const n = s.levers[l] - LEVER_BASE; if (!n) continue; const fx = LEVER_INFO[l].fx;
    for (const [k, v] of Object.entries(fx.k ?? {}) as [KpiId, number][]) add(k, v * n * (v * n > 0 ? gn : 1), LEVER_INFO[l].label);
    for (const [g, v] of Object.entries(fx.g ?? {}) as [GroupId, number][]) s.groups[g] = clamp(s.groups[g] + v * n); }
  const inc = s.inc ?? INCOME_BASE; for (const l of INCOME_IDS) { const n = inc[l] - INCOME_BASE[l]; if (!n) continue; const fx = INCOME_INFO[l].fx;
    for (const [k, v] of Object.entries(fx.k ?? {}) as [KpiId, number][]) add(k, v * n, INCOME_INFO[l].label);
    for (const [g, v] of Object.entries(fx.g ?? {}) as [GroupId, number][]) s.groups[g] = clamp(s.groups[g] + v * n); }
  const rv = DIFF[s.difficulty]?.revert ?? 50; for (const g of GROUP_IDS) s.groups[g] = clamp(r1(s.groups[g] + (rv - s.groups[g]) * 0.025));
  if (s.kpi.treasury > WEALTH_LINE) { const w = Math.min(2, (s.kpi.treasury - WEALTH_LINE) * 0.01); add('authority', -w, 'Questions over idle Vatican wealth'); s.groups.laity = clamp(s.groups.laity - w * 0.5); }
  for (const o of s.ongoing) { for (const [k, v] of Object.entries(o.fx.k ?? {}) as [KpiId, number][]) add(k, v, o.label); for (const [g, v] of Object.entries(o.fx.g ?? {}) as [GroupId, number][]) s.groups[g] = clamp(s.groups[g] + v); o.left--; }
  s.ongoing = s.ongoing.filter((o) => o.left > 0);
  const streams = incomeStreams(s); for (const p of streams.parts) add('treasury', p.value, p.label);
  add('treasury', -spending(s), 'Spending and running costs');
  if (s.fin) { s.fin.bonds = s.fin.bonds.map((b) => ({ ...b, left: b.left - 1 })).filter((b) => b.left > 0); if (s.fin.jubilee > 0) s.fin.jubilee--; if (s.fin.feast > 0) s.fin.feast--; }
  if (s.kpi.treasury < 0) { add('stability', -1, 'Treasury in debt'); add('unity', -0.5, 'Treasury in debt'); }
  const mis = s.levers.missions - LEVER_BASE;
  for (const id of REGION_IDS) { const r = s.regions[id];
    r.strength = clamp(r1(r.strength + mis * 0.08 - (r.pressure === 'secularism' ? 0.15 : r.pressure === 'persecution' ? 0.2 : 0) * d));
    r.ties = clamp(r1(r.ties + (55 - r.ties) * 0.01)); r.freedom = clamp(r1(r.freedom + (REGION_START[id].freedom - r.freedom) * 0.01));
    if (r.pressure === 'persecution' && r.freedom >= 70) r.pressure = 'none';
    if (r.pressure === 'secularism' && r.strength >= 66) r.pressure = 'none'; }
  const avgS = REGION_IDS.reduce((a, id) => a + s.regions[id].strength, 0) / 6, avgT = REGION_IDS.reduce((a, id) => a + s.regions[id].ties, 0) / 6;
  add('reach', (avgS * 0.6 + avgT * 0.4 - s.kpi.reach) * 0.06, 'Strength of the regions');
  for (const k of KPI_IDS) s.kpi[k] = k === 'treasury' ? r1(s.kpi[k]) : clamp(r1(s.kpi[k]));
  for (const g of GROUP_IDS) s.groups[g] = r1(s.groups[g]);
}

/** Projects every KPI forward with no new choices. Used for the inspector trajectory and budget previews. */
export function project(s: PapalState, months: number, plan?: Plan | Record<LeverId, number>): Record<KpiId, number[]> {
  const c: PapalState = migrate(JSON.parse(JSON.stringify(s))); if (plan) { if ('levers' in plan) { c.levers = { ...(plan as Plan).levers }; c.inc = { ...(plan as Plan).inc }; } else c.levers = { ...(plan as Record<LeverId, number>) }; }
  const out = Object.fromEntries(KPI_IDS.map((k) => [k, [] as number[]])) as Record<KpiId, number[]>;
  for (let i = 0; i < months; i++) { tickEconomy(c, (k, v) => { c.kpi[k] += k === 'treasury' ? v : soften(c.kpi[k], v); }); c.turn++;
    if (ORD.activeOrder(c)) {
      ORD.tickOrder(c, (fx, label) => {
        for (const [k, v] of Object.entries(fx.k ?? {}) as [KpiId, number][]) c.kpi[k] += k === 'treasury' ? v : soften(c.kpi[k], v);
        if (fx.g) applyFx(c, { g: fx.g }, label);
      }, []);
      for (const k of KPI_IDS) c.kpi[k] = k === 'treasury' ? r1(c.kpi[k]) : clamp(r1(c.kpi[k]));
    }
    for (const k of KPI_IDS) out[k].push(c.kpi[k]); }
  return out;
}

// ---------- Budget approval ----------
export function budgetChange(s: PapalState) { return LEVER_IDS.reduce((a, l) => a + Math.abs(s.draft[l] - s.levers[l]), 0) + INCOME_IDS.reduce((a, l) => a + Math.abs(s.incDraft[l] - s.inc[l]), 0); }
export function budgetOdds(s: PapalState): { odds: number; factors: Driver[] } {
  const f: Driver[] = [ { label: 'Starting goodwill', value: 66 }, { label: 'Curia Unity', value: Math.round((s.kpi.unity - 50) * 0.6) }, { label: 'Moral Authority', value: Math.round((s.kpi.authority - 50) * 0.3) } ];
  const ch = budgetChange(s); if (ch > 1) f.push({ label: 'Size of the changes', value: -(ch - 1) * 4 });
  const netDraft = monthlyNet(s, draftPlan(s));
  if (netDraft < -1) f.push({ label: 'Deficit worries the Council', value: -10 }); else if (netDraft >= 1 && monthlyNet(s) < 1) f.push({ label: 'Plan balances the books', value: 6 });
  if (s.incDraft.levy > s.inc.levy) f.push({ label: 'Bishops resist a heavier levy', value: -5 * (s.incDraft.levy - s.inc.levy) });
  if (s.incDraft.invest > s.inc.invest && s.incDraft.invest > 2) f.push({ label: 'Cardinals wary of riskier investments', value: -3 * (s.incDraft.invest - Math.max(2, s.inc.invest)) });
  if (s.draft.curia < s.levers.curia) f.push({ label: 'Curia funding cut', value: -8 });
  if (s.turn - s.pope.startTurn < 6) f.push({ label: 'New pontificate honeymoon', value: 10 });
  if (DIFF[s.difficulty].odds) f.push({ label: 'Difficulty', value: DIFF[s.difficulty].odds });
  if (s.negotiation.bonus) f.push({ label: 'Negotiation', value: s.negotiation.bonus });
  return { odds: clamp(Math.round(f.reduce((a, x) => a + x.value, 0)), 5, 97), factors: f.filter((x) => x.value !== 0) };
}
export const NEGOTIATIONS = [
  { id: 'council', label: 'Consult the Council for the Economy', desc: 'Cardinals and lay experts review the plan with you.', inf: 3, cost: 0, bonus: 12 },
  { id: 'audit', label: 'Promise an independent audit', desc: 'Reassures sceptics that the money is well spent.', inf: 0, cost: 4, bonus: 10 },
  { id: 'consistory', label: 'Personal appeal at a Consistory', desc: 'You ask the cardinals face to face for their support.', inf: 6, cost: 0, bonus: 20 },
];
export function negotiate(s: PapalState, id: string): string | null {
  const n = NEGOTIATIONS.find((x) => x.id === id); if (!n) return 'Unknown option.'; if (s.negotiation.used.includes(id)) return 'Already used for this budget.';
  if (s.influence < n.inf) return 'Not enough Influence.'; if (s.kpi.treasury < n.cost) return 'Not enough funds.';
  s.influence -= n.inf; s.kpi.treasury = r1(s.kpi.treasury - n.cost); s.negotiation.used.push(id); s.negotiation.bonus += n.bonus; return null;
}
export function submitBudget(s: PapalState, roll = rand(s)): { ok: boolean; text: string } {
  if (budgetChange(s) === 0) return { ok: false, text: 'Move a slider first.' };
  if (s.budgetTried === s.turn) return { ok: false, text: 'The Council meets again next month.' };
  const { odds } = budgetOdds(s); s.budgetTried = s.turn;
  if (roll * 100 < odds) { s.levers = { ...s.draft }; s.inc = { ...s.incDraft }; s.negotiation = { used: [], bonus: 0 }; s.stats.budgets++; applyFx(s, { k: { unity: 1 } }); log(s, 'The Council approved your budget.'); return { ok: true, text: 'Budget approved. New spending starts this month.' }; }
  applyFx(s, { k: { unity: -2 }, inf: -1 }); log(s, 'The Council rejected your budget.');
  return { ok: false, text: 'The Council rejected the budget. Negotiate or trim the changes and try again next month.' };
}

// ---------- Decrees ----------
export function decreesLast12(s: PapalState) { return s.promulgated.filter((p) => s.turn - p.turn < 12).length; }
export function decreeCost(s: PapalState, d: DecreeDef) { return { inf: d.inf + (decreesLast12(s) >= FATIGUE_LIMIT ? 2 : 0), cost: d.cost }; }
export function canDraft(s: PapalState, id: string): string | null {
  const d = decree(id); if (!d) return 'Unknown decree.';
  if (d.full && s.free) return 'Full Game decree 🔒';
  if (s.drafting.some((x) => x.id === id)) return 'Already being drafted.';
  if (s.promulgated.some((p) => p.id === id)) return 'Already promulgated in this pontificate.';
  if (s.drafting.length >= DECREE_CAP) return 'Your desk is full: ' + DECREE_CAP + ' decrees already in drafting.';
  const cu = blocs(s).curia; if (cu < LOCK_LEVEL) return 'The Curia is stalling: Curia support ' + Math.round(cu) + ', needs ' + LOCK_LEVEL + '.';
  const c = decreeCost(s, d); if (s.influence < c.inf) return 'Needs ' + c.inf + ' Influence.'; if (s.kpi.treasury < c.cost) return 'Needs €' + c.cost + 'm.';
  return null;
}
export function startDraft(s: PapalState, id: string): string | null {
  const err = canDraft(s, id); if (err) return err; const d = decree(id); const c = decreeCost(s, d);
  s.influence = r1(s.influence - c.inf); s.kpi.treasury = r1(s.kpi.treasury - c.cost);
  if (decreesLast12(s) >= FATIGUE_LIMIT) applyFx(s, { k: { unity: -2 } });
  s.drafting.push({ id, left: d.months }); log(s, 'Drafting begun: ' + d.title + '.'); return null;
}
/** Total forecast of a decree, combining immediate and ongoing effects. */
export function decreeForecast(d: DecreeDef): Fx { const k: Record<string, number> = { ...(d.fx.k ?? {}) }; const g: Record<string, number> = { ...(d.fx.g ?? {}) };
  if (d.ongoing) { for (const [a, v] of Object.entries(d.ongoing.fx.k ?? {})) k[a] = r1((k[a] ?? 0) + v * d.ongoing.months); for (const [a, v] of Object.entries(d.ongoing.fx.g ?? {})) g[a] = r1((g[a] ?? 0) + v * d.ongoing.months); }
  if (d.cost) k.treasury = r1((k.treasury ?? 0) - d.cost);
  return { k, g }; }

// ---------- Actions ----------
export function actionStatus(s: PapalState, a: ActionDef): string | null {
  if (a.full && s.free) return 'Full Game 🔒';
  const lk = actionLock(s, a); if (lk) return lk;
  const cd = s.cooldowns['a:' + a.id] ?? 0; if (cd > s.turn) return 'Available in ' + (cd - s.turn) + ' month' + (cd - s.turn === 1 ? '' : 's');
  if (a.months && !a.months.includes(monthOf(s))) return a.months.length > 1 ? 'Only in March or April' : 'Only in December';
  if (s.influence < a.inf) return 'Needs ' + a.inf + ' Influence'; if (s.kpi.treasury < a.cost) return 'Needs €' + a.cost + 'm';
  return null;
}
const KIND_STAT: Partial<Record<ActionDef['kind'], StatId>> = { journey: 'journeys', synod: 'synods', canonisation: 'canonisations' };
export function doAction(s: PapalState, id: string): string | null {
  const a = action(id); const err = actionStatus(s, a); if (err) return err;
  s.influence = r1(s.influence - a.inf); s.kpi.treasury = r1(s.kpi.treasury - a.cost); applyFx(s, a.fx, a.title);
  if (a.kind === 'canonisation') s.fin.feast = 2; s.cooldowns['a:' + id] = s.turn + a.cd; s.stats.actions++; const st = KIND_STAT[a.kind]; if (st) s.stats[st]++; note(s, 'a', id); log(s, a.title + '.'); return null;
}
export function worldStatus(s: PapalState, rid: RegionId, wid: string): string | null {
  const w = WORLD_ACTIONS.find((x) => x.id === wid)!; const cd = s.cooldowns['w:' + rid + ':' + wid] ?? 0;
  if (w.full && s.free) return 'Full Game 🔒';
  if (s.regions[rid].ties < 15 && !OPEN_MISSIONS.includes(wid)) return 'Envoys refused: ties under 15';
  if (w.needs && s.regions[rid].pressure !== w.needs) return w.needs === 'persecution' ? 'Only where Christians are persecuted' : 'Only where secularism is rising';
  if (cd > s.turn) return 'Available in ' + (cd - s.turn) + ' month' + (cd - s.turn === 1 ? '' : 's');
  if (s.influence < w.inf) return 'Needs ' + w.inf + ' Influence'; if (s.kpi.treasury < w.cost) return 'Needs €' + w.cost + 'm'; return null;
}
export function doWorld(s: PapalState, rid: RegionId, wid: string): string | null {
  const err = worldStatus(s, rid, wid); if (err) return err; const w = WORLD_ACTIONS.find((x) => x.id === wid)!;
  s.influence = r1(s.influence - w.inf); s.kpi.treasury = r1(s.kpi.treasury - w.cost); applyFx(s, w.fx, w.title, rid);
  s.cooldowns['w:' + rid + ':' + wid] = s.turn + 3; s.stats.world++; note(s, 'w', wid); log(s, w.title + ': ' + REGION_INFO[rid].name + '.'); return null;
}

// ---------- Events ----------
export const eventDef = (id: string, s?: PapalState) => ALL_EVENTS().find((e) => e.id === id) ?? ORD.ORDER_EVENTS.find((e) => e.id === id) ?? (s ? CAU.causeEvent(s, id) : null) ?? CAU.causeEvent({ causes: [] } as unknown as PapalState, id) ?? ({ id, title: 'A cause of canonisation', text: 'This step of the cause has already been decided.', choices: [{ label: 'Continue', fx: {} }] });
function eligible(s: PapalState, e: (typeof EVENTS)[number]) {
  if ((e.pack ?? null) !== (s.pack ?? null) && e.pack) return false; if (!e.pack && s.pack && e.fixedTurn !== undefined) return false;
  if (e.fixedTurn !== undefined || e.chainOnly) return false; if (e.once && s.seen[e.id] !== undefined) return false;
  if (s.seen[e.id] !== undefined && s.turn - s.seen[e.id] < 24) return false; if ((e.minTurn ?? 0) > s.turn - s.pope.startTurn) return false;
  if (e.minKpi && s.kpi[e.minKpi[0]] < e.minKpi[1]) return false; if (e.maxKpi && s.kpi[e.maxKpi[0]] > e.maxKpi[1]) return false; return true;
}
/** Chance of a second matter in a month after the first year (Build 10: more to decide each month, less idle time). */
export const SECOND_MATTER = 0.5;
function drawEvents(s: PapalState) {
  const fixed = ALL_EVENTS().filter((e) => e.fixedTurn === s.turn - s.pope.startTurn && s.seen[e.id] === undefined && (e.pack ?? null) === (s.pack ?? null));
  const q = s.queued ?? []; const due = q.filter((x) => x.at <= s.turn).slice(0, 2); s.queued = q.filter((x) => !due.includes(x));
  for (const x of due) if (!s.pending.some((p) => p.id === x.id) && ALL_EVENTS().some((e) => e.id === x.id)) { s.pending.push({ id: x.id }); s.seen[x.id] = s.turn; }
  const pick = (n: number) => { for (let i = 0; i < n; i++) { const pool = ALL_EVENTS().filter((e) => eligible(s, e) && !s.pending.some((p) => p.id === e.id)); if (!pool.length) return; const urgent = pool.filter((e) => e.maxKpi); const packNew = s.pack ? pool.filter((e) => e.pack === s.pack && s.seen[e.id] === undefined) : []; const src = packNew.length && rand(s) < 0.5 ? packNew : urgent.length && rand(s) < 0.6 ? urgent : pool; const e = src[Math.floor(rand(s) * src.length)]; s.pending.push({ id: e.id }); s.seen[e.id] = s.turn; } };
  for (const e of fixed) { s.pending.push({ id: e.id }); s.seen[e.id] = s.turn; }
  if (!fixed.length && !due.length) pick(s.turn - s.pope.startTurn >= 12 && rand(s) < SECOND_MATTER ? 2 : 1);
}
export function resolveEvent(s: PapalState, id: string, choice: number): string | null {
  const i = s.pending.findIndex((p) => p.id === id); if (i < 0) return 'No such matter.'; const e = eventDef(id, s); const c = e.choices[choice]; if (!c) return 'No such choice.';
  applyFx(s, ORD.orderEventFx(s, e, choice), e.title, e.region); ORD.applyOrderDecision(s, e, choice); CAU.applyCauseDecision(s, id, choice); s.pending.splice(i, 1); if (c.follow) (s.queued ??= []).push({ id: c.follow.id, at: s.turn + c.follow.months }); log(s, e.title + ': ' + c.label + '.'); return null;
}

// ---------- Objectives ----------
function objProgress(s: PapalState, o: { id: string; base: number }): { done: boolean; now: number; target: number } {
  const d = OBJECTIVES.find((x) => x.id === o.id)!;
  if (d.kpi) return { done: s.kpi[d.kpi[0]] >= d.kpi[1], now: s.kpi[d.kpi[0]], target: d.kpi[1] };
  if (d.group) return { done: s.groups[d.group[0]] >= d.group[1], now: s.groups[d.group[0]], target: d.group[1] };
  if (d.stat) { const now = s.stats[d.stat[0]] - o.base; return { done: now >= d.stat[1], now, target: d.stat[1] }; }
  const best = Math.max(...REGION_IDS.map((r) => s.regions[r].ties)); return { done: best >= (d.regionTies ?? 80), now: best, target: d.regionTies ?? 80 };
}
export const objectiveProgress = objProgress;
function fillObjectives(s: PapalState) {
  while (s.objectives.length < 3) { const pool = OBJECTIVES.filter((o) => !s.objectives.some((x) => x.id === o.id) && !objProgress(s, { id: o.id, base: o.stat ? s.stats[o.stat[0]] : 0 }).done); if (!pool.length) return;
    const o = pool[Math.floor(rand(s) * pool.length)]; s.objectives.push({ id: o.id, base: o.stat ? s.stats[o.stat[0]] : 0 }); }
}

// ---------- Turn ----------
function log(s: PapalState, line: string) { s.log.unshift(MONTHS[monthOf(s)] + ' ' + yearOf(s) + ': ' + line); s.log = s.log.slice(0, 60); }
function recordOrderRescue(s: PapalState) {
  for (const k of ['faith', 'unity'] as const) { const h = s.history[k]; if (h.length) h[h.length - 1] = s.kpi[k]; }
}
function pushHistory(s: PapalState) { for (const k of KPI_IDS) { s.history[k].push(s.kpi[k]); s.history[k] = s.history[k].slice(-48); } s.history.approval.push(approval(s)); s.history.approval = s.history.approval.slice(-48); }
export function canAdvance(s: PapalState, fullUnlock: boolean): { ok: boolean; reason?: 'pending' | 'free' | 'ended'; text?: string } {
  if (s.ended) return { ok: false, reason: 'ended', text: s.ended.text };
  if (s.pending.length) return { ok: false, reason: 'pending', text: 'Answer ' + s.pending.length + ' matter' + (s.pending.length > 1 ? 's' : '') + ' first' };
  if (!fullUnlock && s.turn >= FREE_MONTHS) return { ok: false, reason: 'free', text: 'The free edition covers your first ' + FREE_MONTHS + ' months. Unlock the Full Game to continue your pontificate.' };
  return { ok: true };
}
export function advanceMonth(s: PapalState): { lines: string[] } {
  const before = { ...s.kpi }; const drivers: Partial<Record<KpiId, Record<string, number>>> = {}; const lines: string[] = [];
  const add = (k: KpiId, v: number, label: string) => { v = k === 'treasury' ? v : soften(s.kpi[k], v); s.kpi[k] += v; const m = (drivers[k] ??= {}); m[label] = (m[label] ?? 0) + v; };
  tickEconomy(s, add);
  const lvl = s.inc.invest; if (dipChance(lvl) > 0 && rand(s) < dipChance(lvl)) { const loss = r1(2 * (lvl - 2) + Math.max(0, s.kpi.treasury) * 0.01 * (lvl - 2)); add('treasury', -loss, 'Market dip on investments'); add('authority', -1, 'Market dip on investments'); s.fin.dips++; lines.push('Market dip: investments lost €' + loss + 'm'); log(s, 'A market dip cost the Vatican €' + loss + 'm.'); }
  maybeShock(s, lines);
  factionPressure(s, add, lines);
  const inf = influencePerMonth(s); s.influence = clamp(r1(s.influence + inf), 0, 60);
  for (const x of s.drafting) x.left--;
  for (const x of s.drafting.filter((x) => x.left <= 0)) { const d = decree(x.id); applyFx(s, d.fx, d.title); if (d.ongoing) s.ongoing.push({ label: d.title, left: d.ongoing.months, fx: d.ongoing.fx }); s.promulgated.push({ id: d.id, turn: s.turn }); s.stats.decrees++; note(s, 'd', d.id); lines.push('Promulgated: ' + d.title); log(s, 'Promulgated ' + d.title + '.'); }
  s.drafting = s.drafting.filter((x) => x.left > 0);
  for (const o of [...s.objectives]) { if (objProgress(s, o).done) { const d = OBJECTIVES.find((x) => x.id === o.id)!; applyFx(s, d.reward, d.title); s.completed++; s.objectives = s.objectives.filter((x) => x !== o); lines.push('Objective complete: ' + d.title); } }
  s.turn++; if (monthOf(s) === 0) s.pope.age++;
  fillObjectives(s);
  if (s.order) {
    ORD.tickOrder(s, (fx, label) => {
      for (const [k, v] of Object.entries(fx.k ?? {}) as [KpiId, number][]) add(k, v, label);
      if (fx.g) applyFx(s, { g: fx.g }, label);
    }, lines);
    s.kpi.treasury = r1(s.kpi.treasury);
    for (const k of KPI_IDS) if (k !== 'treasury') s.kpi[k] = clamp(r1(s.kpi[k]));
  }
  const deltas: Partial<Record<KpiId, number>> = {}; for (const k of KPI_IDS) deltas[k] = r1(s.kpi[k] - before[k]);
  const top: Partial<Record<KpiId, Driver[]>> = {}; for (const k of KPI_IDS) top[k] = Object.entries(drivers[k] ?? {}).map(([label, value]) => ({ label, value: r1(value) })).filter((d) => d.value !== 0).sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, 3);
  s.report = { turn: s.turn, deltas, drivers: top, lines };
  pushHistory(s);
  // End of a pontificate
  if (ORD.orderResilience(s) && s.order!.helpedReign !== s.popes.length) {
    const o = s.order!;
    if (s.kpi.faith <= 8 || s.kpi.unity <= 8) {
      if (s.kpi.faith <= 8) s.kpi.faith = 15;
      if (s.kpi.unity <= 8) s.kpi.unity = 15;
      o.helpedReign = s.popes.length;
      lines.push(o.name + ' rallied the faithful through prayer and service, helping the Church through a grave crisis.');
      recordOrderRescue(s);
    }
  }
  const age = s.pope.age; const deathChance = age >= 76 ? (age - 75) * 0.0012 : 0;
  const won = trackTriumphs(s, lines); const pm = pushMonths(s); trackPressure(s, lines);
  if (won) { s.triumphs = [...(s.triumphs ?? []), won.id]; s.ended = { reason: 'triumph', text: popeTitle(s.pope) + ' has achieved a historic triumph: ' + won.title + '. ' + won.epilogue }; }
  else if (rand(s) < deathChance) s.ended = { reason: 'death', text: popeTitle(s.pope) + ' has died peacefully at the age of ' + age + '. The bells of St Peter’s toll.' };
  else if ((s.low ?? 0) >= pm) s.ended = { reason: 'pushed', text: 'After ' + pm + ' months of falling support, the cardinals gently asked ' + popeTitle(s.pope) + ' to step aside, and he has resigned.' };
  else if ((s.curiaLow ?? 0) >= pm) s.ended = { reason: 'pushed', text: 'With the Curia in open revolt for ' + pm + ' months, ' + popeTitle(s.pope) + ' has been persuaded to resign.' };
  else if (s.groups.trad < 12 && s.kpi.unity < 30) s.ended = { reason: 'schism', text: 'Traditionalist bishops have broken away in schism. Heartbroken, ' + popeTitle(s.pope) + ' has resigned.' };
  else if (s.kpi.faith <= 8 || s.kpi.unity <= 8 || s.kpi.treasury < -60) s.ended = { reason: 'crisis', text: 'With the Church in crisis, ' + popeTitle(s.pope) + ' has renounced the papacy.' };
  if (s.ended && s.order) s.ended.text += ORD.orderEpilogue(s);
  if (s.ended) s.ended.text += CAU.causeEpilogue(s);
  if (!s.ended) { COL.tickCollege(s, lines); CAU.tickCauses(s, lines); drawEvents(s); ORD.queueOrderEvent(s); }
  else CAU.causesOnSuccession(s);
  return { lines };
}
export function renounce(s: PapalState) { s.ended = { reason: 'renounced', text: popeTitle(s.pope) + ' has freely renounced the papacy.' + ORD.orderEpilogue(s) }; s.pending = []; s.ended.text += CAU.causeEpilogue(s); CAU.causesOnSuccession(s); }
export function legacyScore(s: PapalState) { return Math.round((s.kpi.faith + s.kpi.unity + s.kpi.reach + s.kpi.stability + s.kpi.authority) / 5 + (s.turn - s.pope.startTurn) / 4 + s.completed * 3 + s.stats.decrees * 2 + (s.ended?.reason === 'triumph' ? 50 : 0) + ORD.orderLegacy(s) + COL.collegeLegacy(s) + CAU.causeLegacy(s)); }
export function candidates(s: PapalState): { name: string; origin: RegionId; trait: string; age: number }[] {
  const firsts = ['Matteo', 'Kwame', 'Luis', 'Jan', 'Joseph', 'Antonio', 'Emmanuel', 'Peter', 'Miguel', 'Francis', 'Charles', 'Pietro'], lasts = ['Cardinal Rossi', 'Cardinal Mensah', 'Cardinal Ortega', 'Cardinal Nowak', 'Cardinal Tagle-Cruz', 'Cardinal Bianchi', 'Cardinal Okafor', 'Cardinal Walsh'];
  const traits = Object.keys(TRAITS); const out = []; const seed = s.rng; let x = seed;
  for (let i = 0; i < 3; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; out.push({ name: firsts[x % firsts.length] + ' ' + lasts[(x >> 4) % lasts.length], origin: REGION_IDS[(x >> 8) % 6], trait: traits[(i + (x >> 3)) % traits.length], age: 62 + ((x >> 6) % 12) }); }
  return out;
}
export function successor(s: PapalState, c: { origin: RegionId; trait: string; age: number }, name: string) {
  s.popes.push({ name: s.pope.name, months: s.turn - s.pope.startTurn, legacy: legacyScore(s), reason: s.ended?.reason ?? 'renounced', trait: s.pope.trait });
  s.pope = { name, age: c.age, origin: c.origin, trait: c.trait, startTurn: s.turn }; s.ended = undefined; s.influence = Math.max(s.influence, 10); s.triumph = {}; s.low = 0; s.curiaLow = 0;
  for (const g of GROUP_IDS) s.groups[g] = r1((s.groups[g] + 55) / 2);
  for (const k of ['faith', 'unity', 'stability'] as KpiId[]) s.kpi[k] = Math.max(s.kpi[k], 25);
  if (s.kpi.treasury < 0) s.kpi.treasury = 10;
  s.drafting = []; s.promulgated = []; s.pending = []; COL.afterSuccession(s, (c as { name?: string }).name ?? ""); CAU.causesOnSuccession(s); s.objectives = []; s.negotiation = { used: [], bonus: 0 }; s.draft = { ...s.levers }; s.incDraft = { ...s.inc };
  applyFx(s, TRAITS[c.trait]?.fx ?? {}); fillObjectives(s); s.seen['first-blessing'] = -99; s.pending.push({ id: 'first-blessing' }); log(s, popeTitle(s.pope) + ' elected.');
}
export function shareCard(s: PapalState) { return { title: 'My Pontifex pontificate', text: popeTitle(s.pope) + ' · ' + dateLabel(s) + '\nFaith ' + Math.round(s.kpi.faith) + ' · Unity ' + Math.round(s.kpi.unity) + ' · Reach ' + Math.round(s.kpi.reach) + ' · Authority ' + Math.round(s.kpi.authority) + '\nLegacy score ' + legacyScore(s) + '. Can you guide the Church better? Pontifex: The Papal Dynasty on the App Store: https://apps.apple.com/app/id6846537971' }; }
export function fxList(fx: Fx): { key: string; label: string; v: number }[] {
  const out: { key: string; label: string; v: number }[] = [];
  for (const [k, v] of Object.entries(fx.k ?? {}) as [KpiId, number][]) if (v) out.push({ key: k, label: KPI_INFO[k].short, v });
  for (const [g, v] of Object.entries(fx.g ?? {}) as [GroupId, number][]) if (v) out.push({ key: g, label: GROUP_INFO[g].label, v });
  if (fx.inf) out.push({ key: 'inf', label: 'Influence', v: fx.inf });
  for (const [k, v] of Object.entries(fx.region ?? {})) if (v) out.push({ key: 'r' + k, label: k === 'strength' ? 'Church strength' : k === 'ties' ? 'Diplomatic ties' : 'Religious freedom', v });
  return out;
}
export function serialise(s: PapalState) { return JSON.stringify(s); }
/** Upgrades saves from Build 3 and earlier with the Build 4 finance fields. */
export function migrate(o: PapalState): PapalState { o.inc ??= { ...INCOME_BASE }; o.incDraft ??= { ...o.inc }; o.fin ??= { bonds: [], savings: 0, jubilee: 0, feast: 0, dips: 0 }; o.queued ??= []; o.triumph ??= {}; o.triumphs ??= []; o.codex ??= { d: o.promulgated.map((p) => p.id), a: Object.keys(o.cooldowns).filter((k) => k.startsWith('a:')).map((k) => k.slice(2)), w: [...new Set(Object.keys(o.cooldowns).filter((k) => k.startsWith('w:')).map((k) => k.split(':')[2]))] }; COL.ensureCollege(o); return o; }
export function deserialise(j: string | null): PapalState | null { if (!j) return null; try { const o = JSON.parse(j); return o && o.v === 1 && o.kpi && o.pope ? migrate(o) : null; } catch { return null; } }

// ---------- Strategy layer (Build 9) ----------
/** Below LOCK_LEVEL a power bloc starts locking actions. Approval under PUSH_LEVEL for pushMonths() in a row ends the reign. */
export const LOCK_LEVEL = 30; export const APPROVAL_LOCK = 40; export const PUSH_LEVEL = 38; export const TRIUMPH_HOLD = 12; export const TRIUMPH_MIN_REIGN = 24;
/** Win-path targets shift with difficulty; decree counts do not. */
export const TRIUMPH_SHIFT: Record<Difficulty, number> = { easy: 4, normal: 2, hard: 3 };
export function triumphTarget(s: PapalState, target: number) { return target <= 20 ? target : target + TRIUMPH_SHIFT[s.difficulty]; }
export function pushMonths(s: PapalState) { return s.difficulty === 'easy' ? 9 : s.difficulty === 'hard' ? 4 : 6; }
export type BlocId = 'curia' | 'faithful' | 'powers';
export const BLOC_INFO: Record<BlocId, { label: string; desc: string }> = {
  curia: { label: 'The Curia', desc: 'Clergy, bishops and Curia Unity. Under 35 resentment drains Unity. Under 30 the Curia stalls new decrees, synods and canonisations. Under 22 for too long, the cardinals revolt.' },
  faithful: { label: 'The faithful', desc: 'Approval of the faithful. Under 45 collections fall. Under 40 journeys, audiences and Vatican events are cancelled. Under 38 for too long, the cardinals will gently ask you to step aside.' },
  powers: { label: 'Secular powers', desc: 'Average diplomatic ties. Under 30 hostile governments unsettle the Vatican. In any region with ties under 15, most missions are refused.' },
};
export function blocs(s: PapalState): Record<BlocId, number> {
  return { curia: r1((s.groups.clergy + s.groups.bishops + s.kpi.unity) / 3), faithful: r1(approval(s)), powers: r1(REGION_IDS.reduce((a, r) => a + s.regions[r].ties, 0) / REGION_IDS.length) };
}
const OPEN_MISSIONS = ['ties', 'quiet-diplomacy', 'relief', 'persecution', 'underground-church', 'recall-nuncio', 'concordat'];
function actionLock(s: PapalState, a: ActionDef): string | null {
  const b = blocs(s);
  if ((a.kind === 'journey' || a.kind === 'audience' || a.kind === 'event') && b.faithful < APPROVAL_LOCK) return 'Cancelled: approval under ' + APPROVAL_LOCK + '%';
  if ((a.kind === 'synod' || a.kind === 'canonisation') && b.curia < LOCK_LEVEL) return 'Curia stalling: support under ' + LOCK_LEVEL;
  return null;
}
function factionPressure(s: PapalState, add: (k: KpiId, v: number, label: string) => void, lines: string[]) {
  const b = blocs(s); const sc = s.difficulty === 'easy' ? 0.5 : 1;
  if (b.curia < 35) { add('unity', -0.6 * sc, 'Curia resentment'); if (b.curia < LOCK_LEVEL) lines.push('The Curia is stalling your decrees'); }
  if (b.faithful < 45) add('treasury', -1.5 * sc, 'Collections falling');
  if (b.powers < 30) add('stability', -0.6 * sc, 'Hostile governments');
}
function trackPressure(s: PapalState, lines: string[]) {
  const pm = pushMonths(s); s.low = approval(s) < PUSH_LEVEL ? (s.low ?? 0) + 1 : 0; s.curiaLow = blocs(s).curia < 22 ? (s.curiaLow ?? 0) + 1 : 0;
  if ((s.low ?? 0) >= 2 && (s.low ?? 0) < pm) lines.push('Cardinals are urging you to resign: ' + s.low + ' of ' + pm + ' months under ' + PUSH_LEVEL + '% approval');
  if ((s.curiaLow ?? 0) >= 2 && (s.curiaLow ?? 0) < pm) lines.push('The Curia is close to revolt: ' + s.curiaLow + ' of ' + pm + ' months');
}
const catDone = (s: PapalState, c: DecreeDef['cat']) => s.promulgated.filter((p) => decree(p.id)?.cat === c).length;
const avgReg = (s: PapalState, k: 'strength' | 'ties' | 'freedom') => r1(REGION_IDS.reduce((a, r) => a + s.regions[r][k], 0) / REGION_IDS.length);
export interface TriumphDef { id: string; title: string; desc: string; epilogue: string; conds: { label: string; now: (s: PapalState) => number; target: number }[] }
export const TRIUMPHS: TriumphDef[] = [
  { id: 'unity', title: 'Pope of Unity', desc: 'Heal the Church’s divisions without losing the traditionalists.', epilogue: 'The Church has rarely been so united.', conds: [
    { label: 'Curia Unity', now: (s) => s.kpi.unity, target: 64 }, { label: 'Traditionalists', now: (s) => s.groups.trad, target: 44 }, { label: 'Bishops', now: (s) => s.groups.bishops, target: 64 }, { label: 'Approval', now: (s) => approval(s), target: 61 }] },
  { id: 'mission', title: 'The Missionary Pope', desc: 'Carry the Gospel to every region of the world.', epilogue: 'The Church is stronger on every continent.', conds: [
    { label: 'Global Reach', now: (s) => s.kpi.reach, target: 80 }, { label: 'Weakest region', now: (s) => Math.min(...REGION_IDS.map((r) => s.regions[r].strength)), target: 55 }, { label: 'Average ties', now: (s) => avgReg(s, 'ties'), target: 60 }, { label: 'Mission decrees', now: (s) => catDone(s, 'missions'), target: 8 }] },
  { id: 'reform', title: 'The Reforming Pope', desc: 'Put the Vatican’s house in order, in its finances and its governance.', epilogue: 'Rome is honest, solvent and respected.', conds: [
    { label: 'Stability', now: (s) => s.kpi.stability, target: 70 }, { label: 'Moral Authority', now: (s) => s.kpi.authority, target: 72 }, { label: 'Treasury €m', now: (s) => s.kpi.treasury, target: 80 }, { label: 'Curia decrees', now: (s) => catDone(s, 'curia'), target: 8 }] },
  { id: 'poor', title: 'Pope of the Poor', desc: 'Make the Church a home for the poor, and keep the faith burning.', epilogue: 'The poor know the Church as their own.', conds: [
    { label: 'Faith', now: (s) => s.kpi.faith, target: 74 }, { label: 'Global South', now: (s) => s.groups.south, target: 70 }, { label: 'Laity', now: (s) => s.groups.laity, target: 68 }, { label: 'Charity decrees', now: (s) => catDone(s, 'charity'), target: 8 }] },
  { id: 'peace', title: 'The Peacemaker', desc: 'Win religious freedom and friendship between nations.', epilogue: 'Nations listen when Rome speaks of peace.', conds: [
    { label: 'Average freedom', now: (s) => avgReg(s, 'freedom'), target: 64 }, { label: 'Average ties', now: (s) => avgReg(s, 'ties'), target: 60 }, { label: 'Moral Authority', now: (s) => s.kpi.authority, target: 71 }, { label: 'Peace decrees', now: (s) => catDone(s, 'peace'), target: 8 }] },
];
export function triumphProgress(s: PapalState, t: TriumphDef) { const met = t.conds.filter((c) => c.now(s) >= triumphTarget(s, c.target)).length; return { met, of: t.conds.length, held: s.triumph?.[t.id] ?? 0 }; }
function trackTriumphs(s: PapalState, lines: string[]): TriumphDef | null {
  s.triumph ??= {}; let won: TriumphDef | null = null;
  const early = s.turn - s.pope.startTurn < TRIUMPH_MIN_REIGN;
  for (const t of TRIUMPHS) { const ok = !early && t.conds.every((c) => c.now(s) >= triumphTarget(s, c.target)); const n = ok ? (s.triumph[t.id] ?? 0) + 1 : Math.max(0, (s.triumph[t.id] ?? 0) - 2); s.triumph[t.id] = n;
    if (ok && n === 1) lines.push('Path to triumph open: ' + t.title + '. Hold it for ' + TRIUMPH_HOLD + ' months'); if (n >= TRIUMPH_HOLD && !won) won = t; }
  return won;
}
function note(s: PapalState, k: 'd' | 'a' | 'w', id: string) { s.codex ??= { d: [], a: [], w: [] }; if (!s.codex[k].includes(id)) s.codex[k].push(id); }
export interface Counter { n: number; total: number; locked: number }
export interface Discovery { decrees: Counter; matters: Counter; actions: Counter; missions: Counter; triumphs: Counter }
/** Content counters for the menu: what this dynasty has discovered, against everything in the game. */
export function discovery(s: PapalState | null): Discovery {
  const ev = new Set(EVENTS.filter((e) => !e.pack).map((e) => e.id)); const c = s?.codex ?? { d: [], a: [], w: [] };
  return {
    decrees: { n: c.d.length, total: DECREES.length, locked: DECREES.filter((d) => d.full).length },
    matters: { n: s ? Object.keys(s.seen).filter((k) => ev.has(k)).length : 0, total: EVENTS.length, locked: 0 },
    actions: { n: c.a.length, total: ACTIONS.length, locked: ACTIONS.filter((a) => a.full).length },
    missions: { n: c.w.length, total: WORLD_ACTIONS.length, locked: WORLD_ACTIONS.filter((w) => w.full).length },
    triumphs: { n: new Set(s?.triumphs ?? []).size, total: TRIUMPHS.length, locked: 0 },
  };
}
