// Pontifex Build 10: the full-game expansion. 45 more decrees, 24 more actions, 12 more world missions and 72 more matters,
// each built around a trade-off. Content marked full is shown locked in the free edition. British English.
import type { ActionDef, DecreeDef, EventDef, Fx, WorldActionDef } from './types';

/** Balance tuning for this pack, set from the Build 10 sims. */
export const TUNE = { pos: 1.2, neg: 0.7 };
const sc = (o: Record<string, number | undefined>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === undefined ? v : Math.round(v * (v > 0 ? TUNE.pos : TUNE.neg) * 10) / 10]));
function temper(fx: Fx): Fx { const t0 = temper0(fx); return { ...t0, k: sc(t0.k ?? {}), g: sc(t0.g ?? {}) }; }
function temper0(fx: Fx): Fx { const k = { ...(fx.k ?? {}) }; const g = { ...(fx.g ?? {}) }; if ((g.trad ?? 0) < 0) g.trad = Math.round((g.trad as number) * 0.6); if ((k.unity ?? 0) < 0) k.unity = Math.round((k.unity as number) * 0.7); return { ...fx, k, g }; }
const D = (full: boolean, id: string, cat: DecreeDef['cat'], kind: string, title: string, summary: string, inf: number, cost: number, months: number, fx: Fx, ongoing?: [number, Fx], tags: DecreeDef['cat'][] = []): DecreeDef =>
  ({ id, cat, kind, title, summary, inf, cost, months, fx: temper(fx), ongoing: ongoing ? { months: ongoing[0], fx: ongoing[1] } : undefined, tags, ...(full ? { full: true } : {}) });
const T = true, F = false;

