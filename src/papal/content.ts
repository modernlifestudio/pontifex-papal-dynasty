// Pontifex Papal Desk content: decrees, pastoral actions, world actions, events and objectives. British English throughout.
import { CHAIN_EVENTS } from './content-chains';
import { CHAIN_EVENTS_2 } from './content-chains-2';
import { DECREES_2, ACTIONS_2, WORLD_ACTIONS_2, STRATEGY_EVENTS } from './content-strategy';
import { DECREES_3, ACTIONS_3, WORLD_ACTIONS_3, EVENTS_3 } from './content-full';
import type { Fx, DecreeDef, ActionDef, WorldActionDef, EventDef, ObjectiveDef, RegionId } from './types';

const D = (id: string, cat: DecreeDef['cat'], kind: string, title: string, summary: string, inf: number, cost: number, months: number, fx: Fx, ongoing?: [number, Fx], tags: DecreeDef['cat'][] = []): DecreeDef => ({ id, cat, kind, title, summary, inf, cost, months, fx, ongoing: ongoing ? { months: ongoing[0], fx: ongoing[1] } : undefined, tags });

export const DECREES: DecreeDef[] = [
  // Doctrine & Liturgy
  D('light-of-faith', 'doctrine', 'Encyclical', 'On the Light of Faith', 'A teaching letter renewing confidence in the Creed for a sceptical age.', 4, 0, 2, { k: { faith: 4, authority: 2 }, g: { trad: 3, clergy: 2, youth: -1 } }, [12, { k: { faith: 0.15 } }]),
  D('reverence-altar', 'doctrine', 'Apostolic Letter', 'Reverence at the Altar', 'Clear, dignified norms for the celebration of Mass in every parish.', 3, 0, 1, { k: { stability: 2, unity: 1 }, g: { trad: 5, clergy: 2, laity: -2, youth: -2 } }),
  D('ancient-rite', 'doctrine', 'Motu Proprio', 'Freedom of the Ancient Rite', 'Allows priests to celebrate the older form of the Mass without special permission.', 4, 0, 1, { k: { faith: 1, unity: -3, stability: -1 }, g: { trad: 8, bishops: -3, laity: -1 } }),
  D('joy-family', 'doctrine', 'Exhortation', 'The Joy of the Family', 'Warm pastoral guidance for married couples, parents and children.', 3, 0, 2, { k: { faith: 3 }, g: { laity: 4, youth: 1, trad: -1 } }, [12, { k: { faith: 0.1 } }], ['charity']),
  D('stewardship', 'doctrine', 'Encyclical', 'On Creation and Stewardship', 'Calls every Catholic to care for the earth as a gift entrusted to us.', 4, 0, 3, { k: { authority: 5, reach: 2 }, g: { youth: 5, south: 4, trad: -3 } }, undefined, ['peace']),
  D('year-eucharist', 'doctrine', 'Apostolic Constitution', 'Year of the Eucharist', 'Twelve months of adoration, processions and teaching on the Mass.', 5, 6, 2, { k: { faith: 5, stability: 1 }, g: { clergy: 3, laity: 2 } }, [12, { k: { faith: 0.2 } }]),
  D('faith-reason', 'doctrine', 'Encyclical', 'Faith and Reason Online', 'How to think, pray and argue well in a world of screens and feeds.', 4, 0, 3, { k: { authority: 3, reach: 2 }, g: { youth: 3, trad: -1 } }, undefined, ['missions']),
  D('clear-missal', 'doctrine', 'Apostolic Letter', 'A Clearer Missal Translation', 'Plainer English and Spanish prayers so every congregation can follow.', 3, 0, 2, { k: { faith: 1, unity: -1 }, g: { laity: 3, youth: 2, trad: -4, bishops: 1 } }),
  D('dignity-tech', 'doctrine', 'Declaration', 'Human Dignity and New Technology', 'Sets out moral limits for machines, data and genetic science.', 4, 0, 2, { k: { authority: 4 }, g: { youth: 2 } }, [12, { k: { reach: 0.1 } }], ['peace']),
  // Charity & Social
  D('fair-wages', 'charity', 'Encyclical', 'On Labour and Fair Wages', 'Defends workers, fair pay and the dignity of honest work.', 4, 0, 2, { k: { authority: 4 }, g: { laity: 3, south: 4, bishops: 1 } }, undefined, ['peace']),
  D('open-doors', 'charity', 'Apostolic Letter', 'Open Doors for Migrants', 'Asks every diocese to welcome and protect those fleeing danger.', 4, 4, 1, { k: { authority: 4, reach: 1 }, g: { south: 6, youth: 2, trad: -4, laity: -1 } }),
  D('debt-relief', 'charity', 'Motu Proprio', 'Jubilee Debt Relief Appeal', 'Urges wealthy nations to cancel the debts of the poorest countries.', 5, 8, 2, { k: { authority: 6, reach: 2 }, g: { south: 6 } }, undefined, ['peace']),
  D('elderly-lonely', 'charity', 'Exhortation', 'Care for the Elderly and Lonely', 'Parish visiting schemes so no older person is left alone.', 3, 3, 1, { k: { faith: 2 }, g: { laity: 4 } }),
  D('caritas-fund', 'charity', 'Apostolic Constitution', 'Global Caritas Fund', 'A permanent fund for famine, flood and disaster relief worldwide.', 4, 12, 3, { k: { authority: 3 } }, [24, { k: { authority: 0.2 }, g: { south: 0.2 } }]),
  D('bread-hungry', 'charity', 'Encyclical', 'Bread for the Hungry', 'A worldwide campaign against hunger led by parishes and religious orders.', 4, 5, 2, { k: { authority: 5, faith: 1 }, g: { south: 5 } }),
  D('mother-child', 'charity', 'Apostolic Letter', 'Protecting Mother and Child', 'Support for expectant mothers alongside the Church’s teaching on life.', 4, 0, 1, { k: { faith: 2, authority: 1, reach: -1 }, g: { trad: 5, laity: 1, youth: -2 } }, undefined, ['doctrine']),
  D('clean-water', 'charity', 'Declaration', 'Clean Water for Every Parish', 'Funds wells and clean water projects through parish twinning.', 3, 10, 2, { k: { reach: 3, authority: 2 }, g: { south: 7 } }, undefined, ['missions']),
  // Missions & Youth
  D('youth-gathering', 'missions', 'Apostolic Letter', 'World Youth Gathering', 'Calls young Catholics from every continent to a week of prayer and festival.', 3, 10, 3, { k: { faith: 3, reach: 2 }, g: { youth: 8 } }, [6, { k: { faith: 0.2 } }]),
  D('missionary-mandate', 'missions', 'Exhortation', 'A New Missionary Mandate', 'Sends every parish outward to share the Gospel with its neighbours.', 4, 0, 2, { k: { reach: 3 }, g: { south: 3, clergy: 2 } }, [18, { k: { reach: 0.2 } }]),
  D('digital-catechesis', 'missions', 'Motu Proprio', 'Catechesis for the Digital Generation', 'Short, beautiful lessons on the faith for phones and tablets.', 3, 5, 2, { k: { faith: 2 }, g: { youth: 5, trad: -1 } }, [12, { k: { faith: 0.1 } }]),
  D('lay-corps', 'missions', 'Apostolic Constitution', 'Lay Missionary Corps', 'Trains ordinary Catholics to serve abroad for a year of mission.', 5, 6, 3, { k: { reach: 3 }, g: { laity: 5, clergy: -2 } }, [12, { k: { reach: 0.2 } }], ['curia']),
  D('vocations-year', 'missions', 'Apostolic Letter', 'Year of Vocations', 'A year of prayer and invitation for new priests and religious.', 3, 4, 2, { k: { stability: 2 }, g: { clergy: 4, youth: 2 } }, [12, { k: { stability: 0.15 } }]),
  D('schools-all', 'missions', 'Encyclical', 'Schools Open to All', 'Catholic schools to admit children of every background and income.', 4, 6, 2, { k: { authority: 2 }, g: { youth: 4, south: 3 } }, undefined, ['charity']),
  D('pilgrim-routes', 'missions', 'Exhortation', 'Pilgrim Routes Renewed', 'Restores ancient pilgrim ways and welcomes travellers to Rome.', 2, 5, 1, { k: { faith: 2 }, g: { laity: 2 } }, [12, { k: { treasury: 0.6 } }]),
  D('city-mission', 'missions', 'Apostolic Letter', 'Mission to the Cities', 'Street chaplains, night churches and cafés in the world’s great cities.', 3, 4, 2, { k: { reach: 2, faith: 2 }, g: { youth: 3 } }),
  // Curia Reform
  D('curia-reform', 'curia', 'Apostolic Constitution', 'Reform of the Curia', 'Slims and reorganises the Vatican departments around service, not status.', 6, 0, 3, { k: { unity: -3 }, g: { bishops: 3, clergy: -2, laity: 3 } }, [24, { k: { unity: 0.25, stability: 0.1 } }]),
  D('transparent-finance', 'curia', 'Motu Proprio', 'Transparent Vatican Finances', 'Publishes audited accounts every year for all to see.', 4, 0, 2, { k: { authority: 4 }, g: { bishops: -2, laity: 4 } }, [24, { k: { treasury: 0.4 } }]),
  D('safeguarding', 'curia', 'Apostolic Letter', 'Safeguarding Charter', 'Firm, independent safeguards to protect children and vulnerable adults.', 5, 4, 1, { k: { authority: 6, stability: 2 }, g: { laity: 5, clergy: -2 } }),
  D('term-limits', 'curia', 'Motu Proprio', 'Term Limits for Curial Heads', 'Heads of Vatican offices serve fixed five-year terms.', 4, 0, 1, { k: { unity: -4 }, g: { bishops: -3, laity: 3, youth: 2 } }, [12, { k: { unity: 0.2 } }]),
  D('synodal-councils', 'curia', 'Apostolic Constitution', 'Synodal Councils in Every Diocese', 'Lay men and women advise their bishop in every diocese.', 5, 0, 3, { k: { unity: -2 }, g: { laity: 5, youth: 3, trad: -5, bishops: 2 } }, [12, { k: { stability: 0.1 } }]),
  D('merge-dicasteries', 'curia', 'Motu Proprio', 'Merger of Dicasteries', 'Combines overlapping offices to cut cost and confusion.', 4, 0, 2, { k: { unity: -2, stability: 1 } }, [24, { k: { treasury: 0.5 } }]),
  D('women-leadership', 'curia', 'Apostolic Letter', 'Women in Curial Leadership', 'Appoints lay women and religious sisters to lead Vatican offices.', 4, 0, 1, { k: { authority: 2, unity: -1 }, g: { laity: 5, youth: 4, trad: -4 } }),
  D('bank-audit', 'curia', 'Motu Proprio', 'Audit of the Vatican Bank', 'An independent audit to end any doubt about Vatican money.', 5, 3, 2, { k: { authority: 5, stability: 2 }, g: { bishops: -1 } }, [12, { k: { treasury: 0.5 } }]),
  // Ecumenism & Peace
  D('easter-date', 'peace', 'Declaration', 'A Common Date for Easter', 'Proposes that all Christians celebrate Easter on the same day.', 5, 0, 3, { k: { reach: 4, authority: 3 }, g: { trad: -3 } }),
  D('orthodox-dialogue', 'peace', 'Apostolic Letter', 'Dialogue with the Orthodox', 'Opens a new commission for unity with the Eastern Churches.', 4, 0, 2, { k: { unity: 1, reach: 3, authority: 2 } }),
  D('holy-land', 'peace', 'Exhortation', 'Peace in the Holy Land', 'A plea for peace and protection for every community in the Holy Land.', 4, 3, 1, { k: { authority: 5, stability: 1 } }),
  D('disarmament', 'peace', 'Encyclical', 'On Nuclear Disarmament', 'Calls on the nations to step back from weapons of mass destruction.', 4, 0, 2, { k: { authority: 5, reach: 1 }, g: { youth: 3, trad: -1 } }),
  D('fraternity-charter', 'peace', 'Declaration', 'Charter of Human Fraternity', 'A joint statement of peace signed with leaders of other faiths.', 5, 0, 3, { k: { reach: 4, authority: 3 }, g: { south: 3, trad: -4 } }),
  D('prayer-peace', 'peace', 'Apostolic Letter', 'World Day of Prayer for Peace', 'Invites every parish and every faith to pray for peace on one day.', 2, 0, 1, { k: { faith: 2, authority: 2 } }, undefined, ['doctrine']),
  D('healing-memories', 'peace', 'Declaration', 'The Healing of Memories', 'Asks forgiveness for past wrongs done in the name of the Church.', 4, 0, 2, { k: { authority: 5 }, g: { laity: 2, trad: -3, clergy: -1 } }),
  D('mediation-office', 'peace', 'Apostolic Constitution', 'Office for Peace Mediation', 'Vatican diplomats ready to mediate wars and civil conflicts.', 5, 6, 3, { k: { authority: 1 } }, [24, { k: { stability: 0.15, authority: 0.15 } }]),
];

