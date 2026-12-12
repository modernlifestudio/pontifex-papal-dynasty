import type { GameState } from './types';

export type IndicatorCategory = 'population' | 'clergy' | 'governance' | 'mission' | 'education' | 'diplomacy' | 'finance' | 'future';
export interface IndicatorDef { key: string; label: string; cat: IndicatorCategory; kind: 'stock' | 'count' | 'money' | 'derived'; unit?: string; desc: string; }

const S = (key: string, label: string, cat: IndicatorCategory, desc: string): IndicatorDef => ({ key, label, cat, kind: 'stock', desc });
const C = (key: string, label: string, cat: IndicatorCategory, unit: string, desc: string): IndicatorDef => ({ key, label, cat, kind: 'count', unit, desc });
const M = (key: string, label: string, desc: string): IndicatorDef => ({ key, label, cat: 'finance', kind: 'money', unit: 'talents', desc });
const Dv = (key: string, label: string, cat: IndicatorCategory, unit: string, desc: string): IndicatorDef => ({ key, label, cat, kind: 'derived', unit, desc });

export const INDICATORS: IndicatorDef[] = [
  // Population & participation (10)
  Dv('catholicPopulation', 'Global Catholic population', 'population', 'million', 'Sum of Catholics across all regions.'),
  S('massParticipation', 'Mass participation', 'population', 'Share of Catholics regularly attending the Eucharist.'),
  S('religiousParticipation', 'Religious participation', 'population', 'Wider devotional and parish involvement.'),
  S('communityGrowth', 'Catholic community growth', 'population', 'Momentum of new baptisms and receptions.'),
  S('sacramentalLife', 'Sacramental life', 'population', 'Access to confession, confirmation, marriage and the sacraments.'),
  S('youthEngagement', 'Youth engagement', 'population', 'Involvement of the young in Church life.'),
  S('familyCatechesis', 'Family catechesis', 'population', 'Faith formation handed on in the home and parish.'),
  S('devotionalLife', 'Devotional life', 'population', 'Popular piety, pilgrimage and prayer.'),
  S('conversionRate', 'Reception of converts', 'population', 'Adults freely seeking baptism or reception.'),
  S('lapsation', 'Lapsation', 'population', 'Drift of baptised Catholics away from practice (lower is better).'),
  // Clergy & institutions (12)
  C('priests', 'Priests', 'clergy', 'thousand', 'Ordained priests worldwide.'),
  C('bishops', 'Bishops', 'clergy', 'count', 'Bishops in communion with Rome.'),
  Dv('dioceses', 'Dioceses', 'clergy', 'count', 'Established dioceses across all regions.'),
  C('parishes', 'Parishes', 'clergy', 'thousand', 'Parishes and organised communities.'),
  S('vocations', 'Vocations', 'clergy', 'Men and women discerning priesthood and religious life.'),
  S('seminaryCapacity', 'Seminary capacity', 'clergy', 'Formation places available.'),
  S('religiousOrders', 'Religious orders', 'clergy', 'Strength of monastic, mendicant and apostolic orders.'),
  S('religiousVocations', 'Religious vocations', 'clergy', 'Entrants to religious life.'),
  S('adminCapacity', 'Administrative capacity', 'clergy', 'Ability of the Church to run its institutions.'),
  S('clergyMorale', 'Clergy morale', 'clergy', 'Spirit and wellbeing of priests and religious.'),
  S('clergyFormation', 'Clergy formation', 'clergy', 'Quality of priestly education.'),
  S('monasticLife', 'Monastic life', 'clergy', 'Vitality of contemplative communities.'),
  // Governance (12)
  S('curiaEfficiency', 'Curia efficiency', 'governance', 'Speed and competence of central administration.'),
  S('integrity', 'Institutional integrity', 'governance', 'Honesty and justice within Church structures.'),
  S('transparency', 'Financial transparency', 'governance', 'Openness of accounts and decisions.'),
  S('publicTrust', 'Public trust', 'governance', 'Confidence of the faithful and the world in Church leadership.'),
  S('unity', 'Church unity', 'governance', 'Communion between factions, regions and rites.'),
  S('approval', 'Leadership approval', 'governance', 'Standing of the current Pope.'),
  S('canonicalOrder', 'Canonical order', 'governance', 'Coherence of Church law and discipline.'),
  S('collegiality', 'Collegiality', 'governance', 'Bishops and Pope governing in communion.'),
  S('doctrinalClarity', 'Doctrinal clarity', 'governance', 'Clear teaching of what the Church holds.'),
  S('liturgicalVitality', 'Liturgical vitality', 'governance', 'Beauty and reverence of worship.'),
  S('safeguarding', 'Safeguarding', 'governance', 'Protection of the vulnerable and accountability for abuse.'),
  S('corruption', 'Corruption', 'governance', 'Simony, nepotism and graft (lower is better).'),
  // Mission (9)
  S('missionaryPresence', 'Missionary presence', 'mission', 'Missionaries active in the field.'),
  Dv('newCommunities', 'Organised local Churches', 'mission', 'count', 'Regions with at least a mission.'),
  S('missionaryEffectiveness', 'Missionary effectiveness', 'mission', 'How well missions take root.'),
  Dv('regionalEvangelisation', 'Regional evangelisation', 'mission', '%', 'Catholic share of world population.'),
  S('localClergy', 'Local clergy development', 'mission', 'Native-born clergy leading local Churches.'),
  S('inculturation', 'Inculturation', 'mission', 'Faith expressed through local cultures.'),
  S('scriptureTranslation', 'Scripture translation', 'mission', 'Scripture and catechesis in local languages.'),
  S('missionaryVocations', 'Missionary vocations', 'mission', 'Volunteers for overseas mission.'),
  S('persecution', 'Persecution pressure', 'mission', 'Hostility against Catholics (lower is better).'),
  // Education & charity (10)
  S('education', 'Catholic education', 'education', 'Schools and catechetical institutions.'),
  S('universities', 'University development', 'education', 'Higher learning under Church patronage.'),
  S('healthcare', 'Healthcare provision', 'education', 'Hospitals and medical missions.'),
  S('charity', 'Charitable reach', 'education', 'Breadth of works of mercy.'),
  S('povertyRelief', 'Poverty relief', 'education', 'Aid reaching the poorest.'),
  S('socialImpact', 'Social impact', 'education', 'Influence of Catholic social teaching.'),
  S('scholarship', 'Theological scholarship', 'education', 'Depth of theology and philosophy.'),
  S('libraries', 'Libraries & archives', 'education', 'Preservation of learning.'),
  S('refugeeSupport', 'Refugee support', 'education', 'Care for the displaced.'),
  S('disasterResponse', 'Disaster response', 'education', 'Readiness to relieve catastrophe.'),
  // Diplomacy & reputation (9)
  S('diplomacy', 'Diplomatic relations', 'diplomacy', 'Quality of relations with world powers.'),
  S('religiousFreedom', 'Religious freedom', 'diplomacy', 'Liberty for Catholics worldwide.'),
  S('influence', 'International influence', 'diplomacy', 'Weight of the Holy See in world affairs.'),
  S('reputation', 'Public reputation', 'diplomacy', 'How the Church is seen by society.'),
  S('legitimacy', 'Political legitimacy', 'diplomacy', 'Recognition of the Holy See as a sovereign actor.'),
  S('ecumenism', 'Ecumenism', 'diplomacy', 'Relations with other Christian communities.'),
  S('interreligious', 'Interreligious dialogue', 'diplomacy', 'Respectful relations with other religions.'),
  S('mediaReach', 'Media reach', 'diplomacy', 'Ability to communicate the Church message.'),
  S('patronage', 'Cultural patronage', 'diplomacy', 'Sacred art, music and architecture.'),
  // Finance (8)
  M('treasury', 'Treasury balance', 'Liquid funds of the papal administration.'),
  M('income', 'Income', 'Income last turn.'),
  M('expenditure', 'Expenditure', 'Expenditure last turn.'),
  M('debt', 'Debt', 'Outstanding borrowing.'),
  M('investments', 'Investments', 'Invested endowment.'),
  M('projectCommitments', 'Project commitments', 'Remaining cost of active projects.'),
  M('reserves', 'Financial reserves', 'Ring-fenced emergency reserve.'),
  S('creditworthiness', 'Creditworthiness', 'finance', 'Willingness of lenders to extend credit.'),
  // Science & future (4)
  S('science', 'Scientific engagement', 'future', 'Dialogue between faith and science.'),
  Dv('offWorld', 'Off-world Catholic presence', 'future', 'million', 'Catholics beyond Earth.'),
  S('aiEthics', 'Technology & bioethics leadership', 'future', 'Moral voice on technology.'),
  S('cohesion', 'Interplanetary cohesion', 'future', 'Communion across worlds despite distance.'),
];
export const INDICATOR_KEYS = INDICATORS.map((d) => d.key);
export const STOCK_KEYS = INDICATORS.filter((d) => d.kind === 'stock').map((d) => d.key);
export const INVERTED = new Set(['lapsation', 'corruption', 'persecution']);

