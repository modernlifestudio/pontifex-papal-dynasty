// Pontifex Build 9: the strategy expansion. 45 more decrees, 12 more actions, 12 more world missions and
// 36 more matters, each built around a real trade-off. Content marked full is shown locked in the free edition.
// British English.
import type { ActionDef, DecreeDef, EventDef, Fx, WorldActionDef } from './types';

const D = (full: boolean, id: string, cat: DecreeDef['cat'], kind: string, title: string, summary: string, inf: number, cost: number, months: number, fx: Fx, ongoing?: [number, Fx], tags: DecreeDef['cat'][] = []): DecreeDef =>
  ({ id, cat, kind, title, summary, inf, cost, months, fx, ongoing: ongoing ? { months: ongoing[0], fx: ongoing[1] } : undefined, tags, ...(full ? { full: true } : {}) });
const T = true, F = false;

/** Tempers the costs aimed at traditionalists and Curia unity so that no single faction is crushed by the expansion. */
function temper(fx: Fx): Fx { const k = { ...(fx.k ?? {}) }; const g = { ...(fx.g ?? {}) }; if ((g.trad ?? 0) < 0) g.trad = Math.round((g.trad as number) * 0.6); if ((k.unity ?? 0) < 0) k.unity = Math.round((k.unity as number) * 0.7); return { ...fx, k, g }; }
const RAW_DECREES: DecreeDef[] = [
  // Doctrine & Liturgy
  D(F, 'catechism-young', 'doctrine', 'Apostolic Exhortation', 'A Catechism for the Young', 'A short, bright catechism written for teenagers. Traditionalists fear it is too thin.', 4, 4, 2, { k: { faith: 3, reach: 1 }, g: { youth: 4, trad: -2, clergy: -1 } }, undefined, ['missions']),
  D(F, 'latin-seminaries', 'doctrine', 'Instruction', 'Latin in the Seminaries', 'Every seminarian must learn Latin. Rome is pleased; the young and the global South are not.', 3, 0, 1, { k: { authority: 1, unity: -1 }, g: { trad: 6, clergy: 1, youth: -3, south: -2 } }),
  D(F, 'sunday-obligation', 'doctrine', 'Apostolic Letter', 'Keeping Sunday Holy', 'A firm reminder of the Sunday obligation. Lapsed parishioners bristle.', 3, 0, 1, { k: { faith: 3, stability: 1 }, g: { laity: -3, trad: 3, clergy: 2 } }),
  D(F, 'marian-year', 'doctrine', 'Proclamation', 'A Marian Year', 'Twelve months of pilgrimages and devotions to Our Lady. Popular, but costly to organise.', 4, 8, 2, { k: { faith: 4, reach: 1, unity: -1 }, g: { south: 3, trad: 2 } }, [12, { k: { faith: 0.1 } }]),
  D(T, 'splendour-conscience', 'doctrine', 'Encyclical', 'The Splendour of Conscience', 'A demanding teaching on moral life. Admired in Rome, resented by many young Catholics.', 5, 0, 2, { k: { authority: 3, faith: 2 }, g: { youth: -3, laity: -2, trad: 3 } }),
  D(T, 'faithful-translations', 'doctrine', 'Decree', 'Faithful Translations of the Mass', 'Rome takes back control of liturgical translations from the bishops.', 4, 0, 2, { k: { stability: 1, unity: -2 }, g: { trad: 5, bishops: -4, laity: -2 } }, undefined, ['curia']),
  D(T, 'eucharistic-revival', 'doctrine', 'Apostolic Letter', 'A Eucharistic Revival', 'Three years of adoration, processions and preaching on the Mass. Slow and expensive, but deep.', 5, 6, 3, { k: { faith: 5 }, g: { clergy: 3, trad: 2, youth: 1 } }, [12, { k: { faith: 0.1, treasury: -0.3 } }]),
  D(F, 'saints-calendar', 'doctrine', 'Decree', 'A New Calendar of Saints', 'Adds saints from Africa, Asia and Latin America and removes some old European feasts.', 3, 0, 1, { k: { stability: 1, reach: 1 }, g: { trad: -4, south: 3 } }, undefined, ['missions']),
  D(T, 'theologians-oath', 'doctrine', 'Motu Proprio', 'An Oath for Theologians', 'Teachers of theology must swear fidelity to the Magisterium. Order returns; debate goes quiet.', 4, 0, 1, { k: { authority: 2, unity: 2, reach: -1 }, g: { clergy: -2, youth: -3, bishops: 2, trad: 4 } }),
  // Charity & Social
  D(F, 'dignity-work', 'charity', 'Encyclical', 'On the Dignity of Work', 'Defends fair pay and rest for workers. Governments and business leaders are irritated.', 4, 0, 2, { k: { authority: 3, reach: 1, stability: -1 }, g: { laity: 3, south: 3, trad: -1 } }),
  D(F, 'welcome-stranger', 'charity', 'Message', 'Welcome the Stranger', 'A strong call to receive refugees. The South applauds; some European parishes are angry.', 3, 0, 1, { k: { authority: 2, faith: 1, stability: -1 }, g: { south: 5, youth: 3, trad: -4, laity: -2 } }, undefined, ['peace']),
  D(T, 'solar-parishes', 'charity', 'Decree', 'Solar Power for Parishes', 'Puts solar panels on churches and schools. Costly now, cheaper bills later.', 4, 12, 2, { k: { reach: 1, authority: 1 }, g: { youth: 4, trad: -1 } }, [24, { k: { treasury: 0.3 } }]),
  D(T, 'hospital-network', 'charity', 'Decree', 'A Network of Catholic Hospitals', 'Funds hundreds of clinics in poor regions. A lasting drain on the treasury.', 5, 20, 3, { k: { faith: 1, authority: 2, reach: 2 }, g: { south: 3, laity: 2 } }, [12, { k: { treasury: -0.5 } }]),
  D(F, 'vatican-shelters', 'charity', 'Rescript', 'Shelters on Vatican Property', 'Opens Vatican buildings to the homeless. Moving, but security and costs rise.', 3, 6, 1, { k: { authority: 2, stability: -1 }, g: { laity: 3, youth: 2, trad: -1 } }),
  D(F, 'common-home', 'charity', 'Encyclical', 'Care for Our Common Home', 'A letter on creation and the poor. The young cheer; traditionalists call it politics.', 4, 0, 2, { k: { reach: 3, authority: 1 }, g: { youth: 6, south: 3, trad: -4, laity: -1 } }, undefined, ['missions']),
  D(T, 'pension-rescue', 'curia', 'Apostolic Constitution', 'Rescuing the Vatican Pension Fund', 'Cuts future pensions to save the fund. Sound finance, bitter staff.', 4, 0, 2, { k: { stability: 2, unity: -2 }, g: { clergy: -3 } }, [24, { k: { treasury: 0.5 } }]),
  D(F, 'parish-food-banks', 'charity', 'Appeal', 'A Food Bank in Every Parish', 'Asks every parish to run a food bank. Bishops grumble about an unfunded order from Rome.', 3, 6, 1, { k: { faith: 2, authority: 1 }, g: { laity: 2, south: 2, bishops: -1 } }),
  D(T, 'arms-trade', 'charity', 'Statement', 'Against the Arms Trade', 'Names the countries that sell weapons to war zones. Courageous, and diplomatically costly.', 4, 0, 1, { k: { authority: 3, stability: -2 }, g: { youth: 3, south: 2, trad: -1 } }, undefined, ['peace']),
  // Missions & Youth
  D(F, 'youth-ministry', 'missions', 'Apostolic Constitution', 'A Ministry for Young People', 'A new office for youth work. Priests already stretched complain about the workload.', 4, 8, 2, { k: { reach: 3 }, g: { youth: 6, clergy: -2 } }),
  D(F, 'parish-twinning', 'missions', 'Instruction', 'Twinning Rich and Poor Parishes', 'Every wealthy parish supports a poor one abroad. Some donors resent being told.', 3, 0, 1, { k: { reach: 2, faith: 1 }, g: { south: 5, laity: -1 } }, undefined, ['charity']),
  D(F, 'lay-catechists', 'missions', 'Motu Proprio', 'The Ministry of Lay Catechists', 'Lay men and women are formally commissioned to teach the faith. Some priests feel sidelined.', 4, 0, 1, { k: { reach: 3, faith: 1 }, g: { laity: 5, south: 3, clergy: -3, trad: -3 } }),
  D(T, 'seminaries-africa', 'missions', 'Decree', 'Seminaries for Africa', 'Builds and staffs new seminaries across Africa. Slow, expensive and transformative.', 5, 12, 3, { k: { reach: 2, faith: 2 }, g: { south: 5, bishops: -1 } }, [12, { k: { reach: 0.1 } }]),
  D(T, 'new-evangelisation', 'missions', 'Apostolic Constitution', 'A Council for the New Evangelisation', 'A new dicastery to win back lapsed Catholics. Another office for the Curia to fight over.', 4, 6, 2, { k: { reach: 2, faith: 2, unity: -1 }, g: { youth: 2 } }, [12, { k: { reach: 0.15 } }], ['curia']),
  D(F, 'marian-shrines', 'missions', 'Decree', 'Revive the Marian Shrines', 'Restores great shrines and their pilgrim trade. Local towns complain of the crowds.', 3, 0, 1, { k: { faith: 2, treasury: 6, stability: -1 }, g: { trad: 2, south: 2 } }),
  D(T, 'more-deacons', 'missions', 'Motu Proprio', 'More Permanent Deacons', 'Ordains many more married deacons to serve parishes without priests.', 4, 0, 2, { k: { reach: 2, stability: 1 }, g: { laity: 3, south: 2, trad: -3, clergy: -1 } }),
  D(F, 'adult-formation', 'missions', 'Apostolic Letter', 'Faith Formation for Adults', 'Evening courses on the faith in every diocese. Priests are stretched even further.', 3, 6, 2, { k: { faith: 3, reach: 1 }, g: { laity: 3, clergy: -2 } }),
  D(T, 'young-missionaries', 'missions', 'Proclamation', 'A Pilgrimage of Young Missionaries', 'Ten thousand young volunteers sent to the peripheries for a year. Expensive, and thrilling.', 5, 12, 3, { k: { reach: 4 }, g: { youth: 5, clergy: -1 } }),
  // Curia Reform
  D(F, 'cardinals-assets', 'curia', 'Motu Proprio', 'Cardinals Declare Their Assets', 'Every cardinal publishes what he owns. Trust rises; the College seethes.', 4, 0, 1, { k: { authority: 3, stability: 2, unity: -3 }, g: { laity: 3, bishops: -3, clergy: -2 } }),
  D(T, 'no-exceptions', 'curia', 'Motu Proprio', 'No Exceptions to Retirement', 'Every bishop and cardinal retires at seventy-five, no favours. Fresh blood; old friends lost.', 4, 0, 1, { k: { stability: 2, authority: 1, unity: -3 }, g: { youth: 1, bishops: -4, clergy: -1 } }),
  D(F, 'women-deacons', 'doctrine', 'Decree', 'A Commission on Women Deacons', 'Asks scholars to study whether women may be ordained deacons. Hope for some, alarm for others.', 4, 0, 1, { k: { reach: 2, unity: -3 }, g: { laity: 4, youth: 4, trad: -6, bishops: -1 } }, undefined, ['curia']),
  D(T, 'ethical-investment', 'curia', 'Instruction', 'Ethical Investment Rules', 'Sells holdings in arms, gambling and polluters. Admired, but returns will fall.', 4, 0, 2, { k: { stability: 2, authority: 2 }, g: { youth: 3 } }, [24, { k: { treasury: -0.4 } }]),
  D(F, 'power-to-bishops', 'curia', 'Motu Proprio', 'Power to the Bishops’ Conferences', 'Hands real authority to national bishops. They love it; Rome looks weaker.', 3, 0, 1, { k: { authority: -2, stability: -1 }, g: { bishops: 6, south: 2, trad: -3 } }),
  D(T, 'rome-names-bishops', 'curia', 'Motu Proprio', 'Rome Names the Bishops', 'Takes bishop appointments firmly back into papal hands. Order, at the price of goodwill.', 4, 0, 1, { k: { authority: 3, stability: 1, unity: -2 }, g: { bishops: -6, trad: 2, south: -2 } }),
  D(F, 'whistleblowers', 'curia', 'Rescript', 'Protection for Whistleblowers', 'Anyone reporting wrongdoing in the Church is protected. Clergy fear witch hunts.', 3, 0, 1, { k: { stability: 2, authority: 2 }, g: { laity: 3, youth: 2, clergy: -3, bishops: -2 } }),
  D(T, 'sell-property', 'curia', 'Rescript', 'Selling Vatican Property Abroad', 'Sells flats and offices across Europe. Quick money, less rent for years to come.', 4, 0, 1, { k: { treasury: 18, stability: -1 }, g: { trad: -3, clergy: -1 } }, [24, { k: { treasury: -0.2 } }]),
  D(T, 'abuse-tribunal', 'curia', 'Apostolic Constitution', 'A Tribunal for Abuse Cases', 'A permanent court to judge abuse and cover-ups, bishops included.', 5, 4, 2, { k: { authority: 4, faith: 1, unity: -1 }, g: { laity: 4, youth: 3, bishops: -4, clergy: -3 } }),
  // Ecumenism & Peace
  D(F, 'ceasefire-appeal', 'peace', 'Appeal', 'An Appeal for a Ceasefire', 'A public plea to warring nations. The world listens, but some governments take offence.', 3, 0, 1, { k: { authority: 3, reach: 1, stability: -1 }, g: { youth: 2, south: 2 } }),
  D(F, 'elder-brothers', 'peace', 'Declaration', 'Our Elder Brothers in Faith', 'A warm declaration on friendship with the Jewish people.', 3, 0, 1, { k: { authority: 2, reach: 1, unity: -1 }, g: { trad: -3, bishops: 1 } }),
  D(T, 'return-relics', 'peace', 'Gesture', 'Returning Relics to the Orthodox', 'Sends ancient relics back to their Orthodox homes. Friendship abroad, grumbling at home.', 4, 0, 1, { k: { reach: 2, authority: 1, unity: -1 }, g: { trad: -4, bishops: 2 } }),
  D(T, 'death-penalty', 'peace', 'Encyclical', 'Against the Death Penalty Everywhere', 'Calls on every nation to abolish capital punishment. Some governments are offended.', 5, 0, 2, { k: { authority: 3, stability: -1 }, g: { youth: 3, trad: -3 } }, undefined, ['doctrine']),
  D(T, 'peacebuilders', 'peace', 'Apostolic Constitution', 'Catholic Peacebuilders', 'Trains lay peacemakers for conflict zones. A slow-burning investment in influence.', 5, 8, 2, { k: { authority: 2, reach: 1 }, g: { youth: 3, clergy: -1 } }, [12, { k: { authority: 0.1 } }]),
  D(F, 'religious-freedom', 'peace', 'Declaration', 'A Declaration on Religious Freedom', 'Defends the freedom of every faith, everywhere. Some regimes take it personally.', 3, 0, 1, { k: { reach: 2, authority: 2, stability: -1 }, g: { south: 3, trad: -2 } }),
  D(T, 'anglican-healing', 'peace', 'Joint Declaration', 'Healing with the Anglicans', 'A joint declaration with Canterbury. Ecumenists rejoice; traditionalists see surrender.', 4, 0, 2, { k: { reach: 2, unity: -2 }, g: { laity: 2, trad: -4, bishops: 1 } }),
  D(F, 'interfaith-council', 'peace', 'Apostolic Constitution', 'A Standing Interfaith Council', 'Permanent talks with Muslim, Jewish and other leaders. Bridges abroad, eyebrows at home.', 4, 0, 1, { k: { authority: 2, reach: 2, unity: -1 }, g: { south: 2, trad: -4, youth: 2 } }),
  D(T, 'beijing-accord', 'peace', 'Provisional Agreement', 'An Accord with Beijing on Bishops', 'Bishops recognised by Rome and the state. Reach grows; critics call it a betrayal.', 5, 0, 2, { k: { reach: 3, stability: -1, unity: -3, authority: -1 }, g: { trad: -4, bishops: -2, south: 1 } }),
];

