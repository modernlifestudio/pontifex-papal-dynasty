// PONTIFEX engine — core types. Pure data; every GameState is JSON-serialisable.
export type EraId = 'apostolic' | 'imperial' | 'medieval' | 'renaissance' | 'modernity' | 'modern' | 'interplanetary' | 'galactic';
export type FactionId = 'cardinals' | 'clergy' | 'faithful' | 'powers' | 'mission' | 'public';
export type Difficulty = 'easy' | 'normal' | 'hard';
export type PopeTrait = 'reformer' | 'traditionalist' | 'diplomat' | 'scholar' | 'missionary' | 'administrator' | 'builder' | 'strategist' | 'spiritual' | 'preacher' | 'conservative' | 'pragmatist' | 'visionary';
export type MethodId = 'missionaries' | 'education' | 'healthcare' | 'culture' | 'diplomacy' | 'orders' | 'communications' | 'pilgrimage' | 'localChurch';
export type ChurchStage = 'none' | 'mission' | 'prefecture' | 'vicariate' | 'diocese' | 'province';
export type PolicyArea = 'theology' | 'liturgy' | 'clergy' | 'governance' | 'education' | 'charity' | 'evangelisation' | 'diplomacy' | 'integrity' | 'future';
export type DocumentType = 'encyclical' | 'exhortation' | 'constitution' | 'motuProprio' | 'declaration' | 'pastoralLetter';
export type Historicity = 'historical' | 'fictional' | 'alternate';

// ---------- Effects & conditions (shared by all content) ----------
export interface Effects {
  ind?: Record<string, number>;      // indicator deltas
  fac?: Partial<Record<FactionId, number>>; // faction satisfaction deltas
  treasury?: number;                 // immediate treasury delta (in ducats-equivalent "talents")
  debt?: number;
  region?: Partial<Record<'catholics' | 'participation' | 'religiousFreedom' | 'govAttitude' | 'missionaryPresence' | 'education' | 'charity' | 'rapport' | 'publicOpinion', number>>; // applied to bound region
  setFlags?: string[];
  clearFlags?: string[];
  power?: { attitude?: number; relation?: number }; // applied to bound power
  character?: { loyalty?: number; reputation?: number }; // bound character
  delayed?: { turns: number; effects: Effects; note?: string }[];
  next?: { event: string; turns: number }[];   // schedule follow-on event
  chronicle?: string;                // chronicle line override
}
export interface Condition {
  eras?: EraId[];
  minYear?: number; maxYear?: number;
  ind?: Record<string, [number, number]>;
  fac?: Partial<Record<FactionId, [number, number]>>;
  treasury?: [number, number];
  debtAbove?: number;
  flags?: string[]; notFlags?: string[];
  policy?: Record<string, string>;   // policyId -> required position
  popeTraits?: PopeTrait[];
  regionStage?: ChurchStage[];       // a bound region must be at one of these stages
  regionKind?: RegionKind[];
  regionGovBelow?: number; regionFreedomBelow?: number; regionCatholicsAbove?: number; regionMethod?: MethodId[];
  needsPower?: boolean;
}

