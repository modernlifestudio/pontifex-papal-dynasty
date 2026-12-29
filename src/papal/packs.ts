// Pontifex 1.1.0 scenario packs. Each pack is a separate non-consumable purchase with its own historical
// starting scenario and its own events. Historical settings are described carefully and respectfully; the Pope
// the player leads is always invented, as in the rest of the game. British English throughout.
import type { EventDef, Fx, KpiId, GroupId, RegionId, Region } from './types';

export type PackId = 'councils' | 'saints' | 'crisis';
export const PACK_IDS: PackId[] = ['councils', 'saints', 'crisis'];
export const PACK_PRODUCT_IDS: Record<PackId, string> = {
  councils: 'com.modernlife.pontifex.pack.councils',
  saints: 'com.modernlife.pontifex.pack.saints',
  crisis: 'com.modernlife.pontifex.pack.crisis',
};
export const PACK_FALLBACK_PRICE = '£0.99';

export interface PackStart {
  year: number; popeAge: number;
  kpi: Partial<Record<KpiId, number>>; groups: Partial<Record<GroupId, number>>;
  regions?: Partial<Record<RegionId, Partial<Pick<Region, 'strength' | 'ties' | 'freedom'>>>>;
}
export interface PackDef {
  id: PackId; productId: string; title: string; era: string; tagline: string; summary: string;
  history: string; challenge: string; start: PackStart;
  /** Shown free to everyone in the pack store. */
  preview: { title: string; text: string; choices: string[] };
}

const E = (pack: PackId, id: string, title: string, text: string, choices: EventDef['choices'], extra: Partial<EventDef> = {}): EventDef => ({ id: pack + '-' + id, title, text, choices, pack, once: true, ...extra });
const C = (label: string, fx: Fx) => ({ label, fx });

export const PACKS: PackDef[] = [
  {
    id: 'councils', productId: PACK_PRODUCT_IDS.councils, title: 'Councils of the Church', era: 'Trent, 1545',
    tagline: 'Gather the bishops and renew the Church',
    summary: 'Begin in December 1545 as the bishops assemble at Trent. Guide a long council through questions of teaching, the training of priests and the reform of abuses, then see its decrees put into practice.',
    history: 'The Council of Trent met, with interruptions, from 1545 to 1563. The Second Vatican Council, four centuries later, again gathered the bishops of the world in Rome from 1962 to 1965.',
    challenge: 'Hold the bishops together, keep the council working through long disputes, and carry reform into the parishes.',
    start: { year: 1545, popeAge: 70, kpi: { faith: 50, unity: 48, stability: 46, authority: 52, reach: 44 }, groups: { bishops: 46, trad: 58, clergy: 50 }, regions: { europe: { ties: 45 } } },
    preview: { title: 'The Bishops Gather at Trent', text: 'After years of delay, the council fathers have arrived in the city of Trent. Some want doctrine settled first; others want reform of abuses.', choices: ['Take up doctrine and reform together', 'Begin with the reform of abuses', 'Let the legates set the order'] },
  },
  {
    id: 'saints', productId: PACK_PRODUCT_IDS.saints, title: 'Saints and Missions', era: 'The age of missions, 1622',
    tagline: 'Send the Gospel to the ends of the earth',
    summary: 'Begin in 1622, the year the Holy See founded a congregation to guide missionary work. Support missionaries, honour the saints who gave their lives for the faith, and encourage local Churches to grow.',
    history: 'In 1622 Pope Gregory XV established the Congregation for the Propagation of the Faith. That same year Francis Xavier, Ignatius of Loyola, Teresa of Avila and Philip Neri were canonised.',
    challenge: 'Fund missions without draining the treasury, protect new Christians, and let the faith take root in local languages and customs.',
    start: { year: 1622, popeAge: 66, kpi: { reach: 40, faith: 54, treasury: 70, authority: 56 }, groups: { south: 48, clergy: 55 }, regions: { asia: { strength: 30, ties: 35 }, latam: { strength: 45 }, africa: { strength: 25 } } },
    preview: { title: 'A Congregation for the Missions', text: 'Missionaries write from distant lands asking for priests, books and protection. A new congregation could guide their work.', choices: ['Found the congregation at once', 'Consult the missionary orders first', 'Wait for firmer funding'] },
  },
  {
    id: 'crisis', productId: PACK_PRODUCT_IDS.crisis, title: 'Crisis Papacies', era: 'Avignon and the Great Schism, 1378',
    tagline: 'Heal a divided Church',
    summary: 'Begin in 1378. The papacy has only recently returned from Avignon to Rome, and rival claims to the throne of Peter divide kingdoms, religious orders and families across Europe.',
    history: 'The popes lived at Avignon from 1309 to 1377. After the return to Rome, disputed elections in 1378 began the Western Schism, which was finally resolved at the Council of Constance in 1417.',
    challenge: 'Win back trust after years of division, keep the treasury afloat, and seek unity without deepening the split.',
    start: { year: 1378, popeAge: 60, kpi: { unity: 38, stability: 40, authority: 42, treasury: 55, faith: 52 }, groups: { bishops: 42, laity: 50, trad: 50 }, regions: { europe: { ties: 40, strength: 55 } } },
    preview: { title: 'Rival Claims', text: 'News arrives that a rival has been elected and has returned to Avignon. Princes and universities begin to take sides.', choices: ['Call for a council of unity', 'Seek the support of the princes', 'Answer with patience and prayer'] },
  },
];

