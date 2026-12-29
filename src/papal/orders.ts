// Pontifex 1.4.0: founding a religious order, included in the Full Game Unlock. British English.
// Sources: Code of Canon Law, canons 573–607; Vita Consecrata.
import type { CharismId, EventDef, Fx, KpiId, OrderSupport, PapalState, PatronId, RegionId } from './types';

export interface CharismDef {
  id: CharismId; title: string; description: string; suggested: string;
  kpi: KpiId; extra: KpiId; group: keyof PapalState['groups']; work: string;
}
export const CHARISMS: Record<CharismId, CharismDef> = {
  teaching: { id: 'teaching', title: 'Teaching', description: 'Educate children and adults in the Catholic faith, together with good learning.', suggested: 'Sisters of Wisdom', kpi: 'stability', extra: 'faith', group: 'youth', work: 'catechesis and schools' },
  missions: { id: 'missions', title: 'Missions', description: 'Proclaim the Gospel with local Churches and serve people of every nation.', suggested: 'Missionaries of the Word', kpi: 'reach', extra: 'authority', group: 'south', work: 'missionary work with local Churches' },
  poor: { id: 'poor', title: 'Care of the poor', description: 'Serve Christ in the poor, the sick and those who are alone.', suggested: 'Servants of Mercy', kpi: 'authority', extra: 'stability', group: 'laity', work: 'care for the poor and the sick' },
  contemplation: { id: 'contemplation', title: 'Contemplation', description: 'Live a hidden life of prayer, silence and worship, interceding for the whole Church.', suggested: 'Community of Our Lady', kpi: 'faith', extra: 'unity', group: 'clergy', work: 'prayer and intercession' },
};
export const CHARISM_IDS = Object.keys(CHARISMS) as CharismId[];

export const PATRONS: Record<PatronId, { name: string; bonus: string; growth: number; fx: Fx; saving?: number }> = {
  mary: { name: 'Mary, Mother of the Church', bonus: 'One additional vocation each month', growth: 1, fx: {} },
  joseph: { name: 'St Joseph', bonus: 'A quarter less spent on supporting the order', growth: 0, fx: {}, saving: 0.25 },
  benedict: { name: 'St Benedict', bonus: 'Additional Stability each month', growth: 0, fx: { k: { stability: 0.1 } } },
  francis: { name: 'St Francis of Assisi', bonus: 'Additional Moral Authority each month', growth: 0, fx: { k: { authority: 0.1 } } },
  catherine: { name: 'St Catherine of Siena', bonus: 'Additional Curia Unity each month', growth: 0, fx: { k: { unity: 0.1 } } },
  therese: { name: 'St Thérèse of Lisieux', bonus: 'Additional Faith each month', growth: 0, fx: { k: { faith: 0.1 } } },
};
export const PATRON_IDS = Object.keys(PATRONS) as PatronId[];

export const ORDER_SUPPORT: Record<OrderSupport, { title: string; cost: number; growth: number }> = {
  modest: { title: 'Modest', cost: 0.1, growth: 1 },
  regular: { title: 'Regular', cost: 0.3, growth: 3 },
  generous: { title: 'Generous', cost: 0.6, growth: 5 },
};
export const ORDER_STAGES = [
  { title: 'Founding community', members: 12 },
  { title: 'Growing community', members: 40 },
  { title: 'Established order', members: 100 },
  { title: 'Flourishing order', members: 200 },
];
export const ORDER_MAX_MEMBERS = 300;
export const ORDER_NAME_MAX = 40;
export const VOCATION_INFLUENCE = 8;
export const VOCATION_COOLDOWN = 6;

const c3 = (a: [string, Fx, number?], b: [string, Fx, number?], c: [string, Fx, number?]): EventDef['choices'] =>
  [a, b, c].map(([label, fx, members]) => ({ label, fx, ...(members ? { members } : {}) }));

function ev(charism: CharismId | 'any', key: string, title: string, text: string, choices: EventDef['choices']): EventDef {
  return { id: 'order-' + charism + '-' + key, title, text, choices, chainOnly: true };
}