// ---------- Content ----------
export interface EraDef { id: EraId; name: string; start: number; end: number; turnYears: number; summary: string; election: string; media: string[]; theme: 'parchment' | 'scifi'; }
export type RegionKind = 'earth' | 'lunar' | 'mars' | 'orbital' | 'outer' | 'exoplanet';
export interface RegionDef {
  id: string; kind: RegionKind; x: number; y: number; // map coords on 1000x500 canvas per map layer
  names: { from: number; name: string }[]; // era-appropriate naming (no anachronistic borders)
  pop: { year: number; millions: number }[]; // population anchors, interpolated
  landscape: string; availableFrom: number; startCatholicPct?: { year: number; pct: number }[];
  baseFreedom: number; baseGov: number; notes: string;
}
export interface MethodDef { id: MethodId; name: string; minYear: number; costPerLevel: number; personnelPerLevel: number; desc: string; actions: string[]; }
export interface PolicyOption { id: string; label: string; desc: string; mod: Record<string, number>; fac: Partial<Record<FactionId, number>>; }
export interface PolicyDef { id: string; area: PolicyArea; name: string; desc: string; minYear: number; maxYear?: number; cost: number; turns: number; options: PolicyOption[]; default: string; doctrineNote?: string; risk?: string; }
export interface ProjectDef { id: string; name: string; kind: string; cost: number; turns: number; minYear: number; maxYear?: number; regionKind?: RegionKind[]; region?: string; upkeep: number; effects: Effects; regionEffects?: Effects['region']; historicity: Historicity; desc: string; }
export interface MilestoneDef { id: string; year: number; title: string; desc: string; historicity: Historicity; effects?: Effects; condition?: Condition; }
export interface CharacterDef { id: string; name: string; born: number; died?: number; role: CharRole; region: string; traits: PopeTrait[]; theology: number; politics: number; abilities: { admin: number; diplomacy: number; leadership: number; learning: number }; faction: FactionId; historicity: Historicity; bio: string; papabile?: boolean; }
export type CharRole = 'cardinal' | 'bishop' | 'curia' | 'diplomat' | 'superior' | 'missionary' | 'adviser' | 'scholar' | 'ruler' | 'benefactor' | 'presbyter';
export interface Choice { id: string; label: string; desc?: string; effects: Effects; tags?: string[]; requires?: Condition; costTreasury?: number; }
export interface EventDef {
  id: string; kind: 'decision' | 'crisis' | 'chain' | 'diplomatic' | 'conclave' | 'correspondence';
  title: string; text: string; condition: Condition; choices: Choice[];
  weight?: number; cooldown?: number; once?: boolean; chain?: { id: string; stage: number }; sender?: CharRole; regionBind?: boolean; powerBind?: boolean;
  historicity: Historicity; art: string; routine?: boolean;
}
export interface PowerDef { id: string; name: string; from: number; to: number; attitude: number; freedom: number; priorities: string[]; leaderTitle: string; regions: string[]; kind: 'empire' | 'kingdom' | 'state' | 'bloc' | 'polity'; historicity: Historicity; }
export interface ConclaveScenarioDef { id: string; title: string; text: string; condition: Condition; modifiers: { rounds?: number; ageBias?: number; reformBias?: number; outsiderChance?: number; powerVeto?: boolean; unityHit?: number; compromise?: boolean }; historicity: Historicity; }
export interface ScenarioDef { id: string; name: string; year: number; desc: string; popeName: string; popeTraits: PopeTrait[]; popeAge: number; treasury: number; debt: number; indicators: Record<string, number>; factions: Record<FactionId, number>; flags: string[]; policies?: Record<string, string>; historicity: Historicity; }
export interface AchievementDef { id: string; name: string; desc: string; }
export interface ContentDB {
  eras: EraDef[]; regions: RegionDef[]; methods: MethodDef[]; policies: PolicyDef[]; projects: ProjectDef[]; milestones: MilestoneDef[];
  characters: CharacterDef[]; events: EventDef[]; powers: PowerDef[]; conclaves: ConclaveScenarioDef[]; scenarios: ScenarioDef[]; achievements: AchievementDef[];
  names: Record<string, string[]>; // name pools by region group for procedurally generated minor clergy (clearly labelled as generated)
}