/** Causal web: each stock indicator drifts toward a target built from its drivers (deviation from 50). */
export const LINKS: Record<string, Record<string, number>> = {
  massParticipation: { sacramentalLife: 0.3, liturgicalVitality: 0.2, publicTrust: 0.15, _priestRatio: 0.2, persecution: -0.1 },
  religiousParticipation: { devotionalLife: 0.3, massParticipation: 0.3, youthEngagement: 0.15 },
  communityGrowth: { missionaryEffectiveness: 0.25, conversionRate: 0.25, familyCatechesis: 0.15, lapsation: -0.2 },
  sacramentalLife: { _priestRatio: 0.45, clergyMorale: 0.15, persecution: -0.15 },
  youthEngagement: { education: 0.3, mediaReach: 0.2, reputation: 0.15, lapsation: -0.1 },
  familyCatechesis: { education: 0.2, religiousParticipation: 0.3, scriptureTranslation: 0.1 },
  devotionalLife: { patronage: 0.2, religiousOrders: 0.2, liturgicalVitality: 0.2 },
  conversionRate: { reputation: 0.2, inculturation: 0.2, charity: 0.15, religiousFreedom: 0.15 },
  lapsation: { publicTrust: -0.3, youthEngagement: -0.2, corruption: 0.2, safeguarding: -0.15 },
  vocations: { seminaryCapacity: 0.25, clergyMorale: 0.2, familyCatechesis: 0.2, youthEngagement: 0.1, publicTrust: 0.1 },
  seminaryCapacity: { _formationSpend: 0.4, universities: 0.15 },
  religiousOrders: { religiousVocations: 0.35, monasticLife: 0.2, _freedomOfOrders: 0.15 },
  religiousVocations: { devotionalLife: 0.25, religiousOrders: 0.15, youthEngagement: 0.15 },
  adminCapacity: { curiaEfficiency: 0.3, _adminSpend: 0.3, corruption: -0.15 },
  clergyMorale: { _formationSpend: 0.15, collegiality: 0.15, approval: 0.15, publicTrust: 0.1 },
  clergyFormation: { seminaryCapacity: 0.3, scholarship: 0.2, universities: 0.1 },
  monasticLife: { religiousOrders: 0.3, devotionalLife: 0.15 },
  curiaEfficiency: { adminCapacity: 0.25, corruption: -0.25, _popeAdmin: 0.2 },
  integrity: { transparency: 0.25, safeguarding: 0.2, corruption: -0.3 },
  transparency: { curiaEfficiency: 0.15, integrity: 0.2 },
  publicTrust: { integrity: 0.3, safeguarding: 0.2, reputation: 0.2, charity: 0.1 },
  unity: { collegiality: 0.2, doctrinalClarity: 0.15, _factionHarmony: 0.35 },
  approval: { _popeLeadership: 0.25, publicTrust: 0.2, _factionMean: 0.3 },
  canonicalOrder: { curiaEfficiency: 0.2, doctrinalClarity: 0.2, unity: 0.15 },
  collegiality: { unity: 0.2, _popeDiplomacy: 0.15 },
  doctrinalClarity: { scholarship: 0.3, _popeLearning: 0.15, unity: 0.1 },
  liturgicalVitality: { patronage: 0.2, clergyFormation: 0.2, devotionalLife: 0.15 },
  safeguarding: { integrity: 0.25, transparency: 0.2 },
  corruption: { transparency: -0.3, integrity: -0.25, _wealth: 0.2 },
  missionaryPresence: { _missionSpend: 0.35, missionaryVocations: 0.3 },
  missionaryEffectiveness: { inculturation: 0.25, scriptureTranslation: 0.2, localClergy: 0.15, religiousFreedom: 0.15 },
  localClergy: { seminaryCapacity: 0.2, education: 0.15, inculturation: 0.15, _matureChurches: 0.25 },
  inculturation: { scriptureTranslation: 0.25, scholarship: 0.1, localClergy: 0.2 },
  scriptureTranslation: { scholarship: 0.3, mediaReach: 0.15, religiousOrders: 0.1 },
  missionaryVocations: { vocations: 0.3, religiousOrders: 0.2, devotionalLife: 0.1 },
  persecution: { religiousFreedom: -0.4, diplomacy: -0.2, reputation: -0.1 },
  education: { _educationSpend: 0.35, religiousOrders: 0.15, universities: 0.1 },
  universities: { education: 0.2, scholarship: 0.25, _researchSpend: 0.15 },
  healthcare: { _healthSpend: 0.4, religiousOrders: 0.15, science: 0.1 },
  charity: { _charitySpend: 0.35, religiousParticipation: 0.15, religiousOrders: 0.1 },
  povertyRelief: { charity: 0.4, socialImpact: 0.15 },
  socialImpact: { charity: 0.2, scholarship: 0.15, influence: 0.2 },
  scholarship: { universities: 0.3, libraries: 0.2, _popeLearning: 0.1 },
  libraries: { universities: 0.2, monasticLife: 0.2, _researchSpend: 0.15 },
  refugeeSupport: { charity: 0.3, healthcare: 0.1, diplomacy: 0.1 },
  disasterResponse: { charity: 0.25, healthcare: 0.2, adminCapacity: 0.15 },
  diplomacy: { _diplomacySpend: 0.25, _popeDiplomacy: 0.2, _powersMean: 0.3 },
  religiousFreedom: { _powersFreedom: 0.5, diplomacy: 0.15 },
  influence: { diplomacy: 0.25, legitimacy: 0.2, reputation: 0.15, mediaReach: 0.1 },
  reputation: { publicTrust: 0.25, charity: 0.15, safeguarding: 0.15, mediaReach: 0.1, corruption: -0.15 },
  legitimacy: { diplomacy: 0.3, canonicalOrder: 0.15, influence: 0.1 },
  ecumenism: { collegiality: 0.15, scholarship: 0.1, diplomacy: 0.1 },
  interreligious: { diplomacy: 0.15, inculturation: 0.15, reputation: 0.1 },
  mediaReach: { _commsSpend: 0.4, _eraMedia: 0.2 },
  patronage: { _wealth: 0.25, _maintenanceSpend: 0.2 },
  creditworthiness: { _debtBurden: -0.4, transparency: 0.2, _wealth: 0.15 },
  science: { universities: 0.25, scholarship: 0.15, _researchSpend: 0.15 },
  aiEthics: { science: 0.3, scholarship: 0.2, doctrinalClarity: 0.1 },
  cohesion: { mediaReach: 0.2, collegiality: 0.25, _offworldClergy: 0.2, unity: 0.15 },
};