const A = (id: string, kind: ActionDef['kind'], title: string, desc: string, inf: number, cost: number, cd: number, fx: Fx, extra: Partial<ActionDef> = {}): ActionDef => ({ id, kind, title, desc, inf, cost, cd, fx, ...extra });
export const ACTIONS: ActionDef[] = [
  A('journey-africa', 'journey', 'Apostolic Journey to Africa', 'Mass for a million people and visits to growing parishes.', 4, 6, 6, { k: { reach: 3, faith: 2 }, g: { south: 6 }, regionId: 'africa', region: { strength: 4, ties: 3 } }),
  A('journey-latam', 'journey', 'Apostolic Journey to Latin America', 'Shrines, slums and stadiums across the continent of hope.', 4, 6, 6, { k: { reach: 2, faith: 3 }, g: { south: 5, laity: 2 }, regionId: 'latam', region: { strength: 4, ties: 3 } }),
  A('journey-asia', 'journey', 'Apostolic Journey to Asia', 'A delicate visit to small but faithful communities.', 5, 7, 6, { k: { reach: 4, authority: 1 }, g: { south: 3 }, regionId: 'asia', region: { strength: 4, ties: 5 } }),
  A('parish-visit', 'journey', 'Visit a Roman Parish', 'A Sunday among ordinary families on the edge of Rome.', 1, 1, 2, { k: { faith: 1 }, g: { laity: 3 } }),
  A('canonise-martyr', 'canonisation', 'Canonise a Modern Martyr', 'Honours a catechist killed for the faith in our own time.', 4, 0, 8, { k: { faith: 3, authority: 2 }, g: { south: 3 } }),
  A('beatify-young', 'canonisation', 'Beatify a Young Witness', 'A teenager whose joyful faith inspires a generation.', 3, 0, 6, { k: { faith: 2 }, g: { youth: 5 } }),
  A('canonise-founder', 'canonisation', 'Canonise a Founder of Charity', 'The foundress of hospitals for the poorest of the poor.', 3, 0, 6, { k: { authority: 2 }, g: { laity: 3, south: 1 } }),
  A('doctor-church', 'canonisation', 'Name a Doctor of the Church', 'Honours a great teacher of the faith from centuries past.', 5, 0, 12, { k: { authority: 3 }, g: { trad: 4, clergy: 3 } }),
  A('general-audience', 'audience', 'General Audience', 'Your weekly catechesis in St Peter’s Square. Earns Influence.', 0, 0, 1, { inf: 2, g: { laity: 1 } }),
  A('leaders-audience', 'audience', 'Audience with World Leaders', 'Private talks that keep doors open for the Church.', 2, 0, 3, { k: { authority: 2, stability: 1 }, inf: 1 }),
  A('benefactors', 'audience', 'Audience with Benefactors', 'Thank generous donors, who give to the Holy See. Earns funds.', 2, 0, 3, { k: { treasury: 8 }, g: { laity: -1 } }),
  A('roman-clergy', 'audience', 'Audience with the Roman Clergy', 'Listen to the priests of your own diocese.', 1, 0, 2, { k: { unity: 1 }, g: { clergy: 4 } }),
  A('synod-youth', 'synod', 'Synod on Young People', 'Bishops and young Catholics meet for a month of listening.', 6, 4, 12, { k: { unity: 2 }, g: { youth: 6, laity: 2 } }),
  A('synod-family', 'synod', 'Synod on the Family', 'A gathering on marriage, parenting and family prayer.', 6, 4, 12, { k: { unity: 1 }, g: { laity: 5, trad: 2 } }),
  A('consistory', 'synod', 'Consistory of Cardinals', 'Gather the College of Cardinals to advise you and close ranks.', 3, 2, 6, { k: { unity: 4 }, g: { bishops: 4 } }),
  A('synod-poor', 'synod', 'Synod for the Poor', 'Bishops of the poorest regions set the Church’s priorities.', 6, 5, 12, { k: { reach: 2 }, g: { south: 7, trad: -3 } }),
  A('midnight-mass', 'event', 'Christmas Midnight Mass', 'The world watches St Peter’s on the holiest night. December only. Earns Influence.', 0, 2, 11, { k: { faith: 3 }, g: { laity: 3 }, inf: 3 }, { months: [11] }),
  A('urbi-orbi', 'event', 'Easter Urbi et Orbi', 'Your Easter blessing to the city and the world. March or April only. Earns Influence.', 0, 2, 10, { k: { faith: 3, reach: 2, authority: 2 }, inf: 3 }, { months: [2, 3] }),
  A('museums-late', 'event', 'Vatican Museums Late Opening', 'Evening openings for visitors from around the world. Earns funds.', 1, 0, 3, { k: { treasury: 6 }, g: { trad: -1 } }),
  A('concert', 'event', 'Charity Concert in St Peter’s Square', 'A summer concert that raises money for the poor. Earns funds.', 2, 0, 4, { k: { treasury: 5 }, g: { youth: 3 } }),
  A('social-post', 'media', 'Message on Social Media', 'A short reflection to millions of followers.', 1, 0, 1, { k: { reach: 1 }, g: { youth: 2, trad: -1 } }),
  A('tv-interview', 'media', 'Television Interview', 'An open conversation with a respected broadcaster.', 2, 0, 3, { k: { reach: 2, authority: 1 }, g: { laity: 2 } }),
  A('media-archive', 'media', 'License the Vatican Film Archive', 'Broadcasters pay to use historic papal footage. Earns funds.', 2, 0, 4, { k: { treasury: 6, reach: 1 }, g: { trad: -1 } }),
  A('youth-message', 'media', 'Message to Young People', 'A letter read aloud at youth Masses everywhere.', 2, 0, 4, { k: { faith: 1 }, g: { youth: 4 } }),
];