export const ORDER_EVENTS: EventDef[] = [
  ev('teaching', 'school', 'A school asks for help', 'A parish asks {order} to help with a school where many families cannot afford books or fees.',
    c3(['Fund free places and books', { k: { treasury: -2, faith: 2 }, g: { laity: 2 } }, 3],
       ['Send teachers to work with the parish', { k: { stability: 2 }, g: { youth: 2 } }],
       ['Encourage a collection among local families', { k: { faith: 1 }, g: { laity: -1 } }])),
  ev('teaching', 'catechists', 'Training new catechists', '{order} proposes a course to prepare lay catechists. The course draws on the example of {patron}.',
    c3(['Open the course in several dioceses', { k: { treasury: -2, faith: 3 }, g: { youth: 2 } }, 4],
       ['Begin with a small course', { k: { faith: 1 }, inf: 2 }],
       ['Ask the bishops to review the course first', { k: { unity: 2 } }])),
  ev('teaching', 'discussion', 'Faith and learning', 'Students at a school run by {order} ask for an evening of discussion about science, faith and the meaning of suffering.',
    c3(['Encourage an open evening of listening', { k: { reach: 1, faith: 1 }, g: { youth: 3 } }],
       ['Invite Catholic scholars and religious', { k: { treasury: -1, faith: 2 }, g: { youth: 2 } }],
       ['Leave the decision to the school', { inf: 2 }])),
  ev('missions', 'invitation', 'A bishop requests missionaries', 'A local bishop invites {order} to join his diocese. He asks that the missionaries learn the local language and work alongside local clergy.',
    c3(['Fund language study and the journey', { k: { treasury: -2, reach: 3 } }, 4],
       ['Send a small team', { k: { reach: 1 } }],
       ['Offer support through an existing mission', { k: { unity: 1 }, inf: 1 }])),
  ev('missions', 'vernacular', 'Prayer in the local language', '{order} is helping local Catholics prepare prayers and catechetical texts in their own language.',
    c3(['Support collaboration with the local bishops', { k: { treasury: -1, reach: 2, unity: 1 } }, 3],
       ['Pray for the translators', { k: { faith: 1 } }],
       ['Ask experienced missionaries to advise them', { k: { stability: 1, reach: 1 } }])),
  ev('missions', 'home', 'Missionaries return to rest', 'Some members of {order} return home weary after years of missionary service.',
    c3(['Provide a time of rest and spiritual renewal', { k: { treasury: -1, stability: 2 } }, 3],
       ['Invite them to share their experience with parishes', { k: { reach: 1, faith: 1 } }, 1],
       ['Send other members to relieve them', { k: { reach: 1 } }])),
  ev('poor', 'winter', 'Shelter in cold weather', '{order} asks for help to shelter people sleeping on the streets.',
    c3(['Open a shelter with the local parish', { k: { treasury: -2, authority: 3 } }, 3],
       ['Gather volunteers from surrounding parishes', { k: { authority: 1 }, g: { laity: 2 } }],
       ['Donate food and blankets', { k: { treasury: -1, authority: 1 } }])),
  ev('poor', 'hospital', 'A small clinic for the sick', '{order} serves sick people who have no one to care for them and requests training for its carers.',
    c3(['Fund professional training', { k: { treasury: -2, authority: 2, stability: 1 } }, 4],
       ['Arrange training through a Catholic hospital', { k: { stability: 1, authority: 1 } }],
       ['Send chaplains and prayerful support', { k: { faith: 1 } }])),
  ev('poor', 'hear', 'Listening to those in need', 'People helped by {order} ask its members to involve them in deciding how the assistance is shared.',
    c3(['Encourage the order to listen and work with them', { k: { authority: 2 }, g: { laity: 1 } }, 2],
       ['Form a council with parish volunteers', { k: { unity: 1, authority: 1 } }],
       ['Leave the matter to the community’s superior', { inf: 2 }])),
  ev('contemplation', 'silence', 'Pilgrims at the monastery', 'More pilgrims are visiting {order}, hoping for silence and a chance to pray. The community wishes to protect its regular hours of prayer.',
    c3(['Set aside a guest chapel and fixed visiting hours', { k: { treasury: -1, faith: 2 } }, 3],
       ['Welcome visitors to the common liturgy', { k: { faith: 1 }, g: { laity: 1 } }],
       ['Keep the monastery’s present quiet routine', { k: { unity: 1 } }])),
  ev('contemplation', 'retreat', 'Retreats for weary priests', '{order} offers a silent retreat to priests and religious who need rest.',
    c3(['Support retreats throughout the year', { k: { treasury: -2, unity: 2 }, g: { clergy: 3 } }, 3],
       ['Encourage one retreat this season', { k: { unity: 1 }, g: { clergy: 1 } }],
       ['Thank the community for its prayers', { k: { faith: 1 } }])),
  ev('contemplation', 'intercession', 'A night of prayer for the Church', '{order} will keep a vigil before the Blessed Sacrament, praying for peace and for the Church.',
    c3(['Invite the faithful to join in prayer', { k: { faith: 2, unity: 1 } }, 2],
       ['Dedicate the vigil to those who suffer', { k: { authority: 1, faith: 1 } }],
       ['Send the community a word of gratitude', { k: { faith: 1 } }])),
  ev('any', 'vows', 'First religious professions', 'After their formation, several members of {order} are ready to make their first profession, promising chastity, poverty and obedience.',
    c3(['Receive them in audience', { k: { faith: 2 }, g: { youth: 1 } }, 4],
       ['Ask the local bishop to celebrate the Mass', { k: { unity: 1 }, g: { bishops: 1 } }, 2],
       ['Send a written blessing', { k: { faith: 1 } }, 1])),
  ev('any', 'chapter', 'A chapter of renewal', '{order} holds a chapter to review its common life. Some younger members and older members differ on how to adapt daily customs while remaining faithful to its charism.',
    c3(['Encourage discernment through prayer and dialogue', { k: { unity: 2 } }, 2],
       ['Respect the chapter’s own decisions', { k: { stability: 1 } }, 1],
       ['Send a visitor to listen to everyone', { k: { treasury: -1, unity: 2 } }, 3])),
  ev('any', 'foundation', 'A new foundation', '{order} asks permission to open another house with the welcome of the local bishop.',
    c3(['Help furnish the new house', { k: { treasury: -2, reach: 1 } }, 6],
       ['Bless the foundation and let the order provide for it', { k: { faith: 1 } }, 2],
       ['Ask the order to strengthen its present houses', { k: { stability: 1 } }, 1])),
];

