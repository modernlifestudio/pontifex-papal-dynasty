// Pontifex Build 6: multi-month story chains and extra matters for the Papal Desk.
// Each chain opens with an ordinary matter; some answers schedule a follow-up that returns months later (choice.follow).
// Follow-up stages are chainOnly: they never appear at random, only as the consequence of an earlier answer.
import type { EventDef, Fx } from './types';

type Ch = EventDef['choices'][number];
const C = (label: string, fx: Fx, follow?: { id: string; months: number }): Ch => (follow ? { label, fx, follow } : { label, fx });
const E = (id: string, title: string, text: string, choices: Ch[], extra: Partial<EventDef> = {}): EventDef => ({ id, title, text, choices, ...extra });
const F = { chainOnly: true, once: true } as const;

export const CHAIN_EVENTS: EventDef[] = [
  // Chain 1: the Vatican Bank whistleblower
  E('wb-1', 'A Whistleblower Writes', 'A junior accountant at the Vatican Bank claims that millions are being moved through shell companies. He asks for your protection.', [
    C('Protect him and open a quiet audit', { k: { authority: 1, treasury: -2 }, inf: -1 }, { id: 'wb-2a', months: 3 }),
    C('Pass the letter to the Bank’s directors', { k: { stability: 1 }, g: { bishops: 1 } }, { id: 'wb-2b', months: 4 }),
  ], { minTurn: 4, once: true }),
  E('wb-2a', 'The Audit Finds a Trail', 'Your auditors confirm the accountant’s story. Three senior officials are implicated, one of them a cardinal’s nephew.', [
    C('Dismiss all three and publish the findings', { k: { authority: 4, unity: -3 }, g: { laity: 4, bishops: -3 } }, { id: 'wb-3', months: 5 }),
    C('Recover the money privately', { k: { treasury: 6, authority: -1 }, g: { laity: -1 } }),
  ], F),
  E('wb-2b', 'The Story Breaks in the Press', 'The directors buried the letter. Now the accountant has gone to the newspapers, and Rome is asking what you knew.', [
    C('Admit the failure and order an inquiry', { k: { authority: -2, stability: 2, treasury: -3 }, g: { laity: 2 } }, { id: 'wb-3', months: 5 }),
    C('Defend the directors', { k: { authority: -5, unity: 1 }, g: { laity: -4, bishops: 2 } }),
  ], F),
  E('wb-3', 'Reform of the Vatican Bank', 'With the scandal laid bare, outside regulators offer to supervise the Bank for five years.', [
    C('Accept outside supervision', { k: { authority: 3, treasury: -2, stability: 2 }, g: { laity: 2, trad: -2 } }),
    C('Appoint a reforming cardinal instead', { k: { unity: 2, authority: 1 }, inf: -2 }),
  ], F),

  // Chain 2: the apparition at a mountain village
  E('ap-1', 'A Reported Apparition', 'Children in a mountain village say Our Lady has appeared to them. Pilgrims are already arriving in their thousands.', [
    C('Send a commission to investigate', { k: { stability: 1 }, inf: -1 }, { id: 'ap-2', months: 4 }),
    C('Urge caution and say nothing more', { k: { stability: 1, faith: -1 } }),
    C('Encourage the pilgrims to pray', { k: { faith: 3, stability: -2 }, g: { trad: 2, bishops: -1 } }, { id: 'ap-2', months: 4 }),
  ], { minTurn: 6, once: true, region: 'europe' }),
  E('ap-2', 'The Commission Reports', 'The commission finds the children sincere and no fraud, but no proof either. The local bishop wants a shrine.', [
    C('Approve a place of prayer, not a verdict', { k: { faith: 3, treasury: 2 }, g: { laity: 2 } }, { id: 'ap-3', months: 6 }),
    C('Close the matter firmly', { k: { stability: 2, faith: -2 }, g: { trad: -3 } }),
  ], { ...F, region: 'europe' }),
  E('ap-3', 'A Shrine Takes Shape', 'The shrine draws a million visitors a year. Hoteliers are profiting, and some sell fake relics.', [
    C('Put the shrine under a papal delegate', { k: { authority: 2, stability: 2 }, inf: -2 }),
    C('Leave it to the diocese', { k: { treasury: 3, authority: -2 }, g: { bishops: 2 } }),
  ], { ...F, region: 'europe' }),

  // Chain 3: the persecuted bishop
  E('pb-1', 'A Bishop Arrested', 'A bishop in Asia has been detained after refusing to register his diocese with the state. His people hold vigils outside the prison.', [
    C('Negotiate for his release', { inf: -2, region: { ties: 3 } }, { id: 'pb-2a', months: 3 }),
    C('Denounce the arrest publicly', { k: { authority: 2, faith: 1 }, region: { ties: -4, freedom: -1 } }, { id: 'pb-2b', months: 3 }),
  ], { minTurn: 8, once: true, region: 'asia' }),
  E('pb-2a', 'The Price of Release', 'Officials will free the bishop if you accept a state-approved candidate for the next vacant diocese.', [
    C('Accept the compromise', { k: { unity: -3 }, g: { trad: -3 }, region: { ties: 5, freedom: 2 } }),
    C('Refuse and keep talking', { k: { authority: 1 }, region: { ties: -1 } }, { id: 'pb-3', months: 6 }),
  ], { ...F, region: 'asia' }),
  E('pb-2b', 'A Prisoner of Conscience', 'Your words have made the bishop famous. Governments abroad raise his case, and the state hardens its line.', [
    C('Name him a cardinal in prison', { k: { faith: 3, authority: 2 }, g: { youth: 2 }, region: { ties: -5, freedom: -2 } }, { id: 'pb-3', months: 6 }),
    C('Lower the temperature', { k: { authority: -2 }, region: { ties: 2 } }),
  ], { ...F, region: 'asia' }),
  E('pb-3', 'The Bishop Walks Free', 'After months of pressure the bishop is released into exile. He asks to come to Rome.', [
    C('Welcome him in St Peter’s Square', { k: { faith: 3, authority: 2 }, g: { laity: 2 }, region: { ties: -2 } }),
    C('Send him quietly to his people abroad', { k: { unity: 1 }, region: { ties: 2, strength: 2 } }),
  ], { ...F, region: 'asia' }),

  // Chain 4: the cathedral fire
  E('cf-1', 'Fire at a Great Cathedral', 'A beloved medieval cathedral is ablaze. Firefighters say the roof cannot be saved.', [
    C('Launch a worldwide restoration appeal', { k: { reach: 2, treasury: 3 }, g: { laity: 2 } }, { id: 'cf-2', months: 6 }),
    C('Ask governments to pay for it', { k: { treasury: 1 }, inf: -2 }, { id: 'cf-2', months: 8 }),
  ], { minTurn: 10, once: true, region: 'europe' }),
  E('cf-2', 'How to Rebuild', 'Architects present two designs: a faithful copy of the old roof, or a bold modern spire.', [
    C('Rebuild exactly as it was', { k: { faith: 2, treasury: -3 }, g: { trad: 4, youth: -1 } }, { id: 'cf-3', months: 9 }),
    C('Choose the modern spire', { k: { reach: 3, treasury: -3 }, g: { youth: 3, trad: -4 } }, { id: 'cf-3', months: 9 }),
  ], { ...F, region: 'europe' }),
  E('cf-3', 'The Cathedral Reopens', 'Bells ring again over the restored cathedral. Heads of state ask to attend the first Mass.', [
    C('Celebrate the Mass yourself', { k: { faith: 3, authority: 2, treasury: -2 }, g: { laity: 2 } }),
    C('Let the local archbishop preside', { k: { unity: 2 }, g: { bishops: 3 } }),
  ], { ...F, region: 'europe' }),

  // Chain 5: the youth festival
  E('yf-1', 'Bidding for a Youth Festival', 'Three cities want to host the next world youth festival: Lagos, Manila and São Paulo.', [
    C('Choose Lagos', { g: { south: 3, youth: 2 }, region: { ties: 3 }, regionId: 'africa' }, { id: 'yf-2', months: 8 }),
    C('Choose Manila', { g: { youth: 3 }, region: { ties: 3 }, regionId: 'asia' }, { id: 'yf-2', months: 8 }),
    C('Choose São Paulo', { g: { youth: 2, south: 2 }, region: { ties: 3 }, regionId: 'latam' }, { id: 'yf-2', months: 8 }),
  ], { minTurn: 5, once: true }),
  E('yf-2', 'The Festival Budget', 'Organisers warn that the festival will run €8m over budget unless security and transport are cut.', [
    C('Cover the overspend', { k: { treasury: -5, reach: 2 }, g: { youth: 3 } }, { id: 'yf-3', months: 3 }),
    C('Ask sponsors to step in', { k: { treasury: -1 }, g: { trad: -2, youth: 1 } }, { id: 'yf-3', months: 3 }),
    C('Scale the festival down', { k: { treasury: 1, reach: -2 }, g: { youth: -3 } }),
  ], F),
  E('yf-3', 'A Million Young Pilgrims', 'The closing Mass draws a million young people. The world is watching your homily.', [
    C('Preach on vocation and courage', { k: { faith: 3 }, g: { youth: 3, clergy: 2 } }),
    C('Preach on the planet and the poor', { k: { reach: 3 }, g: { youth: 4, trad: -2 } }),
  ], F),

  // Chain 6: the schism threat
  E('sc-1', 'A Traditionalist Revolt', 'A group of bishops accuses Rome of abandoning tradition and threatens to consecrate bishops of their own.', [
    C('Invite them to talks in Rome', { k: { unity: 1 }, inf: -2, g: { trad: 2 } }, { id: 'sc-2a', months: 4 }),
    C('Warn them of excommunication', { k: { authority: 2, unity: -2 }, g: { trad: -4, bishops: 1 } }, { id: 'sc-2b', months: 3 }),
  ], { minTurn: 12, once: true, maxKpi: ['unity', 70] }),
  E('sc-2a', 'Talks in Rome', 'After weeks of talks the bishops ask for one concession: wider freedom to celebrate the old Latin Mass.', [
    C('Grant it', { k: { unity: 4 }, g: { trad: 5, youth: -1, bishops: -1 } }),
    C('Offer a commission instead', { k: { unity: 1 }, g: { trad: -1 } }, { id: 'sc-2b', months: 4 }),
  ], F),
  E('sc-2b', 'Illicit Consecrations', 'Despite your warnings, four new bishops have been consecrated without Rome’s mandate.', [
    C('Declare the excommunications', { k: { authority: 3, unity: -4 }, g: { trad: -5, bishops: 2 } }),
    C('Leave the door open', { k: { authority: -3, unity: 2 }, g: { trad: 3 } }),
  ], F),

  // Standalone matters
  E('hacker-attack', 'Vatican Servers Breached', 'Hackers have stolen thousands of internal emails and are publishing them a few at a time.', [
    C('Hire specialists and tell the public', { k: { treasury: -3, authority: 1, stability: 2 } }),
    C('Say nothing and hope it passes', { k: { authority: -3 }, g: { laity: -2 } }),
  ], { minTurn: 6 }),
  E('climate-march', 'Young Catholics March', 'Catholic students are marching for the planet and ask you to bless their banners.', [
    C('Bless them in St Peter’s Square', { k: { reach: 2 }, g: { youth: 4, trad: -2 } }),
    C('Send a written message', { g: { youth: 1 } }),
  ]),
  E('nun-hospital', 'Sisters Keep a Hospital Open', 'An order of sisters is running a hospital in a war zone with no money left.', [
    C('Fund the hospital for a year', { k: { treasury: -4, faith: 2 }, g: { south: 3 }, region: { strength: 2 } }),
    C('Appeal to Catholic charities', { k: { reach: 1 }, g: { laity: 1 } }),
  ], { region: 'mideast' }),
  E('papal-film', 'A Film About Your Life', 'A famous director wants to make a film about your road to the papacy.', [
    C('Cooperate fully', { k: { reach: 3, authority: -1 }, g: { youth: 2, trad: -1 } }),
    C('Decline politely', { k: { authority: 1 } }),
  ], { minTurn: 12, once: true }),
  E('seminary-closing', 'A Seminary Down to Four', 'A historic seminary has only four students left. The rector wants to merge it with another.', [
    C('Merge it and sell the building', { k: { treasury: 5 }, g: { clergy: -2, trad: -2 } }),
    C('Keep it open as a house of prayer', { k: { faith: 1, treasury: -2 }, g: { trad: 2 } }),
  ], { region: 'namerica' }),
  E('interfaith-summit', 'An Interfaith Summit', 'Religious leaders propose a joint statement on peace in the Holy Land.', [
    C('Sign and travel to the summit', { k: { authority: 2, reach: 2 }, inf: -2, g: { trad: -1 } }),
    C('Send the Secretary of State', { k: { stability: 1 } }),
  ], { region: 'mideast', minTurn: 6 }),
  E('missing-relic', 'A Relic Stolen', 'Thieves have stolen a medieval reliquary from a small parish church.', [
    C('Offer a reward for its return', { k: { treasury: -2 }, g: { trad: 2 } }),
    C('Pray for the thieves, publicly', { k: { faith: 2 }, g: { laity: 1 } }),
  ]),
  E('liturgy-app', 'A Prayer App Request', 'Volunteers have built a free prayer app and ask for an official blessing.', [
    C('Endorse it', { k: { reach: 3 }, g: { youth: 2, trad: -1 } }),
    C('Build an official one instead', { k: { reach: 2, treasury: -3 }, inf: -1 }),
  ]),
  E('pension-gap', 'Retired Priests in Need', 'Retired priests in poorer dioceses are struggling to pay for care.', [
    C('Create a solidarity fund', { k: { treasury: -4, unity: 2 }, g: { clergy: 4 } }),
    C('Ask wealthy dioceses to help', { g: { clergy: 1, bishops: -1 } }),
  ], { minTurn: 8 }),
  E('cardinal-memoir', 'A Cardinal’s Memoir', 'A retired cardinal’s memoir criticises your choices in public.', [
    C('Answer him point by point', { k: { authority: 1, unity: -2 } }),
    C('Invite him to lunch', { k: { unity: 2 }, inf: -1 }),
  ], { minTurn: 10 }),
  E('drought-africa', 'Drought in the Sahel', 'Harvests have failed and parishes report hunger across the Sahel.', [
    C('Send emergency food aid', { k: { treasury: -4, authority: 2 }, g: { south: 4 }, region: { ties: 4 } }),
    C('Coordinate with aid agencies', { k: { reach: 1 }, inf: -1, region: { ties: 2 } }),
  ], { region: 'africa' }),
  E('sainthood-push', 'A Popular Cause for Sainthood', 'Crowds chant for a much-loved missionary to be declared a saint at once.', [
    C('Fast-track the cause', { k: { faith: 3, stability: -1 }, g: { laity: 2, clergy: -1 } }),
    C('Follow the normal process', { k: { stability: 1 }, g: { laity: -1 } }),
  ], { region: 'latam', minTurn: 6 }),
];
