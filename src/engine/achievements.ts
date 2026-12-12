import type { GameState } from './types';
/** Achievement tiers and the points each tier is worth. */
export type AchTier = 'bronze' | 'silver' | 'gold' | 'platinum';
export const TIER_POINTS: Record<AchTier, number> = { bronze: 10, silver: 25, gold: 50, platinum: 100 };
export type AchCategory = 'Eras' | 'Dynasty' | 'Councils' | 'Mission' | 'Diplomacy' | 'Conclaves' | 'Crisis' | 'Treasury' | 'Reform & Tradition' | 'Historic';
export interface AchievementSpec { id: string; name: string; desc: string; category: AchCategory; tier: AchTier; target: number; value: (s: GameState) => number; }
const ERA_ORDER = ['apostolic', 'imperial', 'medieval', 'renaissance', 'modernity', 'modern', 'interplanetary', 'galactic'];
const eraIdx = (s: GameState) => ERA_ORDER.indexOf(s.era);
const reached = (s: GameState) => Object.values(s.regions).filter((r) => r.stage !== 'none').length;
const established = (s: GameState) => Object.values(s.regions).filter((r) => r.stage === 'diocese' || r.stage === 'province').length;
const kind = (s: GameState, k: string) => s.chronicle.filter((c) => c.kind === k).length;
const starts = (s: GameState, p: string) => s.chronicle.filter((c) => c.text.startsWith(p)).length;
const councilsDone = (s: GameState, k?: 'council' | 'synod') => s.councils.filter((c) => c.result && (!k || c.kind === k)).length;
const docs = (s: GameState, t?: string) => s.documents.filter((d) => !t || d.type === t).length;
const offWorld = (s: GameState) => Object.values(s.regions).filter((r) => r.id.startsWith('x-') && r.stage !== 'none').length;
const A = (id: string, name: string, desc: string, category: AchCategory, tier: AchTier, target: number, value: (s: GameState) => number): AchievementSpec => ({ id, name, desc, category, tier, target, value });
export const ACHIEVEMENTS: AchievementSpec[] = [
  A('first-steps', 'Habemus Papam', 'Complete your first turn as Pope.', 'Dynasty', 'bronze', 1, (s) => s.turn),
  A('eternal-church', 'Eternal Church', 'Twenty successive reigns.', 'Dynasty', 'platinum', 20, (s) => s.popes.length),
  A('dynasty-5', 'A Line of Shepherds', 'Five successive reigns.', 'Dynasty', 'bronze', 5, (s) => s.popes.length),
  A('dynasty-10', 'Keys Passed Down', 'Ten successive reigns.', 'Dynasty', 'silver', 10, (s) => s.popes.length),
  A('century', 'A Century of Popes', 'Guide the Church for 100 turns.', 'Dynasty', 'gold', 100, (s) => s.turn),
  A('long-reign', 'Long Pontificate', 'A single Pope reigns 25 years.', 'Dynasty', 'silver', 25, (s) => s.year - s.pope.electedYear),
  A('era-imperial', 'Peace of the Church', 'Reach the Imperial era.', 'Eras', 'bronze', 1, (s) => +(eraIdx(s) >= 1)),
  A('era-medieval', 'Christendom', 'Reach the Medieval era.', 'Eras', 'bronze', 1, (s) => +(eraIdx(s) >= 2)),
  A('era-renaissance', 'Rebirth', 'Reach the Renaissance era.', 'Eras', 'silver', 1, (s) => +(eraIdx(s) >= 3)),
  A('era-modernity', 'Age of Revolutions', 'Reach the era of Modernity.', 'Eras', 'silver', 1, (s) => +(eraIdx(s) >= 4)),
  A('era-modern', 'The Modern Church', 'Reach the Modern era.', 'Eras', 'gold', 1, (s) => +(eraIdx(s) >= 5)),
  A('era-interplanetary', 'Beyond the Earth', 'Reach the Interplanetary era.', 'Eras', 'gold', 1, (s) => +(eraIdx(s) >= 6)),
  A('galactic-papacy', 'Galactic Papacy', 'Plant the Church on an exoplanet.', 'Eras', 'platinum', 1, (s) => +(s.era === 'galactic' && Object.values(s.regions).some((r) => r.id.startsWith('x-exo') && r.stage !== 'none'))),
  A('council-father', 'Council Father', 'Conclude three councils or synods.', 'Councils', 'silver', 3, (s) => councilsDone(s)),
  A('ecumenical-council', 'Ecumenical Council', 'Conclude a general council.', 'Councils', 'gold', 1, (s) => councilsDone(s, 'council')),
  A('synodal-church', 'Walking Together', 'Conclude five synods.', 'Councils', 'gold', 5, (s) => councilsDone(s, 'synod')),
  A('encyclical', 'Teaching Office', 'Issue an encyclical.', 'Councils', 'bronze', 1, (s) => docs(s, 'encyclical')),
  A('doctor-church', 'Teacher of Nations', 'Issue ten papal documents.', 'Councils', 'silver', 10, (s) => docs(s)),
  A('great-evangelist', 'Great Evangelist', 'Regional evangelisation reaches 25.', 'Mission', 'gold', 25, (s) => s.ind.regionalEvangelisation),
  A('missionary-pioneer', 'Missionary Pioneer', 'Establish dioceses in 15 regions.', 'Mission', 'gold', 15, established),
  A('ends-of-earth', 'To the Ends of the Earth', 'Reach 30 regions.', 'Mission', 'gold', 30, reached),
  A('first-mission', 'Go and Teach', 'Reach 5 regions.', 'Mission', 'bronze', 5, reached),
  A('hundred-million', 'A Hundred Million Faithful', '100 million Catholics.', 'Mission', 'silver', 100, (s) => s.ind.catholicPopulation),
  A('billion', 'A Billion Faithful', 'One billion Catholics.', 'Mission', 'platinum', 1000, (s) => s.ind.catholicPopulation),
  A('first-martian-bishop', 'First Martian Bishop', 'Consecrate a bishop for Mars.', 'Mission', 'gold', 1, (s) => +s.flags.includes('first-martian-bishop')),
  A('off-world', 'Church Among the Planets', 'Reach two off-world regions.', 'Mission', 'gold', 2, offWorld),
  A('peacemaker', 'Peacemaker', 'Sign five agreements.', 'Diplomacy', 'gold', 5, (s) => starts(s, 'Signed')),
  A('envoy', 'Envoy of Peace', 'Carry out ten diplomatic actions.', 'Diplomacy', 'bronze', 10, (s) => kind(s, 'diplomacy')),
  A('respected', 'Voice of Conscience', 'International influence reaches 75.', 'Diplomacy', 'silver', 75, (s) => s.ind.influence),
  A('defender-of-faith', 'Defender of Religious Freedom', 'Religious freedom 75+ and persecution 20 or less.', 'Diplomacy', 'gold', 1, (s) => +(s.ind.religiousFreedom >= 75 && s.ind.persecution <= 20)),
  A('conclave-3', 'White Smoke', 'Witness three conclaves.', 'Conclaves', 'bronze', 3, (s) => Math.max(0, s.popes.length - 1)),
  A('conclave-10', 'Kingmaker', 'Witness ten conclaves.', 'Conclaves', 'silver', 10, (s) => Math.max(0, s.popes.length - 1)),
  A('college-40', 'A Full College', 'Have 40 living cardinal electors.', 'Conclaves', 'silver', 40, (s) => Object.values(s.characters).filter((c) => c.alive && c.cardinal).length),
  A('crisis-10', 'Steady Hand', 'Weather ten crises.', 'Crisis', 'bronze', 10, (s) => kind(s, 'crisis')),
  A('crisis-40', 'Rock of Peter', 'Weather forty crises.', 'Crisis', 'gold', 40, (s) => kind(s, 'crisis')),
  A('unity-90', 'That All May Be One', 'Church unity reaches 90.', 'Crisis', 'gold', 90, (s) => s.ind.unity),
  A('financial-steward', 'Financial Steward', 'No debt and 500 in reserve.', 'Treasury', 'silver', 1, (s) => +(s.finance.debt === 0 && s.finance.reserves >= 500)),
  A('treasury-5000', 'Treasury of Merit', 'Hold 5,000 talents.', 'Treasury', 'gold', 5000, (s) => s.finance.treasury),
  A('debt-free', 'Owe No One', 'Clear all debt after borrowing.', 'Treasury', 'bronze', 1, (s) => +(s.finance.debt === 0 && s.chronicle.some((c) => /borrow|loan/i.test(c.text)))),
  A('great-builder', 'Great Builder', 'Complete ten major projects.', 'Treasury', 'gold', 10, (s) => s.projects.filter((p) => p.status === 'complete').length),
  A('first-project', 'Living Stones', 'Complete a project.', 'Treasury', 'bronze', 1, (s) => s.projects.filter((p) => p.status === 'complete').length),
  A('clean-hands', 'Clean Hands', 'Integrity 85+ and corruption 10 or less.', 'Reform & Tradition', 'gold', 1, (s) => +(s.ind.integrity >= 85 && s.ind.corruption <= 10)),
  A('educational-reformer', 'Educational Reformer', 'Education 80+ and universities 70+.', 'Reform & Tradition', 'gold', 1, (s) => +(s.ind.education >= 80 && s.ind.universities >= 70)),
  A('reformer', 'Ecclesia Semper Reformanda', 'Transparency and safeguarding both 75+.', 'Reform & Tradition', 'silver', 1, (s) => +(s.ind.transparency >= 75 && s.ind.safeguarding >= 75)),
  A('tradition', 'Guardian of Tradition', 'Liturgical vitality and doctrinal clarity both 80+.', 'Reform & Tradition', 'silver', 1, (s) => +(s.ind.liturgicalVitality >= 80 && s.ind.doctrinalClarity >= 80)),
  A('policy-maker', 'Shaper of the Church', 'Enact 20 policy changes.', 'Reform & Tradition', 'bronze', 20, (s) => Object.values(s.policies).reduce((a, p) => a + p.history.length, 0)),
  A('milestones-10', 'Turning Points', 'Reach ten historic milestones.', 'Historic', 'silver', 10, (s) => s.milestones.length),
  A('milestones-40', 'Sacred History', 'Reach forty historic milestones.', 'Historic', 'platinum', 40, (s) => s.milestones.length),
  A('year-1000', 'The First Millennium', 'Reach AD 1000.', 'Historic', 'silver', 1000, (s) => s.year),
  A('year-2000', 'The Great Jubilee', 'Reach AD 2000.', 'Historic', 'gold', 2000, (s) => s.year),
  A('hard-dynasty', 'Through the Fire', 'Reach five reigns on Hard difficulty.', 'Historic', 'platinum', 5, (s) => (s.difficulty === 'hard' ? s.popes.length : 0)),
];
export const achievementProgress = (s: GameState, a: AchievementSpec) => Math.max(0, Math.min(1, a.value(s) / a.target));
/** Returns the ids newly unlocked this call (mutates s.achievements). */
export function evaluateAchievements(s: GameState): string[] {
  const out: string[] = [];
  for (const a of ACHIEVEMENTS) if (!s.achievements.includes(a.id) && a.value(s) >= a.target) { s.achievements.push(a.id); out.push(a.id); }
  return out;
}
export const totalPoints = (ids: string[]) => ACHIEVEMENTS.filter((a) => ids.includes(a.id)).reduce((t, a) => t + TIER_POINTS[a.tier], 0);