export const ORDER_SOURCES = [
  { label: 'Code of Canon Law on consecrated life', url: 'https://www.vatican.va/archive/cod-iuris-canonici/eng/documents/cic_lib2-cann573-606_en.html' },
  { label: 'Vita Consecrata', url: 'https://www.vatican.va/content/john-paul-ii/en/apost_exhortations/documents/hf_jp-ii_exh_25031996_vita-consecrata.html' },
];

const round = (v: number) => Math.round(v * 100) / 100;

export function cleanOrderName(name: string): string {
  return name.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function orderStage(s: PapalState): number {
  const n = s.order?.members ?? 0;
  let stage = 0;
  ORDER_STAGES.forEach((x, i) => { if (n >= x.members) stage = i; });
  return stage;
}

export function activeOrder(s: PapalState): boolean {
  return !!s.order && s.free !== true;
}

export function foundOrder(s: PapalState, input: { name: string; charism: CharismId; patron: PatronId }, fullUnlock: boolean): string | null {
  if (!fullUnlock) return 'Founding a religious order is included in the Full Game Unlock.';
  if (s.ended) return 'Elect a successor before founding a religious order.';
  if (s.order) return 'Your dynasty has already founded a religious order.';
  if (!CHARISM_IDS.includes(input.charism)) return 'Choose a charism.';
  if (!PATRON_IDS.includes(input.patron)) return 'Choose a patron.';
  const name = cleanOrderName(input.name);
  if (name.length < 3) return 'Give the order a name of at least 3 characters.';
  if (Array.from(name).length > ORDER_NAME_MAX) return 'Keep the order’s name to ' + ORDER_NAME_MAX + ' characters.';
  s.order = { name, charism: input.charism, patron: input.patron, founder: s.pope.name, founded: s.turn,
    foundedYear: s.startYear + Math.floor(s.turn / 12), members: 12, houses: 1, support: 'regular', eventsSeen: 0 };
  s.log.unshift(date(s) + 'Pope ' + s.pope.name + ' founded ' + name + '.');
  s.log = s.log.slice(0, 60);
  return null;
}
function date(s: PapalState): string {
  return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][s.turn % 12] + ' ' + (s.startYear + Math.floor(s.turn / 12)) + ': ';
}