export const DECREES_3: DecreeDef[] = [
  D(F, 'sacred-music', 'doctrine', 'Instruction', 'Sacred Music Restored', 'Encourages Gregorian chant and trained choirs in every cathedral. Some parishes find it stiff.', 3, 0, 1, { k: { faith: 2, stability: 1 }, g: { trad: 4, youth: -2, laity: -1 } }),
  D(F, 'saturday-confession', 'doctrine', 'Apostolic Letter', 'Confession Every Saturday', 'Every parish must hear confessions each week. Priests already stretched groan.', 3, 0, 1, { k: { faith: 3 }, g: { clergy: -3, laity: 1, trad: 1 } }),
  D(F, 'year-of-bible', 'doctrine', 'Proclamation', 'A Year of the Bible', 'Bibles for every family and a year of Scripture study. Popular, but it costs money.', 4, 5, 2, { k: { faith: 3, reach: 1 }, g: { youth: 2, trad: -1 } }, [12, { k: { faith: 0.1 } }]),
  D(T, 'natural-law', 'doctrine', 'Encyclical', 'On Natural Law and Freedom', 'A rigorous defence of the moral law. Respected by scholars, ignored or resented by many young people.', 5, 0, 2, { k: { authority: 3, reach: -1 }, g: { trad: 3, youth: -3, laity: -1 } }),
  D(F, 'early-communion', 'doctrine', 'Decree', 'Earlier First Communion', 'Children may receive First Communion younger. Parents grumble about the extra classes.', 3, 0, 1, { k: { faith: 2 }, g: { laity: -2, trad: 2, clergy: 1 } }),
  D(T, 'marriage-preparation', 'doctrine', 'Instruction', 'A Year of Marriage Preparation', 'Couples must prepare for a full year before a church wedding. Fewer, stronger marriages.', 4, 0, 1, { k: { stability: 2, faith: 1, reach: -1 }, g: { laity: -4, youth: -2, bishops: 2 } }),
  D(F, 'catechumenate', 'doctrine', 'Decree', 'Restore the Catechumenate', 'Adult converts join a long, rich journey into the faith. Parishes need more volunteers.', 3, 0, 2, { k: { reach: 2, faith: 1 }, g: { clergy: -2, south: 2 } }),
  D(T, 'local-languages', 'doctrine', 'Motu Proprio', 'More Local Languages at Mass', 'Bishops may approve Mass in many more local languages. The South rejoices; traditionalists mourn.', 4, 0, 1, { k: { reach: 3, unity: -1 }, g: { south: 4, trad: -5 } }),
  D(T, 'open-trials', 'doctrine', 'Apostolic Constitution', 'Fair Hearings for Theologians', 'Theologians accused of error get a lawyer and an open hearing. Bishops lose a weapon.', 4, 0, 2, { k: { authority: 2, stability: -1 }, g: { youth: 2, clergy: 2, bishops: -2, trad: -2 } }),
  D(F, 'micro-loans', 'charity', 'Decree', 'Parish Micro-Loans', 'Small loans for the poor through parishes. Some will never be repaid.', 4, 10, 2, { k: { reach: 1, authority: 1, stability: -1 }, g: { south: 4 } }, [24, { k: { treasury: 0.2 } }]),
  D(F, 'prison-chaplains', 'charity', 'Apostolic Letter', 'Chaplains for Every Prison', 'A priest or sister in every prison in the world. Some victims’ groups object.', 3, 6, 1, { k: { authority: 2, faith: 1, stability: -1 }, g: { laity: 1, trad: -1 } }),
  D(T, 'recovery-houses', 'charity', 'Decree', 'Recovery Houses', 'Church homes for people fighting addiction. Lasting good, lasting cost.', 4, 8, 2, { k: { authority: 2 }, g: { youth: 3, laity: 2 } }, [12, { k: { treasury: -0.2 } }]),
  D(T, 'families-not-orphanages', 'charity', 'Instruction', 'Families, Not Orphanages', 'Moves children from Church orphanages into foster families. Religious orders lose their institutions.', 4, 0, 2, { k: { authority: 2, reach: 1 }, g: { clergy: -2, south: 2 } }),
  D(F, 'disaster-fund', 'charity', 'Rescript', 'A Standing Disaster Fund', 'Money set aside so the Church is first to arrive after a disaster.', 4, 15, 1, { k: { authority: 1, reach: 1 } }, [24, { k: { authority: 0.06 } }]),
  D(T, 'land-to-poor', 'charity', 'Decree', 'Returning Church Land to the Poor', 'Gives unused farmland to landless families. Generous, and bishops lose rents.', 5, 8, 2, { k: { authority: 3 }, g: { south: 5, trad: -2, bishops: -2 } }),
  D(F, 'modern-slavery', 'charity', 'Encyclical', 'Against Modern Slavery', 'Names the industries that profit from forced labour. Powerful companies push back.', 4, 0, 2, { k: { authority: 3, stability: -1 }, g: { youth: 2, south: 3 } }),
  D(F, 'elder-homes', 'charity', 'Decree', 'Homes for the Elderly', 'Builds care homes run by religious orders. A steady drain on funds.', 4, 12, 2, { k: { faith: 1, authority: 1 }, g: { laity: 3 } }, [12, { k: { treasury: -0.3 } }]),
  D(T, 'parish-just-wage', 'charity', 'Decree', 'A Just Wage in Every Parish', 'Parishes must pay lay staff fairly. Bishops say they cannot afford it.', 4, 0, 1, { k: { authority: 2, stability: 1 }, g: { laity: 2, bishops: -3 } }),
  D(F, 'campus-chaplains', 'missions', 'Decree', 'Chaplains on Every Campus', 'Priests and lay ministers at universities everywhere. Parishes lose people to staff them.', 3, 6, 1, { k: { reach: 2 }, g: { youth: 4, clergy: -2 } }),
  D(F, 'church-and-sport', 'missions', 'Apostolic Letter', 'The Church and Sport', 'Parish teams, chaplains for athletes and Masses at stadiums. Purists roll their eyes.', 3, 0, 1, { k: { reach: 2 }, g: { youth: 3, trad: -2 } }),
  D(F, 'street-missionaries', 'missions', 'Motu Proprio', 'Missionaries of the Street', 'Teams preach in markets and stations. Bold, noisy and not always welcome.', 3, 0, 1, { k: { reach: 3, stability: -1 }, g: { youth: 2, laity: 1, bishops: -2 } }),
  D(T, 'asia-mission-plan', 'missions', 'Apostolic Constitution', 'A Mission Plan for Asia', 'A decade-long plan for the world’s largest continent. Expensive and slow.', 5, 10, 3, { k: { reach: 3, unity: -1 }, g: { south: 3 } }, [12, { k: { reach: 0.1 } }]),
  D(F, 'family-catechesis', 'missions', 'Instruction', 'Families Teach the Faith', 'Parents, not just priests, prepare children for the sacraments. Priests lose some control.', 3, 0, 1, { k: { faith: 2, reach: 1 }, g: { laity: 3, clergy: -1 } }),
  D(T, 'radio-sixty', 'missions', 'Decree', 'Vatican Radio in Sixty Languages', 'Broadcasts to every corner of the world, at a price.', 4, 8, 2, { k: { reach: 3 }, g: { trad: 1 } }, [12, { k: { treasury: -0.2 } }]),
  D(F, 'young-priests-out', 'missions', 'Motu Proprio', 'Young Priests to the Peripheries', 'Newly ordained priests serve two years in poor regions. Their home dioceses complain.', 3, 0, 1, { k: { reach: 3 }, g: { south: 3, clergy: -3 } }),
  D(T, 'migrant-parishes', 'missions', 'Decree', 'Parishes for Migrants', 'Special parishes for migrant communities, in their own languages.', 4, 0, 2, { k: { reach: 2, faith: 1 }, g: { south: 3, laity: -2, trad: -2 } }),
  D(T, 'online-parish', 'missions', 'Rescript', 'A Recognised Online Parish', 'A parish that exists online, with its own priest. Radical, and controversial.', 4, 0, 1, { k: { reach: 3, stability: -1 }, g: { youth: 4, trad: -4, clergy: -2 } }),
  D(F, 'professional-hiring', 'curia', 'Rescript', 'Professional Hiring in the Curia', 'Jobs advertised openly and filled on merit. Old patrons lose their power.', 3, 0, 1, { k: { stability: 3, unity: -1 }, g: { laity: 2, clergy: -3 } }),
  D(F, 'cardinal-pay-cuts', 'curia', 'Motu Proprio', 'Pay Cuts for Cardinals', 'Cardinals take a ten per cent cut. Savings and respect, at the cost of goodwill.', 3, 0, 1, { k: { authority: 2, unity: -2 }, g: { bishops: -4 } }, [24, { k: { treasury: 0.4 } }]),
  D(T, 'digital-archives', 'curia', 'Decree', 'Digitising the Vatican Archives', 'Scans centuries of documents for scholars worldwide, and sells licences.', 4, 10, 3, { k: { reach: 2, stability: 1 }, g: { trad: -1 } }, [24, { k: { treasury: 0.2 } }]),
  D(F, 'diplomatic-reform', 'curia', 'Apostolic Constitution', 'Reform of the Diplomatic Corps', 'Trains nuncios for a new world. Old hands resent the retraining.', 4, 0, 2, { k: { stability: 1, authority: 1 }, g: { clergy: -2 } }, [12, { k: { authority: 0.05 } }]),
  D(T, 'anti-corruption', 'curia', 'Apostolic Constitution', 'An Anti-Corruption Prosecutor', 'An independent prosecutor with power to charge anyone in the Vatican.', 5, 0, 2, { k: { stability: 3, authority: 3, unity: -3 }, g: { bishops: -2, clergy: -2 } }),
  D(T, 'lay-heads', 'curia', 'Motu Proprio', 'Lay Heads of Dicasteries', 'Lay experts may lead Vatican departments. Clergy feel pushed aside.', 4, 0, 1, { k: { reach: 1, stability: 1 }, g: { laity: 4, clergy: -3, trad: -3 } }),
  D(F, 'budget-law', 'curia', 'Apostolic Constitution', 'A Vatican Budget Law', 'Every office lives within a published budget. Departments lose their slush funds.', 4, 0, 2, { k: { stability: 2, unity: -1 }, g: { clergy: -2 } }, [24, { k: { treasury: 0.3 } }]),
  D(F, 'modern-gendarmerie', 'curia', 'Decree', 'A Modern Gendarmerie', 'New training and equipment for Vatican security. Costly, and some find it heavy-handed.', 3, 8, 1, { k: { stability: 3 }, g: { youth: -1 } }),
  D(T, 'permanent-synod', 'curia', 'Apostolic Constitution', 'A Permanent Synod of Bishops', 'Bishops share in governing the Church all year round. Rome gives up power.', 5, 0, 2, { k: { unity: 1, authority: -2, stability: -1 }, g: { bishops: 5, trad: -2 } }),
  D(F, 'holy-land-christians', 'peace', 'Appeal', 'Protection for Holy Land Christians', 'Funds and lobbying for Christians in the Holy Land. Some governments bristle.', 3, 6, 1, { k: { authority: 2, stability: -1 }, g: { trad: 2 } }),
  D(F, 'water-right', 'peace', 'Encyclical', 'Water Is a Right', 'Calls clean water a human right. Water companies and some governments object.', 4, 0, 2, { k: { authority: 2, reach: 1, stability: -1 }, g: { south: 3 } }, undefined, ['charity']),
  D(F, 'camp-masses', 'peace', 'Appeal', 'Mass in the Refugee Camps', 'Priests and aid in every major refugee camp. Some at home think charity begins at home.', 3, 4, 1, { k: { faith: 1, authority: 2 }, g: { south: 3, trad: -2 } }),
  D(T, 'truth-commissions', 'peace', 'Apostolic Letter', 'Truth Commissions After War', 'The Church backs commissions that name crimes on all sides. Healing, and dangerous.', 4, 0, 2, { k: { authority: 3, stability: -2 }, g: { youth: 1, bishops: -1 } }),
  D(F, 'eastern-dialogue', 'peace', 'Declaration', 'Dialogue with Buddhists and Hindus', 'Formal friendship with the great faiths of Asia. Traditionalists fear confusion.', 3, 0, 1, { k: { reach: 2, unity: -1 }, g: { south: 1, trad: -3 } }),
  D(T, 'cyber-peace', 'peace', 'Encyclical', 'Rules for War in Cyberspace', 'Moral limits on cyber attacks. Admired by many, ignored by the powerful.', 4, 0, 2, { k: { authority: 2, reach: 1, stability: -1 }, g: { youth: 2 } }),
  D(T, 'corridor-office', 'peace', 'Rescript', 'A Humanitarian Corridor Office', 'Negotiators who open safe routes for civilians in war zones.', 5, 8, 2, { k: { authority: 3, stability: -1 } }, [12, { k: { authority: 0.05 } }]),
  D(F, 'world-prayer-day', 'peace', 'Proclamation', 'A World Day of Prayer for Peace', 'Leaders of every faith pray together in Assisi. Traditionalists are uneasy.', 3, 3, 1, { k: { faith: 2, authority: 1 }, g: { trad: -1, youth: 1 } }),
  D(T, 'weapons-divest', 'peace', 'Instruction', 'No Vatican Money in Weapons', 'Sells every investment linked to arms makers. Principled, and returns fall.', 4, 0, 1, { k: { authority: 2 }, g: { youth: 2 } }, [24, { k: { treasury: -0.2 } }], ['curia']),
];