export const WORLD_ACTIONS: WorldActionDef[] = [
  { id: 'missionaries', title: 'Send a Missionary Order', desc: 'Friars and sisters build up parishes and schools.', inf: 2, cost: 5, fx: { k: { reach: 1 }, region: { strength: 5 } } },
  { id: 'relief', title: 'Launch a Relief Mission', desc: 'Food, medicine and shelter through Church agencies.', inf: 0, cost: 8, fx: { k: { authority: 2 }, region: { ties: 5, strength: 2 } } },
  { id: 'ties', title: 'Build Diplomatic Ties', desc: 'A nuncio opens talks with the governments of the region.', inf: 4, cost: 0, fx: { k: { stability: 1 }, region: { ties: 8, freedom: 2 } } },
  { id: 'dialogue', title: 'Interfaith Dialogue', desc: 'Meet leaders of other faiths to ease tensions.', inf: 3, cost: 0, fx: { k: { authority: 1 }, g: { trad: -1 }, region: { ties: 4, freedom: 3 } } },
  { id: 'persecution', title: 'Defend Persecuted Christians', desc: 'Raise their cause loudly and fund protection.', inf: 3, cost: 4, fx: { k: { authority: 2 }, region: { freedom: 7, strength: 1 } }, needs: 'persecution' },
  { id: 'secularism', title: 'Answer Secularism', desc: 'Fresh preaching, schools and media for a doubting culture.', inf: 2, cost: 5, fx: { g: { youth: 2 }, region: { strength: 4 } }, needs: 'secularism' },
];