export const DECREES_2: DecreeDef[] = RAW_DECREES.map((d) => ({ ...d, fx: temper(d.fx) }));

const A = (full: boolean, id: string, kind: ActionDef['kind'], title: string, desc: string, inf: number, cost: number, cd: number, fx: Fx, extra: Partial<ActionDef> = {}): ActionDef => ({ id, kind, title, desc, inf, cost, cd, fx, ...extra, ...(full ? { full: true } : {}) });
const RAW_ACTIONS: ActionDef[] = [
  A(F, 'journey-holyland', 'journey', 'Pilgrimage to the Holy Land', 'Jerusalem, Bethlehem and Galilee. Moving, but security is a constant worry.', 5, 7, 8, { k: { reach: 2, authority: 3, stability: -1 }, g: { trad: 2 }, regionId: 'mideast', region: { ties: 5, freedom: 3 } }),
  A(T, 'journey-pacific', 'journey', 'Journey to the Pacific Islands', 'Remote islands threatened by rising seas. Long and costly, but unforgettable.', 4, 9, 8, { k: { reach: 3, authority: 1 }, g: { youth: 3, south: 2 }, regionId: 'asia', region: { strength: 3, ties: 3 } }),
  A(F, 'beatify-scientist', 'canonisation', 'Beatify a Scientist-Priest', 'Honour a priest who pioneered modern astronomy.', 2, 2, 8, { k: { faith: 1, reach: 2 }, g: { youth: 2, trad: -1 } }),
  A(T, 'beatify-couple', 'canonisation', 'Beatify a Married Couple', 'Raise an ordinary husband and wife to the altars.', 2, 2, 8, { k: { faith: 1 }, g: { laity: 4, youth: 1 } }),
  A(F, 'aud-unions', 'audience', 'Audience for Trade Unions', 'Meet workers’ leaders from around the world. Employers are less pleased.', 2, 0, 5, { k: { authority: 1, stability: -1 }, g: { laity: 3, south: 2 } }),
  A(T, 'aud-scientists', 'audience', 'Meet the Academy of Sciences', 'A day with leading scientists on faith and reason.', 2, 0, 6, { k: { reach: 2 }, g: { youth: 2, trad: -2 } }),
  A(F, 'synod-women', 'synod', 'Synod on Women in the Church', 'Bishops and lay women debate the role of women. Expect fierce argument.', 6, 5, 18, { k: { reach: 2, unity: -3 }, g: { laity: 5, youth: 3, trad: -5 } }),
  A(T, 'synod-amazon', 'synod', 'Synod for the Amazon', 'A synod on the forest, its peoples and its missions.', 6, 6, 18, { k: { reach: 3, unity: -2 }, g: { south: 6, trad: -4 } }),
  A(F, 'christmas-concert', 'event', 'Christmas Concert in the Vatican', 'Choirs and soloists in the Paul VI Hall, broadcast worldwide.', 1, 3, 12, { k: { reach: 2 }, g: { youth: 2, trad: -1 } }, { months: [11] }),
  A(T, 'holy-door', 'event', 'Open a Holy Door', 'A special year of mercy. Crowds pour in; Rome strains under the weight.', 5, 10, 24, { k: { faith: 5, reach: 2, stability: -1 }, g: { trad: 2 } }),
  A(F, 'gospel-audio', 'media', 'Daily Gospel Audio', 'A short daily reflection in forty languages.', 2, 2, 4, { k: { reach: 2 }, g: { youth: 2, trad: -1 } }),
  A(T, 'observatory-online', 'media', 'Open the Vatican Observatory Online', 'Live telescope nights from Castel Gandolfo for schools worldwide.', 2, 0, 8, { k: { reach: 2 }, g: { youth: 3, trad: -1 } }),
];