export const clamp = (v: number, lo = 0, hi = 100) => (v < lo ? lo : v > hi ? hi : v);

export function pseudoDrivers(s: GameState, spendShare: Record<string, number>): Record<string, number> {
  const cath = Math.max(0.0001, s.ind.catholicPopulation);
  const ratio = (s.ind.priests * 1000) / (cath * 1e6); // priests per Catholic
  const factions = Object.values(s.factions).map((f) => f.satisfaction);
  const fmean = factions.reduce((a, b) => a + b, 0) / factions.length;
  const spread = Math.max(...factions) - Math.min(...factions);
  const powers = Object.values(s.powers);
  const pMean = powers.length ? powers.reduce((a, p) => a + p.relation, 0) / powers.length : 50;
  const pFree = powers.length ? powers.reduce((a, p) => a + p.freedom, 0) / powers.length : 50;
  const mature = Object.values(s.regions).filter((r) => r.stage === 'diocese' || r.stage === 'province').length;
  const active = Object.values(s.regions).filter((r) => r.stage !== 'none').length || 1;
  const offworld = Object.values(s.regions).filter((r) => r.id.startsWith('x-') && r.clergy > 0).length;
  const mediaByEra: Record<string, number> = { apostolic: 25, imperial: 30, medieval: 35, renaissance: 50, modernity: 60, modern: 75, interplanetary: 70, galactic: 65 };
  const sp = (k: string) => clamp(50 + (spendShare[k] ?? 0) * 400 - 40);
  const wealth = clamp(50 + Math.log10(Math.max(1, s.finance.treasury + s.finance.investments) / 500) * 25);
  const burden = clamp(50 + (s.finance.debt / Math.max(200, s.ind.income * 4)) * 50 - 25);
  const orderFreedom = s.policies['orders-autonomy']?.position === 'free' ? 70 : 50;
  return {
    _priestRatio: clamp(30 + Math.log10(Math.max(1e-6, ratio) / 1e-4) * 30),
    _formationSpend: sp('formation'), _adminSpend: sp('administration'), _missionSpend: sp('missions'), _educationSpend: sp('education'),
    _healthSpend: sp('healthcare'), _charitySpend: sp('charity'), _researchSpend: sp('research'), _diplomacySpend: sp('diplomacy'), _commsSpend: sp('communications'), _maintenanceSpend: sp('maintenance'),
    _popeAdmin: s.pope.abilities.admin * 10, _popeLeadership: s.pope.abilities.leadership * 10, _popeDiplomacy: s.pope.abilities.diplomacy * 10, _popeLearning: s.pope.abilities.learning * 10,
    _factionMean: fmean, _factionHarmony: clamp(100 - spread * 1.1 - Math.max(0, 50 - fmean)), _powersMean: pMean, _powersFreedom: pFree,
    _matureChurches: clamp(30 + (mature / active) * 70), _eraMedia: mediaByEra[s.era], _wealth: wealth, _debtBurden: burden, _freedomOfOrders: orderFreedom,
    _offworldClergy: clamp(20 + offworld * 8),
  };
}

/** Advance the stock indicators one turn toward their causal targets, plus persistent policy/project modifiers. */
export function stepIndicators(s: GameState, spendShare: Record<string, number>, modifiers: Record<string, number>, rate = 0.18): Record<string, number> {
  const pd = pseudoDrivers(s, spendShare);
  const get = (k: string) => (k.startsWith('_') ? pd[k] : s.ind[k]);
  const targets: Record<string, number> = {};
  for (const key of STOCK_KEYS) {
    const links = LINKS[key];
    let t = 50;
    if (links) for (const [d, w] of Object.entries(links)) t += w * ((get(d) ?? 50) - 50);
    t += modifiers[key] ?? 0;
    targets[key] = clamp(t, 2, 98); // never permanently pinned at 0/100: recoverable by design
  }
  for (const key of STOCK_KEYS) s.ind[key] = clamp(s.ind[key] + rate * (targets[key] - s.ind[key]));
  return targets;
}

export function defaultIndicators(): Record<string, number> {
  const o: Record<string, number> = {};
  for (const d of INDICATORS) o[d.key] = d.kind === 'stock' ? 50 : 0;
  o.lapsation = 30; o.corruption = 30; o.persecution = 40; o.creditworthiness = 50;
  return o;
}