function setMembers(s: PapalState, n: number) {
  if (!s.order) return;
  s.order.members = Math.max(12, Math.min(ORDER_MAX_MEMBERS, Math.round(n)));
  s.order.houses = 1 + Math.floor((s.order.members - 12) / 30);
}

export function setOrderSupport(s: PapalState, support: OrderSupport, fullUnlock: boolean): string | null {
  if (!fullUnlock || !activeOrder(s)) return 'This is included in the Full Game Unlock.';
  if (s.ended) return s.ended.text;
  if (!ORDER_SUPPORT[support]) return 'Choose a level of support.';
  s.order!.support = support;
  return null;
}

export function inviteVocations(s: PapalState, fullUnlock: boolean): string | null {
  if (!fullUnlock || !activeOrder(s)) return 'This is included in the Full Game Unlock.';
  if (s.ended) return s.ended.text;
  const o = s.order!;
  if (o.lastErrand !== undefined && s.turn - o.lastErrand < VOCATION_COOLDOWN) return 'You can invite new vocations again in ' + (VOCATION_COOLDOWN - (s.turn - o.lastErrand)) + ' months.';
  if (s.influence < VOCATION_INFLUENCE) return 'Inviting new vocations needs ' + VOCATION_INFLUENCE + ' Influence.';
  if (o.members >= ORDER_MAX_MEMBERS) return 'The order is as large as it can be in this game.';
  s.influence -= VOCATION_INFLUENCE;
  o.lastErrand = s.turn;
  setMembers(s, o.members + 10);
  return null;
}

/** Effects applied by the order at the end of each month. */
export function orderMonthlyFx(s: PapalState): Fx {
  if (!activeOrder(s)) return {};
  const o = s.order!; const c = CHARISMS[o.charism]; const p = PATRONS[o.patron];
  const level = orderStage(s) + 1;
  const support = ORDER_SUPPORT[o.support];
  const k: Partial<Record<KpiId, number>> = {};
  const add = (id: KpiId, v: number) => { k[id] = round((k[id] ?? 0) + v); };
  add(c.kpi, 0.15 * level);
  add(c.extra, 0.1 * level);
  add('treasury', -support.cost * (1 - (p.saving ?? 0)) * (1 + 0.25 * (level - 1)));
  for (const [id, v] of Object.entries(p.fx.k ?? {}) as [KpiId, number][]) add(id, v);
  return { k, g: { [c.group]: 0.1 * level } };
}

export function tickOrder(s: PapalState, apply: (fx: Fx, label: string) => void, lines: string[]) {
  if (!activeOrder(s)) return;
  const o = s.order!; const before = orderStage(s); const houses = o.houses;
  const fx = orderMonthlyFx(s);
  let growth = ORDER_SUPPORT[o.support].growth + PATRONS[o.patron].growth;
  if (s.kpi.treasury + (fx.k?.treasury ?? 0) < 0) {
    growth = ORDER_SUPPORT.modest.growth;
    fx.k = { ...fx.k, treasury: 0 };
    lines.push(o.name + ' relied on modest support while the Treasury was short.');
  }
  if (s.kpi.faith >= 65) growth += 1;
  setMembers(s, o.members + growth);
  apply(fx, o.name);

  const level = orderStage(s) + 1;
  const ids: RegionId[] = ['europe', 'latam', 'africa', 'asia', 'namerica', 'mideast'];
  if (o.charism === 'missions') {
    const weakest = [...ids].sort((a, b) => s.regions[a].strength - s.regions[b].strength)[0];
    s.regions[weakest].strength = Math.min(100, Math.round((s.regions[weakest].strength + 0.2 * level) * 10) / 10);
  }
  if (orderStage(s) > before) lines.push(o.name + ' is now ' + (orderStage(s) === 2 ? 'an ' : 'a ') + ORDER_STAGES[orderStage(s)].title.toLowerCase() + '.');
  else if (o.houses > houses) lines.push(o.name + ' opened another house.');
}