const A = (full: boolean, id: string, kind: ActionDef['kind'], title: string, desc: string, inf: number, cost: number, cd: number, fx: Fx, extra: Partial<ActionDef> = {}): ActionDef => ({ id, kind, title, desc, inf, cost, cd, fx: temper(fx), ...extra, ...(full ? { full: true } : {}) });
export const ACTIONS_3: ActionDef[] = [
  A(F, 'journey-nordic', 'journey', 'Journey to Scandinavia', 'A visit to tiny Catholic communities in the most secular corner of Europe.', 4, 6, 8, { k: { reach: 2 }, g: { trad: -1 }, regionId: 'europe', region: { strength: 3, ties: 3 } }),
  A(T, 'journey-iraq', 'journey', 'Pilgrimage to Iraq', 'Ur, Mosul and Baghdad: brave, historic and risky.', 5, 7, 10, { k: { authority: 3, stability: -1 }, regionId: 'mideast', region: { freedom: 4, strength: 2 } }),
  A(F, 'journey-usa', 'journey', 'Journey to the United States', 'Stadium Masses, Congress and the border. Divisive and lucrative.', 4, 6, 8, { k: { reach: 2, treasury: 4, unity: -1 }, regionId: 'namerica', region: { ties: 4, strength: 2 } }),
  A(T, 'journey-sahel', 'journey', 'Journey to the Sahel', 'A visit to Christians living under threat. Security is a constant worry.', 5, 7, 10, { k: { authority: 2, stability: -2 }, g: { south: 4 }, regionId: 'africa', region: { freedom: 3, strength: 3 } }),
  A(F, 'canonise-predecessor', 'canonisation', 'Canonise a Predecessor', 'Raise a recent pope to the altars. Loved by some, contested by others.', 4, 2, 14, { k: { faith: 2, unity: -2 }, g: { trad: 3, youth: -1 } }),
  A(F, 'canonise-indigenous', 'canonisation', 'Canonise an Indigenous Saint', 'Honour a native catechist from the Americas.', 3, 3, 10, { k: { reach: 2 }, g: { south: 4, trad: -1 } }),
  A(T, 'woman-doctor', 'canonisation', 'Name a Woman Doctor of the Church', 'Honour a great woman theologian with the Church’s highest teaching title.', 4, 0, 14, { k: { authority: 2 }, g: { laity: 3, trad: -1 } }),
  A(T, 'miracle-rules', 'canonisation', 'Tighten the Rules on Miracles', 'Stricter medical review for canonisation miracles. Fewer, surer saints.', 2, 0, 12, { k: { stability: 2, faith: -1 }, g: { clergy: 1, trad: -1 } }),
  A(F, 'aud-refugees', 'audience', 'Audience with Refugees', 'Families who fled war share their stories in the Apostolic Palace.', 2, 0, 5, { k: { authority: 2 }, g: { south: 3, trad: -2 } }),
  A(F, 'aud-artists', 'audience', 'Meet the Artists', 'Painters, poets and film-makers in the Sistine Chapel.', 2, 0, 6, { k: { reach: 2 }, g: { youth: 2, trad: -1 } }),
  A(T, 'aud-bankers', 'audience', 'Meet the Bankers', 'A private lunch with leading financiers. Donations follow; critics notice.', 2, 0, 8, { k: { treasury: 6, authority: -1 }, g: { laity: -1 } }),
  A(T, 'aud-survivors', 'audience', 'Meet Survivors of Abuse', 'Listen in private to survivors, then speak publicly. Some bishops are uneasy.', 3, 0, 10, { k: { authority: 3 }, g: { laity: 2, bishops: -2 } }),
  A(F, 'synod-digital', 'synod', 'Synod on the Digital World', 'Bishops and young people debate faith online.', 6, 5, 18, { k: { reach: 3, unity: -2 }, g: { youth: 4, trad: -2 } }),
  A(F, 'synod-priesthood', 'synod', 'Synod on the Priesthood', 'A synod on the life, training and burdens of priests.', 6, 5, 18, { k: { stability: 2, unity: -2 }, g: { clergy: 4, laity: -1 } }),
  A(T, 'synod-africa', 'synod', 'Synod for Africa', 'A synod on the continent where the Church grows fastest.', 6, 6, 18, { k: { reach: 2, unity: -2 }, g: { south: 5, bishops: 1 } }),
  A(T, 'synod-mission', 'synod', 'Synod on Mission', 'How should every Catholic share the faith?', 6, 5, 18, { k: { reach: 3, unity: -1 }, g: { youth: 2, trad: -1 } }),
  A(F, 'corpus-christi', 'event', 'Corpus Christi Procession in Rome', 'Thousands follow the Blessed Sacrament through the streets. Traffic chaos.', 2, 3, 12, { k: { faith: 3, stability: -1 }, g: { trad: 3, youth: -1 } }),
  A(F, 'youth-vigil', 'event', 'Youth Vigil in St Peter’s Square', 'A night of music and prayer for young people. Noisy, joyful and messy.', 3, 4, 8, { k: { reach: 2, stability: -1 }, g: { youth: 4, trad: -1 } }),
  A(T, 'charity-run', 'event', 'Charity Run Through Rome', 'Runners raise money for the poor. A bit of a spectacle for some tastes.', 1, 0, 6, { k: { treasury: 4, reach: 1 }, g: { youth: 2, trad: -1 } }),
  A(T, 'summer-retreat', 'event', 'Summer Retreat at Castel Gandolfo', 'A month of rest and prayer. You recover energy; the world notices your absence.', 0, 2, 12, { inf: 4, k: { stability: 1, reach: -1 } }),
  A(F, 'encyclical-video', 'media', 'Explain an Encyclical on Video', 'A short, plain-spoken video on your latest teaching.', 2, 0, 5, { k: { reach: 2, faith: 1 }, g: { trad: -1 } }),
  A(F, 'sceptic-interview', 'media', 'Interview with a Sceptical Journalist', 'Tough questions on prime-time television. A gamble.', 3, 0, 8, { k: { reach: 3, stability: -1 }, g: { youth: 2 } }),
  A(T, 'prayer-app', 'media', 'Launch a Prayer App', 'Daily prayers, readings and the rosary on every phone.', 2, 5, 12, { k: { reach: 2 }, g: { youth: 3, trad: -1 } }),
  A(T, 'flight-press', 'media', 'In-Flight Press Conference', 'Unscripted answers at thirty thousand feet. Headlines guaranteed, not all good.', 2, 0, 6, { k: { reach: 2, stability: -2 }, g: { laity: 1 } }),
];