const E = (id: string, title: string, text: string, choices: EventDef['choices'], extra: Partial<EventDef> = {}): EventDef => ({ id, title, text, choices, ...extra });
const C = (label: string, fx: Fx) => ({ label, fx });
export const EVENTS: EventDef[] = [
  E('first-blessing', 'Your First Blessing', 'White smoke has risen. The crowd in St Peter’s Square waits for your first words.', [C('Speak of mercy for all', { k: { authority: 2 }, g: { laity: 3, south: 2, trad: -1 } }), C('Lead them in the old prayers', { k: { faith: 2 }, g: { trad: 4, clergy: 2 } }), C('Keep it short and humble', { k: { unity: 1 }, inf: 2 })], { once: true, fixedTurn: 0 }),
  E('curia-leak', 'Leaked Curia Memo', 'A memo criticising your plans has reached the press. Rome is buzzing.', [C('Find and remove the source', { k: { unity: -3, stability: 2 }, g: { bishops: -2 } }), C('Ignore it publicly', { k: { authority: -1 } }), C('Invite the critics to dinner', { k: { unity: 3 }, inf: -2 })]),
  E('bank-scandal', 'Questions about Vatican Money', 'Journalists report a property deal that lost millions.', [C('Order a full public inquiry', { k: { authority: 3, treasury: -4 }, g: { laity: 3, bishops: -2 } }), C('Settle it quietly', { k: { authority: -4, treasury: 2 }, g: { laity: -3 } })], { minTurn: 3 }),
  E('earthquake', 'Earthquake Strikes', 'A powerful earthquake has destroyed churches and homes.', [C('Send emergency funds', { k: { authority: 3, treasury: -8 }, region: { ties: 6, strength: 2 } }), C('Launch a worldwide appeal', { k: { treasury: -2, reach: 1 }, g: { laity: 1 }, region: { ties: 3 } }), C('Send a message of prayer', { k: { authority: -1 } })], { region: 'asia' }),
  E('flood-latam', 'Floods in the Andes', 'Heavy rains have swept away villages. Parishes are sheltering families.', [C('Fund the parish shelters', { k: { treasury: -6, authority: 2 }, g: { south: 4 }, region: { strength: 3 } }), C('Ask local bishops to cope', { g: { south: -3, bishops: 1 } })], { region: 'latam' }),
  E('church-burned', 'Churches Attacked', 'Militants have burned two churches. Christians fear for their lives.', [C('Condemn it before the world', { k: { authority: 2 }, region: { freedom: 3, ties: -3 } }), C('Work quietly through diplomats', { inf: -2, region: { ties: 3, freedom: 2 } }), C('Fund rebuilding at once', { k: { treasury: -6 }, region: { strength: 3 }, g: { south: 2 } })], { region: 'africa' }),
  E('seminary-empty', 'Empty Seminaries', 'A wealthy diocese has had no new seminarians for three years.', [C('Fund a vocations campaign', { k: { treasury: -4, stability: 2 }, g: { clergy: 2 } }), C('Welcome priests from abroad', { k: { stability: 1 }, g: { south: 3, laity: -1 } }), C('Merge the parishes', { k: { treasury: 2 }, g: { laity: -3 } })], { region: 'europe' }),
  E('youth-viral', 'A Video Goes Viral', 'A clip of you laughing with schoolchildren has a hundred million views.', [C('Lean in: start a weekly video', { k: { reach: 3 }, g: { youth: 4, trad: -1 } }), C('Stay dignified and quiet', { g: { trad: 2 }, inf: 2 })]),
  E('cardinal-dissent', 'A Cardinal Speaks Out', 'An outspoken cardinal says your direction confuses the faithful.', [C('Meet him privately', { k: { unity: 2 }, inf: -2 }), C('Answer in a homily', { k: { authority: 1, unity: -1 }, g: { trad: -2, laity: 1 } }), C('Remove him from office', { k: { unity: -5, stability: 1 }, g: { trad: -5, bishops: -2 } })], { minTurn: 4 }),
  E('donor-offer', 'A Generous Donor', 'A billionaire offers €20m, but wants a say in a Vatican office.', [C('Accept with no strings', { k: { treasury: 10 } }), C('Accept on his terms', { k: { treasury: 20, authority: -4 }, g: { laity: -3 } }), C('Politely decline', { k: { authority: 2 } })]),
  E('secular-law', 'A Law Against Catholic Schools', 'A government plans to cut funding for faith schools.', [C('Mobilise parents to protest', { g: { laity: 3 }, region: { ties: -4, strength: 2 } }), C('Negotiate quietly', { inf: -3, region: { ties: 3 } }), C('Accept and adapt', { region: { strength: -3 }, g: { trad: -2 } })], { region: 'europe' }),
  E('pilgrim-boom', 'Record Pilgrim Numbers', 'Rome is overflowing with pilgrims. Hotels are full.', [C('Open more shrines and museums', { k: { treasury: 8 }, g: { trad: -1 } }), C('Keep it simple and prayerful', { k: { faith: 2 }, g: { laity: 2 } })], { minTurn: 2 }),
  E('health-scare', 'A Health Scare', 'You collapse briefly during Mass. The world is worried.', [C('Rest for a month', { inf: -3, k: { stability: -1 } }), C('Carry on as normal', { k: { authority: 1 }, g: { laity: 1 }, age: 1 }), C('Speak openly about your health', { k: { authority: 2, stability: 1 } })], { minTurn: 12 }),
  E('orthodox-invite', 'Invitation from the Orthodox', 'An Orthodox patriarch invites you to pray together.', [C('Accept warmly', { k: { reach: 3, authority: 2 }, g: { trad: -2 } }), C('Send a delegation', { k: { reach: 1 } })], { region: 'mideast' }),
  E('ai-sermons', 'Machines Writing Sermons', 'Some priests are reading out sermons written by computers.', [C('Forbid the practice', { k: { authority: 1 }, g: { clergy: -2, trad: 3 } }), C('Issue careful guidance', { k: { stability: 1 }, g: { youth: 1 } }), C('Say nothing', { k: { authority: -1 } })]),
  E('war-outbreak', 'War Breaks Out', 'Fighting has begun on a border. Catholic families are fleeing.', [C('Offer the Vatican as mediator', { k: { authority: 4 }, inf: -4, region: { ties: 4 } }), C('Open Church shelters', { k: { treasury: -6 }, g: { south: 3 }, region: { strength: 2 } }), C('Call the world to prayer', { k: { faith: 1 } })], { region: 'mideast', minTurn: 6 }),
  E('liturgy-row', 'Row over the Liturgy', 'Two groups of bishops are arguing in public about how Mass should be said.', [C('Side with tradition', { k: { unity: -2 }, g: { trad: 5, laity: -2 } }), C('Side with reform', { k: { unity: -2 }, g: { laity: 3, trad: -5 } }), C('Call both sides to Rome', { k: { unity: 3 }, inf: -3 })], { minTurn: 5 }),
  E('miracle-claim', 'A Reported Miracle', 'A town claims a statue of Our Lady has wept. Crowds are gathering.', [C('Send investigators', { k: { stability: 1, authority: 1 } }), C('Encourage the devotion', { k: { faith: 3 }, g: { trad: 2, laity: 2 }, region: { strength: 2 } }), C('Urge caution', { g: { trad: -2 }, k: { authority: 1 } })], { region: 'latam' }),
  E('china-talks', 'Talks with a Great Power', 'A government in Asia offers a deal on the appointment of bishops.', [C('Sign the deal', { region: { ties: 8, freedom: -3 }, g: { trad: -3 } }), C('Hold out for freedom', { region: { ties: -3, freedom: 2 }, k: { authority: 1 } })], { region: 'asia', minTurn: 6 }),
  E('abuse-report', 'A Painful Report', 'An inquiry reveals past abuse covered up in one diocese.', [C('Meet survivors and act firmly', { k: { authority: 3, unity: -1 }, g: { laity: 4, bishops: -2 } }), C('Leave it to the local bishop', { k: { authority: -5 }, g: { laity: -5 } })], { minTurn: 8 }),
  E('budget-shortfall', 'Pension Fund Shortfall', 'The Vatican pension fund cannot meet its promises.', [C('Cut curial salaries', { k: { treasury: 6, unity: -3 } }), C('Draw on reserves', { k: { treasury: -8 } }), C('Sell a property', { k: { treasury: 10 }, g: { trad: -2 } })], { minTurn: 10 }),
  E('climate-summit', 'Climate Summit', 'World leaders invite you to address a climate summit.', [C('Give a bold speech', { k: { authority: 3, reach: 2 }, g: { youth: 3, trad: -2 } }), C('Send a written message', { k: { authority: 1 } })]),
  E('missionary-kidnap', 'Missionaries Kidnapped', 'Two sisters have been kidnapped. A ransom is demanded.', [C('Negotiate through elders', { inf: -3, region: { ties: 2 }, g: { south: 2 } }), C('Refuse and pray publicly', { k: { faith: 2, authority: 1 }, region: { ties: -2 } }), C('Pay quietly', { k: { treasury: -8 }, region: { strength: -1 } })], { region: 'africa', minTurn: 4 }),
  E('cathedral-fire', 'Cathedral Fire', 'A famous cathedral is badly damaged by fire.', [C('Lead a rebuilding appeal', { k: { faith: 2, treasury: -4 }, g: { trad: 3 } }), C('Leave it to the state', { region: { ties: 1 }, g: { trad: -2 } })], { region: 'europe', minTurn: 6 }),
  E('youth-exodus', 'Young People Drifting Away', 'A survey shows most young Catholics rarely attend Mass.', [C('Launch youth ministries', { k: { treasury: -5 }, g: { youth: 5 } }), C('Blame the culture', { g: { youth: -3, trad: 2 } }), C('Ask the young what they need', { inf: -2, g: { youth: 3, laity: 1 } })], { region: 'namerica' }),
  E('lawsuit', 'A Major Lawsuit', 'A court case threatens a large diocese with bankruptcy.', [C('Help with a Vatican loan', { k: { treasury: -8, stability: 2 }, g: { bishops: 2 } }), C('Let the diocese settle', { k: { stability: -2 }, region: { strength: -2 } })], { region: 'namerica', minTurn: 6 }),
  E('televangelist', 'A Rival Preacher', 'A charismatic preacher is drawing Catholics into his megachurch.', [C('Send dynamic missionaries', { k: { treasury: -4 }, region: { strength: 3 } }), C('Invite him to dialogue', { k: { reach: 1 }, region: { ties: 2 } })], { region: 'latam' }),
  E('famine', 'Famine Warning', 'Aid agencies warn of famine in the Horn of Africa.', [C('Fund food relief', { k: { treasury: -7, authority: 3 }, g: { south: 4 } }), C('Urge rich nations to act', { k: { authority: 2 }, inf: -2 })], { region: 'africa' }),
  E('interfaith-attack', 'Attack on a Mosque', 'Extremists claiming to be Christians have attacked a mosque.', [C('Visit the mosque in person', { k: { authority: 4, reach: 2 }, g: { trad: -2 } }), C('Issue a firm condemnation', { k: { authority: 2 } })], { minTurn: 8 }),
  E('papal-book', 'Publisher’s Offer', 'A publisher offers a large advance for your book on prayer.', [C('Write it, give the money to the poor', { k: { authority: 2, reach: 1 }, inf: -2 }), C('Write it for the Vatican', { k: { treasury: 8 } }), C('Decline politely', { inf: 1 })]),
  E('bishop-appoint', 'A Difficult Appointment', 'You must choose a new archbishop for a great city.', [C('A gentle pastor', { g: { laity: 3 }, k: { unity: 1 } }), C('A sharp theologian', { g: { trad: 3, clergy: 2 }, k: { authority: 1 } }), C('A bold reformer', { g: { youth: 3, laity: 2, trad: -3 } })]),
  E('secret-archive', 'Opening the Archives', 'Historians ask you to open secret archives from a dark century.', [C('Open them fully', { k: { authority: 4, stability: -1 }, g: { trad: -2 } }), C('Open them slowly', { k: { authority: 1 } }), C('Keep them closed', { k: { authority: -3 } })], { minTurn: 6 }),
  E('martyr-grave', 'Grave of a Martyr Found', 'Archaeologists find the grave of an early martyr beneath a church.', [C('Hold a great celebration', { k: { faith: 3, treasury: -3 }, g: { trad: 3 } }), C('Invite scholars to study it', { k: { authority: 2 } })]),
  E('persecution-asia', 'Crackdown on House Churches', 'Police have closed hundreds of small Christian gatherings.', [C('Protest publicly', { region: { ties: -5, freedom: 3 }, k: { authority: 2 } }), C('Keep talking quietly', { region: { ties: 2 }, inf: -2 })], { region: 'asia', minTurn: 8 }),
  E('unity-letter', 'Bishops Write to You', 'Two hundred bishops sign a letter of support for your leadership.', [C('Thank them publicly', { k: { unity: 3 }, g: { bishops: 3 } }), C('Thank them privately', { k: { unity: 2 }, inf: 2 })], { minTurn: 6 }),
  E('papal-car', 'The Papal Car', 'Staff want to buy a new armoured car for your journeys.', [C('Use a small electric car', { k: { authority: 2 }, g: { youth: 2, laity: 1 } }), C('Buy the armoured car', { k: { treasury: -3, stability: 1 } })]),
  E('mass-attendance', 'Mass Attendance Rises', 'For the first time in decades, Sunday attendance is rising.', [C('Celebrate the good news', { k: { faith: 2 }, inf: 2 }), C('Stay humble, keep working', { k: { faith: 1, stability: 1 } })], { minTurn: 10, minKpi: ['faith', 60] }),
  E('treasury-low', 'Treasury Warning', 'Your accountants warn the Holy See will run out of money.', [C('Cut spending everywhere', { k: { treasury: 6, unity: -2 }, g: { clergy: -2 } }), C('Launch an emergency appeal', { k: { treasury: 8 }, g: { laity: -3 } })], { maxKpi: ['treasury', 30] }),
  E('unity-crisis', 'Talk of Schism', 'A group of bishops hints they may break away.', [C('Call them to Rome', { k: { unity: 5 }, inf: -4 }), C('Make concessions', { k: { unity: 3 }, g: { trad: 4, laity: -3 } }), C('Stand firm', { k: { unity: -2, authority: 2 } })], { maxKpi: ['unity', 40] }),
  E('faith-slump', 'A Crisis of Faith', 'Polls show belief is falling sharply among Catholics.', [C('Call a Year of Faith', { k: { faith: 4, treasury: -4 } }), C('Preach on the basics', { k: { faith: 2 }, inf: -2 })], { maxKpi: ['faith', 40] }),
  E('nuncio-expelled', 'Nuncio Expelled', 'A government has expelled your ambassador.', [C('Recall all diplomats in protest', { region: { ties: -4 }, k: { authority: 1 } }), C('Seek a quiet return', { inf: -3, region: { ties: 3 } })], { region: 'mideast', minTurn: 10 }),
  E('saint-relic', 'A Relic Tour', 'A famous relic could tour cathedrals across a continent.', [C('Send it on tour', { k: { faith: 3, treasury: 3 }, region: { strength: 2 } }), C('Keep it safe in Rome', { g: { trad: 1 } })], { region: 'namerica' }),
  E('migrant-boat', 'A Migrant Boat Sinks', 'Dozens have drowned off the coast of Italy.', [C('Visit the survivors', { k: { authority: 3 }, g: { south: 3, trad: -2 } }), C('Pray for the dead', { k: { faith: 1 } })], { region: 'europe' }),
  E('women-deacons', 'Question of Women Deacons', 'A study group asks for a decision on women deacons.', [C('Open a new study', { g: { laity: 2, youth: 2, trad: -2 }, k: { unity: -1 } }), C('Close the question', { g: { trad: 3, youth: -3 }, k: { unity: 1 } })], { minTurn: 14 }),
  E('peace-deal', 'A Peace Deal is Possible', 'Both sides in a long war say they would trust a Vatican mediator.', [C('Send your best diplomat', { k: { authority: 5, stability: 2 }, inf: -4, region: { ties: 5 } }), C('Decline, too risky', { k: { authority: -1 } })], { minTurn: 12 }),
  E('jubilee', 'A Jubilee Year Approaches', 'Millions want to come to Rome for a Holy Year.', [C('Proclaim a Jubilee', { k: { faith: 4, treasury: 6, stability: -1 } }), C('Keep the year ordinary', { k: { stability: 1 } })], { minTurn: 18 }),
  E('streaming-deal', 'A Streaming Deal', 'A media company wants to stream Vatican ceremonies worldwide.', [C('Accept the deal', { k: { treasury: 6, reach: 2 }, g: { trad: -2 } }), C('Stream them ourselves for free', { k: { reach: 3, treasury: -2 } })]),
  E('young-priest', 'A Brave Young Priest', 'A young priest has stayed with his people through a siege.', [C('Name him a bishop', { g: { youth: 3, clergy: 2 }, region: { strength: 2 } }), C('Praise him publicly', { k: { faith: 1, authority: 1 } })], { region: 'africa' }),
];