export const ACTIONS_2: ActionDef[] = RAW_ACTIONS.map((a) => ({ ...a, fx: temper(a.fx) }));

const W = (full: boolean, id: string, title: string, desc: string, inf: number, cost: number, fx: Fx, needs?: WorldActionDef['needs']): WorldActionDef => ({ id, title, desc, inf, cost, fx, ...(needs ? { needs } : {}), ...(full ? { full: true } : {}) });
export const WORLD_ACTIONS_2: WorldActionDef[] = [
  W(F, 'university', 'Found a Catholic University', 'A lasting centre of learning. Very expensive.', 3, 14, { k: { reach: 1 }, region: { strength: 6, freedom: 1 } }),
  W(F, 'hospital', 'Build a Mission Hospital', 'Care for the sick wins hearts and governments alike.', 1, 10, { k: { authority: 1 }, region: { ties: 4, strength: 3 } }),
  W(F, 'recall-nuncio', 'Recall the Nuncio in Protest', 'A loud protest against persecution. Freedom may improve; relations will suffer.', 2, 0, { k: { authority: 2 }, g: { trad: 2 }, region: { ties: -10, freedom: 5 } }, 'persecution'),
  W(T, 'concordat', 'Negotiate a Concordat', 'A treaty guaranteeing the Church’s rights. Costs a great deal of Influence.', 7, 0, { k: { stability: 2 }, region: { ties: 10, freedom: 4 } }),
  W(F, 'quiet-diplomacy', 'Quiet Diplomacy', 'Patient talks behind closed doors. Effective, but critics call it weakness.', 3, 0, { k: { authority: -1 }, g: { trad: -1 }, region: { ties: 6, freedom: 1 } }),
  W(F, 'youth-festival', 'Regional Youth Festival', 'A weekend of music, prayer and catechesis for young people.', 2, 6, { k: { stability: -1 }, g: { youth: 3 }, region: { strength: 4 } }),
  W(T, 'regional-seminary', 'Open a Regional Seminary', 'Train local priests for local parishes.', 3, 9, { k: { reach: 1 }, g: { clergy: 2 }, region: { strength: 5 } }),
  W(T, 'peace-envoy', 'Send a Peace Envoy', 'A cardinal travels to mediate between warring sides. It may not end well.', 4, 3, { k: { authority: 2, stability: -1 }, region: { freedom: 5, ties: 3 } }),
  W(F, 'radio-station', 'Fund a Catholic Radio Station', 'Reaches millions. Governments are wary of an independent voice.', 1, 6, { k: { reach: 1 }, region: { strength: 3, ties: -2 } }),
  W(T, 'underground-church', 'Support the Underground Church', 'Secret help for persecuted believers. Faith grows; the regime is enraged.', 3, 3, { k: { faith: 2 }, g: { trad: 2 }, region: { strength: 6, ties: -8 } }, 'persecution'),
  W(T, 'restore-churches', 'Restore Historic Churches', 'Repairs ancient churches with local partners. Good for pride and tourism.', 1, 8, { g: { trad: 2 }, region: { ties: 3, strength: 2 } }),
  W(T, 'aid-corridors', 'Appeal for Humanitarian Corridors', 'Publicly demands safe passage for civilians. Freedom rises; governments bristle.', 3, 2, { k: { authority: 2 }, g: { south: 2 }, region: { freedom: 4, ties: -3 } }),
];