/** Draw back some harm from ordinary matters when the order serves in that area. */
export function orderEventFx(s: PapalState, e: EventDef, choice: number): Fx {
  const c = e.choices[choice];
  if (!c) return {};
  if (!activeOrder(s) || e.id.startsWith('order-')) return c.fx;
  const ch = CHARISMS[s.order!.charism];

  const k = { ...(c.fx.k ?? {}) };
  let changed = false;
  for (const id of [ch.kpi, ch.extra]) {
    const v = k[id];
    if (v !== undefined && v < 0) {
      k[id] = Math.round(v * (1 - Math.min(0.5, 0.2 + 0.1 * orderStage(s))) * 10) / 10;
      changed = true;
    }
  }
  return changed ? { ...c.fx, k } : c.fx;
}

export function orderHelpsEvent(e: EventDef, s: PapalState): boolean {
  return e.choices.some((c, i) => orderEventFx(s, e, i) !== c.fx);
}

export function displayOrderEvent(s: PapalState, e: EventDef): EventDef {
  if (!e || !s.order || !e.id.startsWith('order-')) return e;
  const o = s.order;
  const fill = (x: string) => x.replace(/\{order\}/g, () => o.name).replace(/\{patron\}/g, () => PATRONS[o.patron].name);
  return { ...e, title: fill(e.title), text: fill(e.text) };
}

export function applyOrderDecision(s: PapalState, e: EventDef, choice: number) {
  const n = e.choices[choice]?.members;
  if (s.order && e.id.startsWith('order-') && n) setMembers(s, s.order.members + n);
}

export function queueOrderEvent(s: PapalState) {
  if (!activeOrder(s) || s.ended) return;
  const o = s.order!;
  const age = s.turn - o.founded;
  if (age < 2 || (age - 2) % 4 !== 0) return;
  if (s.pending.some((p) => p.id.startsWith('order-'))) return;
  const specific = ORDER_EVENTS.filter((e) => e.id.startsWith('order-' + o.charism + '-'));
  const shared = ORDER_EVENTS.filter((e) => e.id.startsWith('order-any-'));
  const cycle = [specific[0], shared[0], specific[1], shared[2], specific[2], shared[1]];
  const e = cycle[o.eventsSeen % cycle.length];
  o.eventsSeen++;
  s.pending.push({ id: e.id });
  s.seen[e.id] = s.turn;
}

export function orderLegacy(s: PapalState): number {
  return s.order ? [2, 5, 10, 15][orderStage(s)] : 0;
}

/** Once established, the order helps the Church through a moment of crisis. */
export function orderResilience(s: PapalState): boolean {
  return activeOrder(s) && orderStage(s) >= 1;
}

export function orderEpilogue(s: PapalState): string {
  if (!s.order) return '';
  const o = s.order;
  const action: Record<CharismId, string> = {
    teaching: 'continues to teach the faith',
    missions: 'continues its missionary service',
    poor: 'continues to care for the poor',
    contemplation: 'continues to pray for the Church',
  };
  return ' ' + o.name + ', with ' + o.members + ' members, ' + action[o.charism] + ' under the patronage of ' + PATRONS[o.patron].name + '.';
}

export const ORDER_ACHIEVEMENTS = [
  { id: 'pontifex_order_founded', title: 'A New Community', points: 10, members: 12,
    before: 'Found a religious order with a charism, a name and a patron.',
    after: 'You founded a religious order.' },
  { id: 'pontifex_order_established', title: 'Deep Roots', points: 20, members: 100,
    before: 'Guide your religious order to 100 members.',
    after: 'Your religious order grew to 100 members.' },
  { id: 'pontifex_order_flourishing', title: 'A Flourishing Charism', points: 30, members: 200,
    before: 'Guide your religious order to 200 members.',
    after: 'Your religious order flourished with 200 members.' },
];