export const OBJECTIVES: ObjectiveDef[] = [
  { id: 'faith-65', title: 'Raise Faith to 65', kpi: ['faith', 65], reward: { inf: 5, k: { treasury: 4 } } },
  { id: 'reach-60', title: 'Raise Global Reach to 60', kpi: ['reach', 60], reward: { inf: 5 } },
  { id: 'unity-70', title: 'Bring Curia Unity to 70', kpi: ['unity', 70], reward: { inf: 5, k: { stability: 2 } } },
  { id: 'treasury-120', title: 'Grow the Treasury to €120m', kpi: ['treasury', 120], reward: { inf: 4, k: { authority: 2 } } },
  { id: 'authority-75', title: 'Reach Moral Authority 75', kpi: ['authority', 75], reward: { inf: 6 } },
  { id: 'stability-70', title: 'Steady the Church at Stability 70', kpi: ['stability', 70], reward: { inf: 5 } },
  { id: 'two-decrees', title: 'Promulgate 2 decrees', stat: ['decrees', 2], reward: { inf: 4, k: { faith: 2 } } },
  { id: 'two-journeys', title: 'Make 2 apostolic journeys', stat: ['journeys', 2], reward: { inf: 4, k: { reach: 2 } } },
  { id: 'synod', title: 'Hold a Synod or Consistory', stat: ['synods', 1], reward: { inf: 4, k: { unity: 2 } } },
  { id: 'saint', title: 'Raise someone to the altars', stat: ['canonisations', 1], reward: { inf: 3, k: { faith: 2 } } },
  { id: 'world-3', title: 'Complete 3 world missions', stat: ['world', 3], reward: { inf: 4, k: { reach: 2 } } },
  { id: 'youth-65', title: 'Win over Youth (65+)', group: ['youth', 65], reward: { inf: 5 } },
  { id: 'south-70', title: 'Global South approval 70+', group: ['south', 70], reward: { inf: 5 } },
  { id: 'trad-60', title: 'Reassure Traditionalists (60+)', group: ['trad', 60], reward: { inf: 4, k: { unity: 2 } } },
  { id: 'budget', title: 'Pass a budget', stat: ['budgets', 1], reward: { inf: 3, k: { treasury: 4 } } },
  { id: 'ties-80', title: 'Ties of 80 in any region', regionTies: 80, reward: { inf: 5, k: { stability: 2 } } },
];

export const REGION_START: Record<RegionId, { strength: number; ties: number; freedom: number; pressure: 'none' | 'secularism' | 'persecution' }> = {
  europe: { strength: 48, ties: 70, freedom: 85, pressure: 'secularism' },
  latam: { strength: 68, ties: 60, freedom: 75, pressure: 'none' },
  africa: { strength: 58, ties: 50, freedom: 55, pressure: 'persecution' },
  asia: { strength: 30, ties: 35, freedom: 40, pressure: 'persecution' },
  namerica: { strength: 55, ties: 65, freedom: 85, pressure: 'secularism' },
  mideast: { strength: 22, ties: 40, freedom: 30, pressure: 'persecution' },
};

EVENTS.push(...CHAIN_EVENTS, ...CHAIN_EVENTS_2, ...STRATEGY_EVENTS, ...EVENTS_3);
DECREES.push(...DECREES_2, ...DECREES_3); ACTIONS.push(...ACTIONS_2, ...ACTIONS_3); WORLD_ACTIONS.push(...WORLD_ACTIONS_2, ...WORLD_ACTIONS_3);
