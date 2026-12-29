export type KpiId = 'faith' | 'treasury' | 'unity' | 'reach' | 'stability' | 'authority';
export type GroupId = 'laity' | 'clergy' | 'bishops' | 'youth' | 'south' | 'trad';
export type LeverId = 'charity' | 'missions' | 'seminaries' | 'heritage' | 'media' | 'curia';
export type RegionId = 'europe' | 'latam' | 'africa' | 'asia' | 'namerica' | 'mideast';
export type RegionStat = 'strength' | 'ties' | 'freedom';
export type Pressure = 'none' | 'secularism' | 'persecution';
export type DecreeCat = 'doctrine' | 'charity' | 'missions' | 'curia' | 'peace';
export type ActionKind = 'journey' | 'canonisation' | 'audience' | 'synod' | 'event' | 'media';
export type IncomeId = 'pence' | 'museums' | 'levy' | 'invest';
export type StreamId = 'pence' | 'museums' | 'dioceses' | 'investments' | 'feasts';
export interface Finance { bonds: { left: number; pay: number }[]; savings: number; jubilee: number; feast: number; dips: number }
export type Difficulty = 'easy' | 'normal' | 'hard';
export type StatId = 'decrees' | 'journeys' | 'synods' | 'canonisations' | 'world' | 'budgets' | 'actions';
export interface Fx { k?: Partial<Record<KpiId, number>>; g?: Partial<Record<GroupId, number>>; inf?: number; region?: Partial<Record<RegionStat, number>>; regionId?: RegionId; age?: number }
export interface DecreeDef { id: string; cat: DecreeCat; kind: string; title: string; summary: string; inf: number; cost: number; months: number; fx: Fx; ongoing?: { months: number; fx: Fx }; tags: DecreeCat[]; full?: boolean }
export interface ActionDef { id: string; kind: ActionKind; title: string; desc: string; inf: number; cost: number; cd: number; fx: Fx; months?: number[]; full?: boolean }
export interface WorldActionDef { id: string; title: string; desc: string; inf: number; cost: number; fx: Fx; needs?: Pressure; full?: boolean }
export type CharismId = 'teaching' | 'missions' | 'poor' | 'contemplation';
export type PatronId = 'mary' | 'joseph' | 'benedict' | 'francis' | 'catherine' | 'therese';
export type OrderSupport = 'modest' | 'regular' | 'generous';
export interface ReligiousOrder {
  name: string; charism: CharismId; patron: PatronId; founder: string; founded: number; foundedYear: number;
  members: number; houses: number; support: OrderSupport; lastErrand?: number; eventsSeen: number; helpedReign?: number;
}
export interface EventDef { id: string; title: string; text: string; choices: { label: string; fx: Fx; follow?: { id: string; months: number }; members?: number }[]; chainOnly?: boolean; region?: RegionId; minTurn?: number; once?: boolean; fixedTurn?: number; minKpi?: [KpiId, number]; maxKpi?: [KpiId, number]; pack?: string }
export interface ObjectiveDef { id: string; title: string; kpi?: [KpiId, number]; group?: [GroupId, number]; stat?: [StatId, number]; regionTies?: number; reward: Fx }
export interface Region { strength: number; ties: number; freedom: number; pressure: Pressure }
export interface Driver { label: string; value: number }
export interface Pope { name: string; age: number; origin: RegionId; trait: string; startTurn: number }
export interface PastPope { name: string; months: number; legacy: number; reason: string; trait?: string }
export interface PapalState {
  v: 1; rng: number; turn: number; startYear: number; difficulty: Difficulty;
  pope: Pope; popes: PastPope[];
  kpi: Record<KpiId, number>; groups: Record<GroupId, number>; influence: number;
  levers: Record<LeverId, number>; draft: Record<LeverId, number>; inc: Record<IncomeId, number>; incDraft: Record<IncomeId, number>; fin: Finance; negotiation: { used: string[]; bonus: number }; budgetTried: number;
  drafting: { id: string; left: number }[]; promulgated: { id: string; turn: number }[];
  ongoing: { label: string; left: number; fx: Fx }[];
  regions: Record<RegionId, Region>;
  cooldowns: Record<string, number>; pending: { id: string }[]; seen: Record<string, number>; queued?: { id: string; at: number }[];
  objectives: { id: string; base: number }[]; stats: Record<StatId, number>; completed: number;
  history: Record<KpiId | 'approval', number[]>;
  report: { turn: number; deltas: Partial<Record<KpiId, number>>; drivers: Partial<Record<KpiId, Driver[]>>; lines: string[] } | null;
  log: string[]; ended?: { reason: 'death' | 'crisis' | 'renounced' | 'pushed' | 'schism' | 'triumph'; text: string };
  /** Build 9 strategy layer. free: the free edition is active (Full Game content locked). low/curiaLow: consecutive months under the push-out lines. triumph: months each win path has been held. */
  free?: boolean; low?: number; curiaLow?: number; triumph?: Record<string, number>; triumphs?: string[]; codex?: { d: string[]; a: string[]; w: string[] };
  /** 1.1.0 scenario pack this pontificate belongs to (absent for the standard game). */ pack?: string;
  /** 1.4.0 Full Game: a religious order founded by the Pope, continuing through the dynasty. */ order?: ReligiousOrder;
  /** 1.5.0 Full Game: the College of Cardinals, whose leanings and loyalty shape the next conclave. */ college?: import('./college').College;
  /** 1.5.0 Full Game: causes of canonisation, continuing through the dynasty. */ causes?: import('./causes').Cause[];
}