const W = (full: boolean, id: string, title: string, desc: string, inf: number, cost: number, fx: Fx, needs?: WorldActionDef['needs']): WorldActionDef => ({ id, title, desc, inf, cost, fx, ...(needs ? { needs } : {}), ...(full ? { full: true } : {}) });
export const WORLD_ACTIONS_3: WorldActionDef[] = [
  W(F, 'mission-schools', 'Build Mission Schools', 'Primary schools in villages without one. Slow to pay off.', 2, 10, { k: { reach: 1 }, region: { strength: 4, freedom: 1 } }),
  W(F, 'mobile-clinics', 'Send Mobile Clinics', 'Doctors and nurses on wheels. Governments welcome the help.', 1, 6, { k: { authority: 1 }, region: { ties: 3, strength: 1 } }),
  W(F, 'local-catechists', 'Train Local Catechists', 'Lay teachers for remote villages. Some priests feel replaced.', 2, 4, { g: { clergy: -1 }, region: { strength: 4 } }),
  W(F, 'interfaith-aid', 'Joint Aid with Other Faiths', 'Relief work alongside Muslim and Jewish charities. Traditionalists grumble.', 2, 5, { g: { trad: -1 }, region: { ties: 4, freedom: 2 } }),
  W(F, 'legal-aid', 'Legal Aid for Believers', 'Lawyers for Christians facing unjust charges. The regime is not pleased.', 3, 4, { k: { authority: 1 }, region: { freedom: 5, ties: -2 } }, 'persecution'),
  W(F, 'national-pilgrimage', 'Organise a National Pilgrimage', 'A great walk of faith to a national shrine. Crowds bring risks.', 2, 3, { k: { faith: 1, stability: -1 }, region: { strength: 3 } }),
  W(T, 'local-cardinal', 'Appoint a Local Cardinal', 'A red hat for a local archbishop. The region is honoured; Rome’s old guard less so.', 5, 0, { k: { unity: -1 }, g: { south: 2 }, region: { strength: 3, ties: 3 } }),
  W(T, 'build-shrine', 'Build a Shrine', 'A great shrine that will draw pilgrims for centuries. Very expensive.', 2, 12, { k: { faith: 1 }, region: { strength: 3, ties: 1 } }),
  W(T, 'youth-exchange', 'Youth Exchange with Rome', 'Young people spend a summer in Rome and return on fire. Only where faith is fading.', 2, 4, { g: { youth: 2 }, region: { strength: 3 } }, 'secularism'),
  W(T, 'border-mediation', 'Mediate a Border Dispute', 'Vatican diplomats step between two angry neighbours. Failure would be public.', 5, 2, { k: { authority: 2, stability: -1 }, region: { ties: 5, freedom: 2 } }),
  W(T, 'train-journalists', 'Train Catholic Journalists', 'A free, honest Catholic press. Governments are wary.', 2, 5, { k: { reach: 1 }, region: { strength: 2, ties: -1, freedom: 1 } }),
  W(T, 'farming-projects', 'Seed and Farming Projects', 'Seeds, wells and training for farmers. Slow, steady goodwill.', 1, 8, { g: { south: 2 }, region: { ties: 3, strength: 2 } }),
];

type Ch = EventDef['choices'][number];
const C = (label: string, fx: Fx, follow?: { id: string; months: number }): Ch => (follow ? { label, fx: temper(fx), follow } : { label, fx: temper(fx) });
const E = (id: string, title: string, text: string, choices: Ch[], extra: Partial<EventDef> = {}): EventDef => ({ id, title, text, choices, ...extra });
const L = { minTurn: 30 } as const; const CH = { chainOnly: true, once: true } as const;