export const packDef = (id: string | undefined | null) => PACKS.find((p) => p.id === id);
export const packForProduct = (productId: string) => PACKS.find((p) => p.productId === productId);

export const PACK_EVENTS: EventDef[] = [
  // ---------- Councils of the Church ----------
  E('councils', 'opening', 'The Bishops Gather at Trent', 'After years of delay, the council fathers have arrived in the city of Trent. Some want doctrine settled first; others want reform of abuses.', [C('Take up doctrine and reform together', { k: { unity: 3, authority: 2 }, g: { bishops: 3 } }), C('Begin with the reform of abuses', { k: { stability: 3 }, g: { laity: 3, bishops: -1 } }), C('Let the legates set the order', { k: { unity: 1 }, inf: 2 })], { fixedTurn: 0 }),
  E('councils', 'scripture', 'Scripture and Tradition', 'The fathers debate how the Church receives the word of God, in the written Scriptures and in the tradition handed down.', [C('Affirm both, carefully defined', { k: { faith: 3, authority: 2 }, g: { trad: 3, clergy: 2 } }), C('Encourage preaching on Scripture in every parish', { k: { faith: 3 }, g: { laity: 3 } }), C('Refer the question to the theologians', { k: { unity: 2 }, inf: -1 })], { minTurn: 2 }),
  E('councils', 'residence', 'Bishops Far from Their Dioceses', 'Some bishops live far from the people they serve. Reformers ask the council to require them to reside in their dioceses.', [C('Require residence', { k: { stability: 3, unity: -2 }, g: { laity: 4, bishops: -3 } }), C('Encourage residence with gentle persuasion', { k: { unity: 2 }, g: { bishops: 1 } })], { minTurn: 4 }),
  E('councils', 'seminaries', 'Training the Clergy', 'Many priests have had little formal training. A proposal would see every diocese establish a seminary.', [C('Decree seminaries for every diocese', { k: { stability: 4, treasury: -6 }, g: { clergy: 4 } }), C('Support the seminaries that already exist', { k: { stability: 2, treasury: -2 }, g: { clergy: 2 } })], { minTurn: 7 }),
  E('councils', 'princes', 'The Princes and the Council', 'Envoys of the Christian princes press their own interests and ask for delays.', [C('Receive them courteously and keep the council working', { k: { unity: 2, authority: 1 } }), C('Refuse any delay', { k: { authority: 2, stability: -2 }, g: { bishops: 1 } }), C('Grant a short recess', { k: { unity: -1 }, inf: 2 })], { minTurn: 9 }),
  E('councils', 'plague', 'Illness in the Council City', 'Sickness spreads in Trent, and some fathers ask to move the council elsewhere.', [C('Move the council for a time', { k: { stability: 1, treasury: -4 }, g: { bishops: 2 } }), C('Remain and care for the sick', { k: { authority: 3 }, g: { laity: 2 } })], { minTurn: 12 }),
  E('councils', 'catechism', 'A Catechism for Parish Priests', 'The fathers propose a catechism to help parish priests teach the faith clearly.', [C('Commission the catechism', { k: { faith: 4, treasury: -3 }, g: { clergy: 3, laity: 2 } }), C('Leave teaching to local custom', { g: { bishops: 2 }, k: { faith: -1 } })], { minTurn: 15 }),
  E('councils', 'liturgy', 'A Common Missal', 'The council considers a revised missal so that the Mass may be celebrated with the same order across the Latin Church.', [C('Promulgate the revised missal', { k: { unity: 3, faith: 2 }, g: { trad: 3 } }), C('Allow established local rites to continue', { k: { unity: 1 }, g: { bishops: 2, trad: 1 } })], { minTurn: 18 }),
  E('councils', 'close', 'The Council Concludes', 'After long years the fathers are ready to close the council. Its decrees now need to be received and lived.', [C('Send visitors to help dioceses apply the decrees', { k: { stability: 4, reach: 2, treasury: -5 }, g: { bishops: 2 } }), C('Publish the decrees and trust the bishops', { k: { authority: 2 }, g: { bishops: 3 } })], { minTurn: 22 }),
  E('councils', 'vatican-memory', 'A Council Remembered', 'Scholars in Rome mark the memory of the great councils, recalling how Trent renewed discipline and how, centuries later, the Second Vatican Council invited the Church to share the Gospel afresh with the modern world.', [C('Encourage study of the councils in seminaries', { k: { faith: 2, unity: 2 }, g: { clergy: 2 } }), C('Hold a day of prayer for the bishops of the world', { k: { faith: 2 }, g: { bishops: 2, laity: 1 } })], { minTurn: 26 }),

  // ---------- Saints and Missions ----------
  E('saints', 'congregation', 'A Congregation for the Missions', 'Missionaries write from distant lands asking for priests, books and protection. A new congregation could guide their work.', [C('Found the congregation at once', { k: { reach: 4, treasury: -5 }, g: { south: 3 } }), C('Consult the missionary orders first', { k: { unity: 2, reach: 1 }, g: { clergy: 2 } }), C('Wait for firmer funding', { k: { treasury: 2, reach: -2 } })], { fixedTurn: 0 }),
  E('saints', 'canonisations', 'Four New Saints', 'Rome prepares to canonise Francis Xavier, Ignatius of Loyola, Teresa of Avila and Philip Neri. Pilgrims fill the streets.', [C('Hold a great celebration', { k: { faith: 4, authority: 2, treasury: -4 }, g: { laity: 4 } }), C('Keep a simple, prayerful ceremony', { k: { faith: 3 }, g: { trad: 2 } })], { minTurn: 1 }),
  E('saints', 'xavier', 'Letters from the East', 'Reports tell of the journeys of Francis Xavier across India and Japan, and of the communities that grew from the preaching of missionaries.', [C('Send more missionaries to Asia', { k: { reach: 3, treasury: -4 }, regionId: 'asia', region: { strength: 4 } }), C('Train local catechists', { k: { reach: 2 }, regionId: 'asia', region: { strength: 3, ties: 2 } })], { minTurn: 3 }),
  E('saints', 'languages', 'The Faith in Local Tongues', 'Missionaries ask permission to teach and print catechisms in local languages.', [C('Encourage local languages', { k: { reach: 3 }, g: { south: 4 }, regionId: 'asia', region: { ties: 3 } }), C('Keep Latin as the language of teaching', { g: { trad: 3, south: -2 } })], { minTurn: 5 }),
  E('saints', 'scholar', 'A Scholar in China', 'A Jesuit scholar seeks to share the Gospel in China by learning the language and customs of its scholars.', [C('Support his patient approach', { k: { reach: 2, authority: 1 }, regionId: 'asia', region: { ties: 4 } }), C('Ask for a more direct style of preaching', { k: { faith: 1 }, regionId: 'asia', region: { ties: -2, strength: 1 } })], { minTurn: 8 }),
  E('saints', 'martyrs', 'Missionaries Who Gave Their Lives', 'News comes of missionaries and new Christians killed for their faith. Their communities ask Rome to remember them.', [C('Honour them publicly and support their communities', { k: { faith: 3, authority: 2 }, g: { south: 3 } }), C('Pray for them quietly and seek safe passage for others', { k: { stability: 2 }, inf: 1 })], { minTurn: 11 }),
  E('saints', 'printing', 'A Printing Press for the Missions', 'A printing press could produce catechisms, grammars and prayer books for missionaries.', [C('Fund the press', { k: { reach: 3, faith: 1, treasury: -5 } }), C('Rely on manuscripts copied by hand', { k: { treasury: 1, reach: -1 } })], { minTurn: 14 }),
  E('saints', 'americas', 'New Churches in the Americas', 'Bishops in the Americas ask for priests, schools and protection for the native peoples.', [C('Send priests and open schools', { k: { reach: 2, treasury: -4 }, regionId: 'latam', region: { strength: 4 } }), C('Defend the native peoples before the crown', { k: { authority: 3 }, regionId: 'latam', region: { freedom: 4, ties: 2 } })], { minTurn: 17 }),
  E('saints', 'college', 'A College for Missionaries', 'A college in Rome could prepare priests from many nations for missionary work.', [C('Found the college', { k: { stability: 2, reach: 3, treasury: -6 }, g: { clergy: 3 } }), C('Support existing houses of formation', { k: { reach: 1, treasury: -2 }, g: { clergy: 1 } })], { minTurn: 20 }),
  E('saints', 'africa', 'Missions on the African Coast', 'Missionaries ask for support for their work along the African coast.', [C('Support the mission', { k: { reach: 2, treasury: -3 }, regionId: 'africa', region: { strength: 4 } }), C('Ask the orders to share their resources', { k: { unity: 1 }, regionId: 'africa', region: { strength: 2 } })], { minTurn: 23 }),

  // ---------- Crisis Papacies ----------
  E('crisis', 'rival', 'Rival Claims', 'News arrives that a rival has been elected and has returned to Avignon. Princes and universities begin to take sides.', [C('Call for a council of unity', { k: { unity: 2, authority: 2 }, g: { bishops: 2 } }), C('Seek the support of the princes', { k: { stability: 2 }, inf: -2, regionId: 'europe', region: { ties: 3 } }), C('Answer with patience and prayer', { k: { faith: 3 }, g: { laity: 2 } })], { fixedTurn: 0 }),
  E('crisis', 'avignon-memory', 'The Memory of Avignon', 'Many remember the decades when the papal court lived at Avignon, and some fear the papacy could leave Rome again.', [C('Promise to remain in Rome', { k: { stability: 3, authority: 1 }, g: { laity: 3 } }), C('Keep every option open', { k: { unity: -2 }, inf: 2 })], { minTurn: 2 }),
  E('crisis', 'siena', 'A Letter from Siena', 'Catherine of Siena, known for urging the return from Avignon, writes pleading for peace, reform and courage.', [C('Welcome her counsel', { k: { faith: 3, authority: 2 }, g: { laity: 3, trad: 2 } }), C('Thank her and seek advice from the cardinals', { k: { unity: 2 }, g: { bishops: 1 } })], { minTurn: 4 }),
  E('crisis', 'orders', 'Religious Orders Divided', 'Some religious orders are split between the rival claims, and their houses ask for guidance.', [C('Invite their leaders to Rome for talks', { k: { unity: 3 }, inf: -2, g: { clergy: 3 } }), C('Confirm the superiors loyal to Rome', { k: { stability: 2, unity: -2 }, g: { clergy: -1 } })], { minTurn: 6 }),
  E('crisis', 'universities', 'The Universities Debate', 'Masters at the universities write treatises on how the division might be healed.', [C('Invite their proposals', { k: { authority: 2, unity: 1 }, g: { bishops: 1 } }), C('Discourage public debate', { k: { unity: -1, stability: 1 } })], { minTurn: 9 }),
  E('crisis', 'treasury', 'An Empty Treasury', 'War and division have drained the papal finances, and officials ask for new taxes.', [C('Ask the faithful for voluntary gifts', { k: { treasury: 5 }, g: { laity: -1 } }), C('Raise taxes in the Papal States', { k: { treasury: 9, stability: -2 }, g: { laity: -3 } }), C('Cut the costs of the court', { k: { treasury: 3, authority: 2 }, g: { bishops: -1 } })], { minTurn: 12 }),
  E('crisis', 'rome', 'Unrest in Rome', 'Rival factions in Rome unsettle the city, and pilgrims worry for their safety.', [C('Broker peace between the families', { k: { stability: 3 }, inf: -2 }), C('Strengthen the guard of the city', { k: { stability: 2, treasury: -4 } })], { minTurn: 15 }),
  E('crisis', 'constance', 'The Road to Constance', 'Voices across Europe call for a general council to end the division. In time, a council will meet at Constance.', [C('Support the council and seek unity', { k: { unity: 4, authority: 2 }, g: { bishops: 3 } }), C('Send legates to observe and report', { k: { unity: 1 }, inf: 2 })], { minTurn: 19 }),
  E('crisis', 'reform', 'Calls for Reform', 'The faithful ask for reform of the Church in head and members once unity is restored.', [C('Begin reform in the Roman Curia', { k: { stability: 3, authority: 2, unity: -1 }, g: { laity: 3 } }), C('Promise reform after unity is secured', { k: { unity: 2 }, g: { laity: -1 } })], { minTurn: 23 }),
  E('crisis', 'unity', 'A Church Longing for Unity', 'After many years, the faithful long to see one shepherd recognised by all.', [C('Proclaim a year of prayer for unity', { k: { faith: 3, unity: 3 }, g: { laity: 2 } }), C('Write to the princes asking them to support peace', { k: { authority: 2 }, regionId: 'europe', region: { ties: 3 } })], { minTurn: 27 }),
];

export const packEvents = (pack: string | undefined) => PACK_EVENTS.filter((e) => e.pack === pack);