type Ch = EventDef['choices'][number];
const C = (label: string, fx: Fx): Ch => ({ label, fx });
const E = (id: string, title: string, text: string, choices: Ch[], extra: Partial<EventDef> = {}): EventDef => ({ id, title, text, choices, ...extra });
const LATE = { minTurn: 30 } as const;

export const STRATEGY_EVENTS: EventDef[] = [
  E('st-curia-vs-crowds', 'The Curia or the Crowds', 'Your secretary of state wants a quiet year to steady the Curia. Your press office wants a bold gesture that would delight the faithful.', [
    C('Give the Curia its quiet year', { k: { unity: 3, reach: -1 }, g: { clergy: 2, bishops: 2, laity: -2, youth: -2 } }),
    C('Make the bold gesture', { k: { reach: 2, unity: -2 }, g: { laity: 3, youth: 3, clergy: -2 } }),
  ]),
  E('st-arms-dealer', 'A Generous Donor with a Past', 'An arms manufacturer offers €20m for Vatican charities. The money would help, but the story would follow you.', [
    C('Accept the gift quietly', { k: { treasury: 20, authority: -4 }, g: { youth: -3 } }),
    C('Refuse it publicly', { k: { authority: 3 }, g: { youth: 2, laity: 1 } }),
    C('Accept it for refugees only', { k: { treasury: 8, authority: -1 }, g: { south: 2 } }),
  ]),
  E('st-dictator-visit', 'A Dictator Requests an Audience', 'A ruler accused of jailing priests asks to meet you. He hints that the prisoners could be freed.', [
    C('Meet him and press for the prisoners', { k: { authority: -2 }, g: { trad: -1 }, region: { freedom: 6, ties: 4 }, regionId: 'asia' }),
    C('Refuse to meet him', { k: { authority: 2 }, region: { ties: -6 }, regionId: 'asia' }),
  ]),
  E('st-cardinal-plot', 'Whispers of a Plot', 'A loyal monsignor warns that three cardinals are quietly gathering votes against your reforms.', [
    C('Confront them privately', { k: { unity: -2, authority: 2 }, g: { bishops: -2 } }),
    C('Win them over with appointments', { k: { unity: 3, stability: -2 }, g: { bishops: 2 }, inf: -3 }),
    C('Ignore the gossip', { k: { unity: -3 } }),
  ]),
  E('st-budget-choice', 'Money for One Cause Only', 'The treasury can fund either a new mission drive or repairs to St Peter’s, but not both this year.', [
    C('Fund the missions', { k: { reach: 3, treasury: -6 }, g: { south: 2, trad: -2 } }),
    C('Repair St Peter’s', { k: { stability: 2, treasury: -6 }, g: { trad: 3, youth: -1 } }),
    C('Do neither and save the money', { k: { treasury: 4, reach: -1 }, g: { laity: -1 } }),
  ]),
  E('st-young-priest', 'A Priest Goes Viral', 'A young priest’s blunt online sermons draw millions of views, and dozens of complaints from bishops.', [
    C('Praise his zeal', { k: { reach: 3 }, g: { youth: 4, bishops: -3 } }),
    C('Ask him to tone it down', { k: { unity: 2 }, g: { bishops: 2, youth: -3 } }),
  ]),
  E('st-schism-threat', 'A Bishop Threatens to Break Away', 'A traditionalist bishop says he will ordain his own bishops without your permission.', [
    C('Meet him and offer concessions', { k: { unity: 3, authority: -2 }, g: { trad: 4, laity: -2 } }),
    C('Warn him of excommunication', { k: { authority: 2, unity: -3 }, g: { trad: -5, bishops: 1 } }),
  ], { minTurn: 6 }),
  E('st-government-tax', 'A Government Moves to Tax Church Property', 'A European government plans to tax church buildings. Its prime minister wants a deal.', [
    C('Fight it in the courts', { k: { treasury: -5, authority: 1 }, g: { trad: 2 }, region: { ties: -5 }, regionId: 'europe' }),
    C('Negotiate a compromise', { k: { treasury: -2, stability: 1 }, region: { ties: 4 }, regionId: 'europe' }),
    C('Accept it and sell empty buildings', { k: { treasury: 6, faith: -2 }, g: { trad: -3 }, region: { ties: 3 }, regionId: 'europe' }),
  ]),
  E('st-youth-demand', 'Young Catholics Want a Voice', 'A youth network asks for a seat at the next synod. Older bishops are uneasy.', [
    C('Give them seats', { k: { reach: 2, unity: -1 }, g: { youth: 5, bishops: -2 } }),
    C('Offer a separate youth forum', { g: { youth: 1, bishops: 1 } }),
    C('Decline politely', { k: { unity: 1 }, g: { youth: -4 } }),
  ]),
  E('st-relic-sale', 'A Museum Wants to Buy a Treasure', 'A wealthy museum offers €30m for a medieval reliquary kept in a Vatican storeroom.', [
    C('Sell it', { k: { treasury: 30, faith: -2 }, g: { trad: -5 } }),
    C('Lend it for a fee', { k: { treasury: 8, reach: 1 }, g: { trad: -1 } }),
    C('Keep it in Rome', { g: { trad: 2 } }),
  ]),
  E('st-famine', 'Famine in the Horn of Africa', 'Aid agencies ask the Church to lead a relief appeal. It would mean diverting funds from Rome.', [
    C('Lead the appeal and fund it', { k: { treasury: -10, authority: 3, faith: 2 }, g: { south: 5 }, region: { strength: 3, ties: 3 }, regionId: 'africa' }),
    C('Lend the Church’s voice only', { k: { authority: 1 }, g: { south: 1 } }),
  ]),
  E('st-press-leak', 'Leaked Documents', 'A journalist has obtained internal Curia emails showing petty feuds and wasted money.', [
    C('Order a public inquiry', { k: { stability: -2, authority: 2 }, g: { laity: 3, clergy: -3 } }),
    C('Say nothing and find the leaker', { k: { authority: -3, unity: 2 }, g: { clergy: 1 } }),
  ]),
  E('st-two-dioceses', 'Two Dioceses, One Bishop', 'Shrinking congregations mean two Italian dioceses could merge. Both towns are up in arms.', [
    C('Merge them', { k: { treasury: 3, stability: 1 }, g: { trad: -3, laity: -2 } }),
    C('Keep both open', { k: { treasury: -3 }, g: { trad: 2 } }),
  ]),
  E('st-election-endorse', 'An Election and a Plea', 'A candidate promising to protect religious schools asks for a word of support from Rome.', [
    C('Stay strictly neutral', { k: { stability: 1 }, g: { laity: -1 } }),
    C('Praise his policy, not the man', { k: { authority: -1 }, g: { trad: 2, youth: -2 }, region: { ties: 3 }, regionId: 'namerica' }),
  ]),
  E('st-amazon-mining', 'Mining in the Amazon', 'Indigenous leaders ask you to condemn a mining project that is destroying their forest. The government is a close partner.', [
    C('Condemn the project', { k: { authority: 3 }, g: { south: 4, youth: 3 }, region: { ties: -6, freedom: 3 }, regionId: 'latam' }),
    C('Call for dialogue', { k: { stability: 1 }, g: { south: -2 }, region: { ties: 2 }, regionId: 'latam' }),
  ]),
  E('st-seminary-scandal', 'Trouble at a Seminary', 'Reports of bullying and secrecy emerge from a large seminary. Its rector is a friend of three cardinals.', [
    C('Close it and start again', { k: { authority: 3, unity: -3 }, g: { laity: 3, clergy: -3 } }),
    C('Replace the rector quietly', { k: { stability: 1, authority: -1 } }),
  ]),
  E('st-orthodox-council', 'An Invitation from Constantinople', 'The Ecumenical Patriarch invites you to a joint council. Traditionalists are alarmed; the bishops are enthusiastic.', [
    C('Accept with joy', { k: { reach: 3, unity: -2 }, g: { trad: -4, bishops: 3 } }),
    C('Send a delegation instead', { k: { reach: 1 }, g: { bishops: 1 } }),
  ], LATE),
  E('st-vatican-strike', 'Vatican Workers Threaten to Strike', 'Museum guards and gardeners want a pay rise. The museums are the Vatican’s best earners.', [
    C('Grant the rise', { k: { treasury: -8, unity: 2 }, g: { laity: 2 } }),
    C('Offer half', { k: { treasury: -3 }, g: { laity: -1 } }),
    C('Refuse', { k: { treasury: -6, stability: -3 }, g: { laity: -3 } }),
  ]),
  E('st-climate-summit', 'A Climate Summit Invitation', 'World leaders invite you to open their climate summit. Some Catholics say it is not the Pope’s business.', [
    C('Go and speak plainly', { k: { reach: 3, authority: 2 }, g: { youth: 4, trad: -3 } }),
    C('Send a written message', { k: { reach: 1 }, g: { youth: 1 } }),
  ]),
  E('st-liturgy-war', 'The Liturgy Wars Return', 'Rival petitions arrive: one asks you to restrict the old Mass, the other to protect it.', [
    C('Restrict the old Mass', { k: { stability: 2, unity: -3 }, g: { trad: -7, bishops: 3 } }),
    C('Protect the old Mass', { k: { unity: -2 }, g: { trad: 6, bishops: -3, youth: -1 } }),
    C('Ask both sides for patience', { k: { authority: -1 }, g: { trad: -1, bishops: -1 } }),
  ], { minTurn: 4 }),
  E('st-cardinal-rich', 'A Cardinal’s Luxury Flat', 'Newspapers reveal a cardinal renovated his flat with charity money.', [
    C('Remove him from office', { k: { authority: 3, unity: -2 }, g: { laity: 3, clergy: -2 } }),
    C('Make him repay it quietly', { k: { treasury: 2, authority: -2 } }),
  ]),
  E('st-asia-converts', 'A Wave of Conversions', 'Thousands seek baptism in a region where conversion is frowned upon. Local bishops ask for caution.', [
    C('Celebrate it openly', { k: { reach: 3, faith: 2 }, region: { strength: 5, ties: -5, freedom: -2 }, regionId: 'asia' }),
    C('Ask for discretion', { region: { strength: 2, ties: 1 }, regionId: 'asia' }),
  ]),
  E('st-loan-offer', 'A Bank Offers a Cheap Loan', 'A Swiss bank offers €40m at a low rate, repayable over ten years.', [
    C('Take the loan', { k: { treasury: 40, stability: -3 }, g: { clergy: -1 } }),
    C('Decline', { k: { stability: 1 } }),
  ]),
  E('st-nun-protest', 'Sisters Speak Out', 'Women religious publish a letter complaining that their work is unpaid and unseen.', [
    C('Meet them and act', { k: { authority: 2, treasury: -4 }, g: { laity: 3, youth: 2, trad: -1 } }),
    C('Thank them warmly', { g: { laity: -1 } }),
  ]),
  E('st-border-wall', 'A Wall on the Border', 'A government is building a border wall. Your bishops there ask you to speak.', [
    C('Speak against it', { k: { authority: 2 }, g: { south: 4, trad: -2 }, region: { ties: -6 }, regionId: 'namerica' }),
    C('Pray publicly for migrants', { k: { faith: 1 }, g: { south: 1 } }),
  ]),
  E('st-holy-site', 'Clashes at a Holy Site', 'Violence has broken out near a shrine in the Holy Land. Both sides want your support.', [
    C('Call for calm and send an envoy', { k: { authority: 2, treasury: -3 }, region: { freedom: 3, ties: 2 }, regionId: 'mideast' }),
    C('Condemn the attackers by name', { k: { authority: 1 }, g: { trad: 2 }, region: { ties: -6 }, regionId: 'mideast' }),
  ]),
  E('st-cardinals-age', 'An Ageing College of Cardinals', 'Most cardinals are over seventy-five. Naming younger ones would reshape the next conclave.', [
    C('Name a young, global batch', { k: { reach: 2, unity: -2 }, g: { south: 4, youth: 2, trad: -2 } }),
    C('Name trusted Roman hands', { k: { unity: 3 }, g: { bishops: 2, south: -3 } }),
  ], LATE),
  E('st-encyclical-leak', 'A Draft Encyclical Leaks', 'An early draft of your next teaching letter is quoted in the press, out of context.', [
    C('Publish the final text early', { k: { authority: 1, stability: -1 }, inf: -2 }),
    C('Say nothing and finish it properly', { k: { authority: -2 } }),
  ], LATE),
  E('st-curia-strike', 'The Curia Drags Its Feet', 'Officials are quietly stalling your decrees. Morale in the Curia is low.', [
    C('Hold a retreat for the Curia', { k: { unity: 4, treasury: -3 }, inf: -2 }),
    C('Replace the worst offenders', { k: { unity: -2, stability: 2 }, g: { clergy: -2 } }),
  ], { maxKpi: ['unity', 40] }),
  E('st-empty-pews', 'Empty Pews', 'Mass attendance has fallen sharply. Bishops are asking for a lead from Rome.', [
    C('Launch a mission to lapsed Catholics', { k: { faith: 3, treasury: -5 }, g: { laity: 2 } }),
    C('Call a year of prayer', { k: { faith: 2 }, g: { trad: 1 } }),
  ], { maxKpi: ['faith', 40] }),
  E('st-bankruptcy-diocese', 'A Diocese Goes Bankrupt', 'A large diocese cannot pay abuse settlements and asks Rome for help.', [
    C('Bail it out', { k: { treasury: -15, authority: 2 }, g: { laity: 2 } }),
    C('Let it restructure alone', { k: { authority: -2, stability: -1 }, g: { bishops: -2 } }),
  ], LATE),
  E('st-papal-health', 'The Doctors Urge Rest', 'Your physicians want you to cancel travel for six months.', [
    C('Follow their advice', { k: { reach: -2 }, age: -1 }),
    C('Keep travelling', { k: { reach: 1 }, age: 1 }),
  ], LATE),
  E('st-rival-council', 'The Bishops Want a Council', 'A group of bishops calls for a new ecumenical council to settle the big questions.', [
    C('Announce preparations', { k: { unity: -3, reach: 3, authority: 2 }, g: { bishops: 4, trad: -3 }, inf: -4 }),
    C('Say the time is not right', { k: { unity: 2 }, g: { bishops: -3 } }),
  ], LATE),
  E('st-nuncio-expelled', 'Your Nuncio Is Expelled', 'A government has thrown out your ambassador after a sermon by a local bishop.', [
    C('Back the bishop', { k: { authority: 2 }, g: { trad: 2 }, region: { ties: -8 }, regionId: 'latam' }),
    C('Seek a quiet reconciliation', { k: { authority: -1 }, region: { ties: 4 }, regionId: 'latam' }),
  ], LATE),
  E('st-young-cardinal', 'A Popular Young Cardinal', 'A charismatic cardinal is drawing crowds. Some say he is campaigning for the next conclave.', [
    C('Give him a major role', { k: { reach: 2, unity: -2 }, g: { youth: 3 } }),
    C('Keep him at arm’s length', { k: { unity: 1 }, g: { youth: -2 } }),
  ], LATE),
  E('st-final-push', 'History Is Watching', 'Your advisers say the next year could define your whole pontificate.', [
    C('Focus on unity at home', { k: { unity: 3, reach: -1 }, g: { bishops: 2, trad: 2 } }),
    C('Focus on the wider world', { k: { reach: 3, unity: -1 }, g: { south: 2, youth: 2 } }),
    C('Focus on the poor', { k: { faith: 2, authority: 1, treasury: -5 }, g: { south: 2, laity: 2 } }),
  ], { minTurn: 48 }),
];