export const EVENTS_3: EventDef[] = [
  // Chain: the Vatican Bank whistleblower
  E('vb-1', 'A Clerk Comes Forward', 'A junior clerk at the Vatican Bank says senior officials hide accounts for wealthy friends. He wants your protection.', [
    C('Protect him and open an inquiry', { k: { authority: 2, unity: -2 }, g: { clergy: -2 } }, { id: 'vb-2', months: 3 }),
    C('Thank him and handle it quietly', { k: { stability: 1, authority: -1 } }),
  ], { minTurn: 8, once: true }),
  E('vb-2', 'The Inquiry Finds Hidden Accounts', 'Your inquiry has found millions in secret accounts. Closing them will anger powerful people.', [
    C('Close them and publish the report', { k: { authority: 3, stability: 2, unity: -3 }, g: { bishops: -2, laity: 3 } }, { id: 'vb-3', months: 4 }),
    C('Close them quietly', { k: { treasury: 8, stability: 1, reach: -2 }, g: { laity: -2 } }),
  ], CH),
  E('vb-3', 'The Cardinals Strike Back', 'Allies of the officials you exposed are briefing journalists against you.', [
    C('Answer every charge in public', { k: { authority: 2, stability: -2 }, inf: -2 }),
    C('Rise above it', { k: { unity: 1, authority: -1 } }),
  ], CH),
  // Chain: the drought
  E('dr-1', 'Drought Across East Africa', 'Harvests have failed for a second year. Local bishops beg for help before famine sets in.', [
    C('Send emergency aid now', { k: { treasury: -8, authority: 2 }, g: { south: 3 }, region: { ties: 3 }, regionId: 'africa' }, { id: 'dr-2', months: 3 }),
    C('Launch a worldwide appeal instead', { k: { reach: 1 }, g: { laity: -1 } }, { id: 'dr-2', months: 3 }),
  ], { minTurn: 6, once: true }),
  E('dr-2', 'Rains Fail Again', 'The drought deepens. Aid agencies say only long-term projects will stop it happening every year.', [
    C('Fund wells and farming for ten years', { k: { treasury: -12, reach: 2 }, g: { south: 4 }, region: { strength: 4, ties: 4 }, regionId: 'africa' }),
    C('Leave it to governments now', { k: { authority: -2 }, g: { south: -3 } }),
  ], CH),
  // Standalone matters
  E('x-machine-ethics', 'Scientists Ask for Moral Guidance', 'Engineers building powerful thinking machines ask the Vatican to help write ethical rules.', [
    C('Host the talks in Rome', { k: { reach: 2, authority: 1 }, g: { youth: 2, trad: -2 } }),
    C('Publish a short warning instead', { k: { authority: 1 }, g: { trad: 1, youth: -1 } }),
  ]),
  E('x-bishop-luxury-car', 'A Bishop’s New Car', 'A bishop in a poor diocese has bought a luxury car. Photos are everywhere.', [
    C('Order him to sell it', { k: { authority: 2 }, g: { laity: 2, bishops: -2 } }),
    C('Leave it to his conscience', { k: { authority: -2 }, g: { bishops: 1 } }),
  ]),
  E('x-catholic-hospital-law', 'A Law Against Catholic Hospitals', 'A government plans to force Catholic hospitals to provide treatments the Church opposes.', [
    C('Threaten to close the hospitals', { k: { authority: 1, stability: -2 }, g: { trad: 3, laity: -2 }, region: { ties: -5 }, regionId: 'europe' }),
    C('Negotiate exemptions', { k: { stability: 1, authority: -1 }, region: { ties: 2 }, regionId: 'europe' }),
  ]),
  E('x-young-nun-tiktok', 'Sisters Go Viral', 'A convent’s cheerful videos have millions of followers. Their bishop wants them stopped.', [
    C('Back the sisters', { k: { reach: 3 }, g: { youth: 3, bishops: -2 } }),
    C('Back the bishop', { k: { unity: 1 }, g: { youth: -2, bishops: 2 } }),
  ]),
  E('x-cathedral-fire', 'A Cathedral Ablaze', 'A famous cathedral has been badly damaged by fire. Donors are offering help, with conditions.', [
    C('Rebuild exactly as it was', { k: { treasury: -10, faith: 2 }, g: { trad: 3 } }),
    C('Rebuild with a modern design', { k: { treasury: -6, reach: 1 }, g: { trad: -3, youth: 2 } }),
    C('Let the state lead the rebuilding', { k: { authority: -1 }, region: { ties: 3 }, regionId: 'europe' }),
  ]),
  E('x-papal-biography', 'An Unflattering Biography', 'A bestselling book claims you were slow to act on a scandal years ago.', [
    C('Answer it point by point', { k: { stability: -1, authority: 1 }, inf: -2 }),
    C('Say nothing', { k: { authority: -2 } }),
  ]),
  E('x-ordination-numbers', 'Ordinations Fall Again', 'The number of new priests has dropped for the fifth year running.', [
    C('Pour money into vocations work', { k: { treasury: -6, stability: 1 }, g: { clergy: 3 } }),
    C('Open a debate on new forms of ministry', { k: { reach: 1, unity: -2 }, g: { laity: 3, trad: -3 } }),
  ]),
  E('x-amazon-fires', 'The Amazon Is Burning', 'Fires rage across the forest. Indigenous leaders want a strong word from you.', [
    C('Condemn those who profit from the fires', { k: { authority: 3 }, g: { south: 3, youth: 3 }, region: { ties: -5 }, regionId: 'latam' }),
    C('Call for prayer and calm', { k: { faith: 1 }, g: { south: -2 } }),
  ]),
  E('x-gold-chalice', 'A Gift of Gold', 'A Gulf ruler sends a priceless golden chalice and asks for a private audience.', [
    C('Accept and meet him', { k: { treasury: 5 }, region: { ties: 4 }, regionId: 'mideast', g: { youth: -1 } }),
    C('Accept and sell it for the poor', { k: { treasury: 12, authority: 1 }, region: { ties: -3 }, regionId: 'mideast' }),
    C('Decline politely', { k: { authority: 1, treasury: -2 } }),
  ]),
  E('x-catholic-school-closures', 'Catholic Schools Closing', 'Dozens of Catholic schools in America face closure for lack of money.', [
    C('Fund a rescue', { k: { treasury: -10, faith: 1 }, g: { laity: 3 }, region: { strength: 3 }, regionId: 'namerica' }),
    C('Merge them into fewer, stronger schools', { k: { stability: 1 }, g: { laity: -2 } }),
  ]),
  E('x-curia-gossip', 'A Gossip Column in Rome', 'A newspaper runs a weekly column of Curia gossip. Morale is suffering.', [
    C('Find and remove the leakers', { k: { unity: 2, authority: -1 }, g: { clergy: -1 } }),
    C('Make the Curia more open instead', { k: { stability: -1, authority: 1 }, g: { laity: 2 } }),
  ]),
  E('x-pilgrim-crush', 'Crowds Crush at a Shrine', 'People were injured in a crush at a shrine during a papal feast.', [
    C('Pay for every victim’s care', { k: { treasury: -6, authority: 2 } }),
    C('Order a safety review only', { k: { stability: 1, authority: -1 } }),
  ]),
  E('x-coup', 'A Military Coup', 'Soldiers have seized power in a Catholic country. The new rulers want your blessing.', [
    C('Refuse and call for elections', { k: { authority: 3 }, region: { ties: -6, freedom: 2 }, regionId: 'latam' }),
    C('Keep channels open quietly', { region: { ties: 2 }, regionId: 'latam', k: { authority: -2 } }),
  ]),
  E('x-saint-statue', 'A Statue Toppled', 'Protesters have pulled down the statue of a missionary saint, accusing him of colonial crimes.', [
    C('Defend the saint publicly', { g: { trad: 3, youth: -3 }, k: { unity: 1 } }),
    C('Acknowledge the wrongs of the past', { k: { authority: 2 }, g: { trad: -3, south: 2 } }),
  ]),
  E('x-vatican-museum-price', 'Museum Ticket Prices', 'Your treasurer wants to double ticket prices at the Vatican Museums.', [
    C('Double them', { k: { treasury: 8 }, g: { laity: -2, youth: -1 } }),
    C('Free entry one day a month', { k: { treasury: -2, reach: 1 }, g: { laity: 2 } }),
  ]),
  E('x-indian-violence', 'Churches Attacked in Asia', 'Mobs have burned churches in a South Asian state. Christians are afraid.', [
    C('Speak out loudly', { k: { authority: 2 }, g: { south: 2 }, region: { ties: -4, freedom: 2 }, regionId: 'asia' }),
    C('Work through quiet diplomacy', { region: { ties: 2, freedom: 1 }, regionId: 'asia', g: { trad: -1 } }),
  ]),
  E('x-climate-protest', 'Protesters Glue Themselves to St Peter’s', 'Climate activists have glued themselves to the Basilica doors.', [
    C('Meet them and listen', { k: { reach: 1 }, g: { youth: 3, trad: -2 } }),
    C('Have them removed', { k: { stability: 1 }, g: { youth: -2 } }),
  ]),
  E('x-heresy-book', 'A Bishop’s Controversial Book', 'A respected bishop publishes a book questioning Church teaching on several points.', [
    C('Order a doctrinal review', { k: { unity: -1, authority: 1 }, g: { trad: 3, bishops: -2 } }),
    C('Invite him to Rome to talk', { k: { unity: 1 }, g: { trad: -2 }, inf: -2 }),
  ]),
  E('x-flood-italy', 'Floods in Northern Italy', 'Rivers have burst their banks. Parishes are sheltering thousands.', [
    C('Open Vatican properties to the homeless', { k: { authority: 2, treasury: -4 }, g: { laity: 2 } }),
    C('Send a donation', { k: { treasury: -2 } }),
  ]),
  E('x-mission-martyr', 'A Missionary Is Killed', 'An Italian missionary has been murdered in a lawless region.', [
    C('Open his cause for sainthood', { k: { faith: 2 }, g: { trad: 2 }, region: { ties: -2 }, regionId: 'africa' }),
    C('Call for justice through the courts', { k: { authority: 1, faith: -1 }, region: { ties: 2 }, regionId: 'africa' }),
  ]),
  E('x-rich-donor-condition', 'A Donor Wants a Say', 'A billionaire offers €50m if he can choose the next head of a Vatican department.', [
    C('Refuse', { k: { authority: 2, reach: -1 } }),
    C('Accept the money, refuse the condition', { k: { treasury: 15, stability: -2 } }),
  ]),
  E('x-orthodox-split', 'The Orthodox Divide', 'Two Orthodox churches have broken off relations and both want your support.', [
    C('Stay neutral and offer mediation', { k: { authority: 1, reach: 1 }, inf: -2 }),
    C('Side with the larger church', { k: { reach: 2 }, g: { bishops: -1 }, region: { ties: -3 }, regionId: 'europe' }),
  ]),
  E('x-seminary-overflow', 'A Seminary Overflows', 'An African seminary has more applicants than places. It asks Rome for money to expand.', [
    C('Fund the expansion', { k: { treasury: -8, reach: 2 }, g: { south: 3 }, region: { strength: 3 }, regionId: 'africa' }),
    C('Send the extra seminarians to Europe', { g: { south: -1, clergy: 2 }, k: { reach: 1 } }),
  ]),
  E('x-labour-strike', 'A General Strike', 'A national strike paralyses a Catholic country. Unions ask for your support.', [
    C('Support the workers', { g: { laity: 3, south: 2 }, region: { ties: -3 }, regionId: 'latam', k: { stability: -1 } }),
    C('Call both sides to talks', { k: { authority: 1 }, g: { laity: -2 }, region: { ties: 1 }, regionId: 'latam' }),
  ]),
  E('x-ancient-mosaic', 'Mosaics Beneath St Peter’s', 'Builders have found early Christian mosaics. Excavating would close a chapel for years.', [
    C('Excavate fully', { k: { reach: 2, treasury: -5 }, g: { trad: 2 } }),
    C('Record them and cover them again', { k: { stability: 1 }, g: { trad: -1 } }),
  ]),
  E('x-youth-exodus', 'Young People Leave the Church', 'A survey shows most young Catholics in Europe no longer practise.', [
    C('Make youth ministry the year’s priority', { k: { reach: 2, treasury: -4 }, g: { youth: 4, trad: -1 } }),
    C('Focus on families instead', { k: { faith: 1 }, g: { laity: 2, youth: -1 } }),
  ]),
  E('x-dictator-funeral', 'A Dictator’s Funeral', 'A Catholic dictator has died. His family wants a cardinal to lead the funeral.', [
    C('Send a cardinal', { region: { ties: 4 }, regionId: 'latam', k: { authority: -3 } }),
    C('Send a local priest only', { k: { authority: 1 }, region: { ties: -2 }, regionId: 'latam' }),
  ]),
  E('x-cyberattack', 'The Vatican Is Hacked', 'Hackers have stolen and published internal emails.', [
    C('Invest heavily in security', { k: { treasury: -8, stability: 2 } }),
    C('Apologise and move on', { k: { authority: -1, stability: -1 } }),
  ]),
  E('x-gender-debate', 'A Fierce Debate on Gender', 'Bishops in two countries publish opposing letters on gender and identity.', [
    C('Issue a careful clarification', { k: { authority: 1, unity: -1 }, g: { trad: 2, youth: -2 } }),
    C('Ask both sides for restraint', { k: { unity: 1 }, g: { trad: -1, youth: -1 } }),
  ]),
  E('x-catholic-pm', 'A Catholic Prime Minister', 'A devout Catholic has been elected prime minister and wants to visit you first.', [
    C('Welcome him warmly', { region: { ties: 4 }, regionId: 'europe', g: { youth: -1 }, k: { stability: 1 } }),
    C('Keep it short and formal', { k: { authority: 1, reach: -1 }, region: { ties: 1 }, regionId: 'europe' }),
  ]),
  E('x-relics-theft', 'Relics Stolen', 'Thieves have stolen relics of a popular saint from a cathedral.', [
    C('Offer a reward', { k: { treasury: -3 }, g: { trad: 2 } }),
    C('Use it to preach on what truly matters', { k: { faith: 1 }, g: { trad: -1 } }),
  ]),
  E('x-asian-bishops', 'Asian Bishops Want More Say', 'Asian bishops complain that Rome treats them as an afterthought.', [
    C('Name more Asian cardinals', { k: { unity: -1 }, g: { south: 3, bishops: 1 }, region: { strength: 2 }, regionId: 'asia' }),
    C('Promise a synod later', { g: { south: -1 } }),
  ]),
  E('x-heatwave', 'A Deadly Heatwave', 'Thousands of elderly people have died in a European heatwave.', [
    C('Open churches as cool shelters', { k: { authority: 2, treasury: -2 }, g: { laity: 2 } }),
    C('Speak about climate and the poor', { k: { reach: 1 }, g: { youth: 2, trad: -2 } }),
  ]),
  E('x-papal-health-rumour', 'Rumours About Your Health', 'Journalists claim you are seriously ill.', [
    C('Publish your medical report', { k: { stability: 1 }, inf: -1 }),
    C('Appear in public more often', { k: { reach: 1 }, age: 1 }),
  ]),
  E('x-vatican-ivf', 'A Debate on Fertility Treatment', 'Catholic hospitals ask for clearer guidance on fertility treatments.', [
    C('Restate the teaching firmly', { k: { authority: 1 }, g: { trad: 3, laity: -2, youth: -1 } }),
    C('Ask theologians to study it', { k: { unity: -1 }, g: { laity: 1, trad: -2 } }),
  ]),
  E('x-ex-priest-memoir', 'An Angry Memoir', 'A former priest’s memoir describes cruelty in his seminary.', [
    C('Order an investigation', { k: { authority: 2, unity: -1 }, g: { clergy: -2 } }),
    C('Dismiss it as one man’s story', { k: { authority: -2 }, g: { clergy: 1 } }),
  ]),
  E('x-sudan-war', 'War in Sudan', 'Civil war has displaced millions. Church agencies are stretched to breaking point.', [
    C('Fund a major relief effort', { k: { treasury: -10, authority: 3 }, g: { south: 3 }, region: { ties: 3, strength: 2 }, regionId: 'africa' }),
    C('Appeal to world leaders', { k: { authority: 1 }, inf: -2 }),
  ]),
  E('x-latin-mass-youth', 'Young People Flock to the Old Mass', 'Parishes offering the older form of the Mass are full of young families.', [
    C('Encourage it', { g: { trad: 4, youth: 2, bishops: -2 }, k: { unity: -1 } }),
    C('Ask bishops to limit it', { g: { trad: -4, bishops: 2 }, k: { stability: 1 } }),
  ]),
  E('x-nuncio-scandal', 'A Nuncio Behaves Badly', 'One of your ambassadors is accused of misconduct.', [
    C('Recall him at once', { k: { authority: 2 }, region: { ties: -2 }, regionId: 'namerica' }),
    C('Wait for the facts', { k: { authority: -1 } }),
  ]),
  E('x-ecumenical-baptism', 'Recognising Other Baptisms', 'Protestant churches ask for a joint statement recognising each other’s baptisms.', [
    C('Sign it', { k: { reach: 2, unity: -1 }, g: { trad: -3, laity: 2 } }),
    C('Ask for more study', { g: { trad: 1, laity: -1 } }),
  ]),
  E('x-earthquake-asia', 'Earthquake in the Philippines', 'A powerful earthquake has destroyed churches and homes.', [
    C('Pay to rebuild churches and homes', { k: { treasury: -10, faith: 2 }, region: { strength: 4, ties: 3 }, regionId: 'asia' }),
    C('Rebuild homes only', { k: { treasury: -5, authority: 2 }, region: { ties: 3 }, regionId: 'asia' }),
  ]),
  E('x-teachers-oath', 'Teachers Refuse an Oath', 'Teachers in Catholic schools refuse to sign a new statement of faith.', [
    C('Insist on the oath', { k: { authority: 1 }, g: { trad: 3, laity: -3 } }),
    C('Drop it', { k: { authority: -1 }, g: { laity: 2, trad: -2 } }),
  ]),
  E('x-mission-hospital-debt', 'A Mission Hospital in Debt', 'A famous mission hospital will close unless Rome pays its debts.', [
    C('Pay the debts', { k: { treasury: -8, authority: 2 }, g: { south: 2 } }),
    C('Ask local bishops to raise it', { g: { bishops: -2, south: -1 } }),
  ]),
  E('x-cardinal-dies', 'A Great Cardinal Dies', 'A beloved cardinal has died. His funeral could be a moment of unity, or a stage for rivals.', [
    C('Preside yourself', { k: { unity: 2 }, inf: -2 }),
    C('Let his diocese lead', { g: { bishops: 1 }, k: { unity: -1 } }),
  ]),
  E('x-arms-ban-vote', 'A Vote at the United Nations', 'The UN votes on banning killer robots. Your observer could speak.', [
    C('Speak strongly for the ban', { k: { authority: 2 }, g: { youth: 2 }, region: { ties: -2 }, regionId: 'namerica' }),
    C('Stay silent', { k: { authority: -1 } }),
  ], L),
  E('x-vatican-garden', 'A Garden for the Public', 'Advisers suggest opening the Vatican Gardens to the public every day.', [
    C('Open them', { k: { treasury: 3, reach: 1, stability: -1 }, g: { trad: -1 } }),
    C('Keep them private', { k: { stability: 1, reach: -1 } }),
  ], L),
  E('x-curia-generations', 'A Generation Gap in the Curia', 'Younger officials complain their elders block every idea.', [
    C('Promote the young', { k: { stability: -1, reach: 1 }, g: { youth: 2, clergy: -2 } }),
    C('Back experience', { k: { unity: 1 }, g: { youth: -2 } }),
  ], L),
  E('x-second-wave-scandal', 'Old Abuse Cases Resurface', 'A national report reveals decades of hidden abuse.', [
    C('Accept every finding and pay reparations', { k: { authority: 3, treasury: -12 }, g: { laity: 3, bishops: -3 } }),
    C('Contest parts of the report', { k: { authority: -4 }, g: { bishops: 2, laity: -3 } }),
  ], L),
  E('x-eastern-catholics', 'Eastern Catholics Ask for a Patriarch', 'A large Eastern Catholic Church asks to be raised to a patriarchate.', [
    C('Grant it', { k: { reach: 2 }, region: { ties: -4 }, regionId: 'europe', g: { bishops: 2 } }),
    C('Delay', { region: { ties: 1 }, regionId: 'europe', g: { bishops: -2 } }),
  ], L),
  E('x-latin-america-pentecostals', 'Pentecostals Grow Fast', 'Millions in Latin America are leaving for Pentecostal churches.', [
    C('Launch a lively mission campaign', { k: { treasury: -6, reach: 2 }, g: { south: 2, trad: -2 }, region: { strength: 3 }, regionId: 'latam' }),
    C('Seek friendship with them', { k: { reach: 1 }, g: { trad: -2 }, region: { ties: 1 }, regionId: 'latam' }),
  ], L),
  E('x-council-rumour', 'Talk of a New Council', 'Theologians speculate you will call an ecumenical council.', [
    C('Deny it firmly', { k: { stability: 2 }, g: { youth: -1 } }),
    C('Let the speculation run', { k: { reach: 1, stability: -2 }, g: { youth: 2 } }),
  ], L),
  E('x-chinese-bishop', 'An Unapproved Bishop', 'Beijing has ordained a bishop without Rome’s approval.', [
    C('Protest publicly', { k: { authority: 2 }, g: { trad: 2 }, region: { ties: -6 }, regionId: 'asia' }),
    C('Accept him to keep the peace', { k: { authority: -2, unity: -1 }, region: { ties: 3 }, regionId: 'asia' }),
  ], L),
  E('x-retired-pope', 'Your Predecessor Speaks', 'Your retired predecessor has published an essay that seems to criticise you.', [
    C('Visit him and talk', { k: { unity: 2 }, inf: -2 }),
    C('Ignore it', { k: { unity: -2 } }),
  ], L),
  E('x-cash-crisis', 'A Cash Crisis', 'A bad investment has left a hole in the Vatican accounts.', [
    C('Sell property to cover it', { k: { treasury: 10 }, g: { trad: -2 }, inf: -1 }),
    C('Cut charity spending for a year', { k: { treasury: 8, authority: -3 }, g: { south: -2 } }),
  ], L),
  E('x-african-pope-talk', 'Calls for an African Pope', 'Commentators say the next pope must come from Africa.', [
    C('Name more African cardinals', { k: { unity: -1 }, g: { south: 4 } }),
    C('Say the Spirit chooses, not commentators', { g: { trad: 1, south: -2 } }),
  ], L),
  E('x-mideast-peace-talks', 'An Invitation to Peace Talks', 'Rival leaders in the Middle East ask the Vatican to host secret talks.', [
    C('Host them', { k: { authority: 3, stability: -1 }, region: { ties: 4, freedom: 3 }, regionId: 'mideast', inf: -3 }),
    C('Decline: too risky', { k: { stability: 1 }, region: { ties: -2 }, regionId: 'mideast' }),
  ], L),
  E('x-legacy-question', 'Thinking of Legacy', 'Your secretary asks what you want history to remember.', [
    C('A Church at peace with itself', { k: { unity: 2 }, g: { trad: 1, youth: -1 } }),
    C('A Church on the move', { k: { reach: 2 }, g: { trad: -1, youth: 1 } }),
    C('A Church of the poor', { k: { authority: 1, treasury: -3 }, g: { south: 2 } }),
  ], { minTurn: 60 }),
  E('x-vatican-ii-anniversary', 'A Great Anniversary', 'The anniversary of a historic council approaches. Both wings want to claim it.', [
    C('Celebrate its reforms', { k: { reach: 1 }, g: { laity: 2, trad: -3 } }),
    C('Celebrate its continuity with the past', { k: { unity: 1 }, g: { trad: 2, laity: -1 } }),
  ], L),
  E('x-sisters-shortage', 'Convents Emptying', 'Religious orders of women are ageing fast. Many convents will close.', [
    C('Fund a renewal of religious life', { k: { treasury: -6, faith: 1 }, g: { trad: 2 } }),
    C('Help them close with dignity', { k: { treasury: 4, faith: -1 }, g: { trad: -2 } }),
  ], L),
  E('x-catholic-university-row', 'A Catholic University Rebels', 'A prestigious Catholic university invites a speaker the Church strongly opposes.', [
    C('Strip its Catholic title', { k: { authority: 1 }, g: { trad: 3, youth: -3 }, region: { strength: -2 }, regionId: 'namerica' }),
    C('Express disappointment only', { g: { trad: -2 } , k: { stability: 1 } }),
  ], L),
  E('x-pilgrim-surge', 'Pilgrims Flood Rome', 'Record numbers of pilgrims are coming to Rome. The city is struggling.', [
    C('Fund more services for pilgrims', { k: { treasury: -5, faith: 2, reach: 1 } }),
    C('Ask pilgrims to book ahead', { k: { stability: 1 }, g: { laity: -1 } }),
  ], L),
  E('x-final-reform', 'One Last Reform?', 'Your advisers say you have the authority for one big change before your strength fades.', [
    C('Reform the Curia once more', { k: { stability: 2, unity: -2 }, g: { clergy: -2 } }),
    C('Strengthen the missions', { k: { reach: 2, treasury: -5 }, g: { south: 2 } }),
    C('Leave things settled for your successor', { k: { unity: 2, reach: -1 } }),
  ], { minTurn: 72 }),
  E('x-parish-merger-protest', 'Parishioners Occupy a Church', 'Parishioners refuse to leave a church their diocese has closed.', [
    C('Order the church reopened', { k: { faith: 1, treasury: -3 }, g: { laity: 3, bishops: -2 } }),
    C('Back the bishop', { g: { laity: -3, bishops: 2 }, k: { stability: 1 } }),
  ]),
  E('x-mafia-funeral', 'A Mafia Boss’s Funeral', 'A notorious crime boss has died, and his family wants a grand church funeral.', [
    C('Forbid a public funeral', { k: { authority: 3 }, g: { laity: 1 }, region: { ties: -1 }, regionId: 'europe' }),
    C('Allow a private Mass only', { k: { authority: -1 }, g: { trad: 1 } }),
  ]),
  E('x-indigenous-apology', 'A Request for an Apology', 'Indigenous leaders ask you to apologise for abuses at old Church-run schools.', [
    C('Travel and apologise in person', { k: { authority: 3, treasury: -4 }, g: { south: 3, trad: -2 }, region: { ties: 3 }, regionId: 'namerica' }),
    C('Send a written apology', { k: { authority: 1 }, g: { south: -1 } }),
  ]),
  E('x-vatican-solar', 'Solar Panels on the Paul VI Hall', 'Engineers propose covering Vatican roofs with solar panels.', [
    C('Install them', { k: { treasury: -5, reach: 1 }, g: { youth: 2, trad: -1 } }),
    C('Not yet', { k: { treasury: 1 }, g: { youth: -1 } }),
  ]),
  E('x-catechist-murders', 'Catechists Targeted', 'Gunmen are targeting village catechists in a conflict zone.', [
    C('Pull the catechists out for now', { k: { stability: 1 }, region: { strength: -3 }, regionId: 'africa' }),
    C('Fund protection and stay', { k: { treasury: -5, faith: 2 }, region: { strength: 2, freedom: 2 }, regionId: 'africa' }),
  ], L),
];