// ---------- Runtime state ----------
export interface Pope { id: string; name: string; regnalName: string; age: number; health: number; traits: PopeTrait[]; theology: number; politics: number; abilities: { admin: number; diplomacy: number; leadership: number; learning: number }; electedYear: number; reputation: number; achievements: string[]; factionRel: Record<FactionId, number>; }
export interface Character { id: string; defId?: string; name: string; age: number; role: CharRole; region: string; traits: PopeTrait[]; theology: number; politics: number; abilities: Pope['abilities']; loyalty: number; ambition: number; reputation: number; faction: FactionId; office?: string; cardinal: boolean; alive: boolean; memory: { turn: number; tag: string; sentiment: number }[]; relationships: Record<string, number>; generated: boolean; historicity: Historicity; }
export interface FactionState { satisfaction: number; influence: number; memory: { turn: number; note: string; delta: number }[]; lowTurns: number; leader?: string; }
export interface RegionState { id: string; population: number; catholics: number; participation: number; clergy: number; dioceses: number; stage: ChurchStage; missionaryPresence: number; religiousFreedom: number; govAttitude: number; education: number; charity: number; rapport: number; publicOpinion: number; institutions: string[]; strategy?: { method: MethodId; level: number; personnel: number; since: number }; history: string[]; stageProgress: number; }
export interface PolicyState { position: string; pending?: string; turnsLeft: number; since: number; setByPope: string; history: { turn: number; from: string; to: string; pope: string }[]; }
export interface ProjectState { defId: string; region?: string; progress: number; funded: number; started: number; startedBy: string; stalledTurns: number; status: 'active' | 'complete' | 'cancelled'; }
export interface PowerState { id: string; attitude: number; relation: number; freedom: number; leader: string; agreements: string[]; memory: { turn: number; note: string; delta: number }[]; envoy: boolean; }
export interface PendingEvent { uid: string; eventId: string; region?: string; power?: string; character?: string; turn: number; }
export interface ScheduledEffect { dueTurn: number; effects: Effects; note: string; region?: string; power?: string; character?: string; }
export interface ScheduledEvent { dueTurn: number; eventId: string; region?: string; power?: string; character?: string; }
export interface ChronicleEntry { turn: number; year: number; pope: string; text: string; kind: 'decision' | 'milestone' | 'succession' | 'project' | 'policy' | 'mission' | 'crisis' | 'diplomacy' | 'document' | 'council' | 'finance' | 'era'; historicity: Historicity; }
export interface Council { id: string; name: string; kind: 'council' | 'synod'; agenda: string[]; participants: string[]; funding: number; advisers: string[]; turnsLeft: number; opened: number; result?: { accepted: string[]; rejected: string[]; support: number }; }
export interface DocumentIssued { id: string; type: DocumentType; title: string; area: PolicyArea; stance: number; turn: number; pope: string; impact: number; }
export interface TurnReport { turn: number; year: number; lines: string[]; headlines: string[]; income: number; expenditure: number; }
export interface Finance { treasury: number; debt: number; investments: number; reserves: number; priorities: Record<SpendCategory, number>; lastIncome: Record<string, number>; lastExpense: Record<string, number>; interestRate: number; }
export type SpendCategory = 'administration' | 'formation' | 'missions' | 'charity' | 'education' | 'healthcare' | 'maintenance' | 'diplomacy' | 'research' | 'communications';
export interface GameState {
  version: number; seed: number; rng: number; turn: number; year: number; era: EraId; difficulty: Difficulty; scenario: string;
  pope: Pope; popes: { name: string; from: number; to: number; traits: PopeTrait[]; legacy: number }[];
  ind: Record<string, number>; factions: Record<FactionId, FactionState>;
  regions: Record<string, RegionState>; characters: Record<string, Character>; powers: Record<string, PowerState>;
  policies: Record<string, PolicyState>; projects: ProjectState[]; finance: Finance;
  pending: PendingEvent[]; seen: Record<string, number>; seenCount: Record<string, number>; scheduledEffects: ScheduledEffect[]; scheduledEvents: ScheduledEvent[];
  flags: string[]; chronicle: ChronicleEntry[]; milestones: string[]; achievements: string[]; documents: DocumentIssued[]; councils: Council[];
  reports: TurnReport[]; headlines: string[]; delegate: boolean; delegateTo?: string; settings: { sound: boolean; haptics: boolean };
  conclave?: ConclaveState; gameOver?: { reason: string; turn: number }; uidCounter: number; failureWatch: Record<string, number>;
}
export interface ConclaveState { scenario?: string; electors: string[]; candidates: string[]; rounds: { tallies: Record<string, number> }[]; winner?: string; mechanism: string; lobbyUsed: boolean; favoured?: string; }
