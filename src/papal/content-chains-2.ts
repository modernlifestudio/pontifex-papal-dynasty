// Pontifex Build 7: five more branching chains and 52 more standalone matters, to deepen long reigns. British English.
import type { EventDef, Fx } from './types';

type Ch = EventDef['choices'][number];
const C = (label: string, fx: Fx, follow?: { id: string; months: number }): Ch => (follow ? { label, fx, follow } : { label, fx });
const E = (id: string, title: string, text: string, choices: Ch[], extra: Partial<EventDef> = {}): EventDef => ({ id, title, text, choices, ...extra });
const F = { chainOnly: true, once: true } as const;

const RAW: EventDef[] = [
  // Chain 7: the lost gospel fragment
  E('lf-1', 'A Manuscript in a Monastery Cellar', 'Monks clearing a flooded cellar have found a fragment of an early gospel text that matches no known copy. Scholars are already arguing about it.', [
    C('Send it to the Vatican Library for study', { k: { stability: 1 }, inf: -1 }, { id: 'lf-2a', months: 4 }),
    C('Let the monastery’s own scholars publish first', { g: { clergy: 2 }, k: { reach: 1 } }, { id: 'lf-2b', months: 4 }),
  ], { minTurn: 7, once: true }),
  E('lf-2a', 'The Library’s Verdict', 'The experts say the fragment is genuine and old, and that one verse reads differently from the text used at Mass today.', [
    C('Publish the findings in full', { k: { authority: 2, faith: 1 }, g: { trad: -2, clergy: 1 } }, { id: 'lf-3', months: 4 }),
    C('Publish a short, careful note', { k: { stability: 2 }, g: { trad: 1 } }),
  ], F),
  E('lf-2b', 'The Press Gets There First', 'The monastery’s announcement has been picked up by every newspaper, and the headlines promise a “lost gospel that changes everything”.', [
    C('Issue a calm statement from Rome', { k: { stability: 2, authority: 1 } }, { id: 'lf-3', months: 4 }),
    C('Say nothing until the experts finish', { k: { authority: -2 }, g: { laity: -2 } }, { id: 'lf-3', months: 4 }),
  ], F),
  E('lf-3', 'Crowds at the Exhibition', 'The fragment goes on display and queues stretch around the block. Some want it moved to a great museum abroad.', [
    C('Keep it in Rome for all pilgrims', { k: { faith: 3, treasury: 2 }, g: { laity: 2 } }),
    C('Lend it to the museum for a year', { k: { reach: 3, treasury: 3 }, g: { trad: -2 } }),
    C('Return it to the monastery', { k: { unity: 2 }, g: { clergy: 3 } }),
  ], F),

  // Chain 8: the rogue nuncio
  E('rn-1', 'A Nuncio Goes His Own Way', 'Your ambassador in a troubled capital has been giving interviews that contradict Vatican policy. The foreign minister there is delighted.', [
    C('Recall him to Rome for talks', { k: { authority: 1 }, inf: -1 }, { id: 'rn-2a', months: 3 }),
    C('Send a private warning', { k: { stability: 1 } }, { id: 'rn-2b', months: 4 }),
  ], { minTurn: 9, once: true }),
  E('rn-2a', 'The Nuncio Explains Himself', 'In Rome, the nuncio says he spoke up because local Catholics were being ignored. Several cardinals quietly agree with him.', [
    C('Send him back with clearer instructions', { k: { unity: 2, authority: 1 }, region: { ties: 2 } }, { id: 'rn-3', months: 5 }),
    C('Move him to a quiet post', { k: { authority: 2, unity: -2 }, g: { bishops: -1 } }),
  ], F),
  E('rn-2b', 'The Warning Is Ignored', 'The nuncio has made a second speech and the foreign ministry has leaked your warning to the press.', [
    C('Remove him publicly', { k: { authority: 2, stability: -1 }, g: { bishops: -2 } }, { id: 'rn-3', months: 5 }),
    C('Ask a respected cardinal to mediate', { k: { unity: 2 }, inf: -2 }, { id: 'rn-3', months: 5 }),
  ], F),
  E('rn-3', 'A New Mood in the Embassy', 'Whatever was decided, the embassy is quieter now. Local bishops tell you the relationship with the government has changed.', [
    C('Reward the bishops’ patience with a visit', { k: { reach: 2, authority: 1 }, inf: -2, region: { ties: 3 } }),
    C('Let the new ambassador settle in', { k: { stability: 2 } }),
  ], F),

  // Chain 9: a papal visit to a divided nation
  E('pv-1', 'An Invitation from a Divided Nation', 'A country emerging from civil war invites you to visit. Both sides want the photograph, and neither trusts the other.', [
    C('Accept, and ask to meet both sides', { k: { authority: 1 }, inf: -2, region: { ties: 2 } }, { id: 'pv-2', months: 5 }),
    C('Decline for now', { k: { stability: 1 }, g: { south: -2 } }),
  ], { minTurn: 10, once: true }),
  E('pv-2', 'Planning the Visit', 'Security officials want a short, secret programme. Local priests want you to walk through the worst-hit town.', [
    C('Walk through the town', { k: { faith: 3, stability: -2 }, g: { south: 3, laity: 2 } }, { id: 'pv-3a', months: 2 }),
    C('Keep to the cathedral and the presidential palace', { k: { authority: 1, stability: 2 }, g: { laity: -1 } }, { id: 'pv-3b', months: 2 }),
  ], F),
  E('pv-3a', 'A Crowd of Half a Million', 'People from both sides stand shoulder to shoulder to hear you. Your words on forgiveness are carried by every channel.', [
    C('Call for a national day of prayer', { k: { faith: 3, unity: 2 }, g: { south: 2 }, region: { ties: 4, freedom: 2 } }),
    C('Meet the leaders privately afterwards', { k: { authority: 2 }, inf: -2, region: { ties: 3 } }),
  ], F),
  E('pv-3b', 'Criticism at Home and Abroad', 'Commentators say the visit helped the government more than the people. A bishop in the capital writes to you in private.', [
    C('Make a second, smaller visit to the countryside', { k: { faith: 2, treasury: -3 }, g: { south: 2 }, region: { ties: 2 } }),
    C('Defend the programme in an interview', { k: { authority: -1, stability: 1 } }),
  ], F),

  // Chain 10: the abbey for sale
  E('ab-1', 'An Ancient Abbey Faces Closure', 'The last twelve monks of a thousand-year-old abbey can no longer afford repairs. A hotel group has made an offer.', [
    C('Send money to keep it open', { k: { treasury: -4, faith: 2 }, g: { trad: 3 } }, { id: 'ab-2a', months: 5 }),
    C('Allow the sale with conditions', { k: { treasury: 3 }, g: { trad: -2 } }, { id: 'ab-2b', months: 4 }),
  ], { minTurn: 8, once: true, region: 'europe' }),
  E('ab-2a', 'Novices Arrive', 'News of the rescue has brought eight young men to the abbey gate. The monks are cheerful, but the roof still leaks.', [
    C('Fund a proper restoration', { k: { treasury: -4, faith: 2, reach: 1 }, g: { youth: 2 } }, { id: 'ab-3', months: 8 }),
    C('Ask the community to raise the money itself', { k: { unity: 1 }, g: { clergy: 1 } }, { id: 'ab-3', months: 8 }),
  ], { ...F, region: 'europe' }),
  E('ab-2b', 'The Hotel Plans Appear', 'The plans include a spa in the old cloister. Local people are furious and a petition has reached Rome.', [
    C('Block the spa and buy back the cloister', { k: { treasury: -4, authority: 2 }, g: { laity: 3 } }, { id: 'ab-3', months: 8 }),
    C('Let the sale go ahead', { k: { treasury: 2, authority: -2 }, g: { laity: -3, trad: -2 } }),
  ], { ...F, region: 'europe' }),
  E('ab-3', 'The Abbey’s Anniversary', 'The abbey marks its thousandth year. Visitors, scholars and a television crew are all expected.', [
    C('Celebrate the Mass yourself', { k: { faith: 3, reach: 2 }, g: { laity: 2 } }),
    C('Send the Cardinal Secretary of State', { k: { stability: 2 } }),
  ], { ...F, region: 'europe' }),

  // Chain 11: the refugee crisis
  E('rf-1', 'Thousands at the Border', 'A neighbouring war has pushed thousands of families to a border crossing. Local bishops ask what Rome will do.', [
    C('Open Vatican property to refugees', { k: { treasury: -5, authority: 2 }, g: { laity: 2, south: 3 } }, { id: 'rf-2a', months: 3 }),
    C('Launch an international appeal', { k: { reach: 2, treasury: -1 }, g: { south: 1 } }, { id: 'rf-2b', months: 3 }),
  ], { minTurn: 8, once: true }),
  E('rf-2a', 'Neighbours Object', 'Residents near the shelters say the refugees are straining local services. Some parish councils have written to complain.', [
    C('Meet the residents in person', { k: { unity: 2, stability: 1 }, inf: -2 }, { id: 'rf-3', months: 5 }),
    C('Pay for extra local services', { k: { treasury: -4, stability: 2 }, g: { laity: 2 } }, { id: 'rf-3', months: 5 }),
  ], F),
  E('rf-2b', 'Donations Pour In', 'The appeal has raised far more than expected, but aid agencies disagree about who should spend it.', [
    C('Give the money to a single coordinating body', { k: { treasury: 3, authority: 1 }, g: { bishops: -1 } }, { id: 'rf-3', months: 5 }),
    C('Split it between dioceses on the border', { k: { treasury: 1, unity: 2 }, g: { bishops: 2 } }, { id: 'rf-3', months: 5 }),
  ], F),
  E('rf-3', 'A Year Later', 'Many families have settled and found work. A group of children from the camp asks to sing at your Easter Mass.', [
    C('Welcome them to the Easter liturgy', { k: { faith: 3, authority: 1 }, g: { laity: 2, youth: 2 } }),
    C('Visit the camp yourself', { k: { reach: 2, faith: 2, treasury: -2 }, g: { south: 3 } }),
  ], F),

  // Standalone matters
  E('schools-closing', 'Catholic Schools Face Closure', 'Falling rolls and rising costs mean a diocese plans to close eleven Catholic schools.', [
    C('Fund a rescue plan for the smallest', { k: { treasury: -4, faith: 1 }, g: { laity: 3, youth: 2 } }),
    C('Support the merger plan', { k: { treasury: 3 }, g: { laity: -3 } }),
  ], { minTurn: 6, region: 'namerica' }),
  E('monastery-brewery', 'A Monastery Beer Goes Global', 'The monks of a small abbey have sold their ale to a supermarket chain. The order is thrilled, and some bishops are uneasy.', [
    C('Bless the venture', { k: { treasury: 4 }, g: { trad: -1, clergy: 1 } }),
    C('Ask them to keep it small and local', { k: { faith: 1 }, g: { trad: 2 } }),
  ]),
  E('bishop-retires', 'A Bishop Asks to Retire Early', 'A well-loved bishop says he is tired and wants to spend his last years in prayer. His diocese has no obvious successor.', [
    C('Accept and name a younger man', { k: { stability: 1 }, g: { youth: 2, bishops: -1 } }),
    C('Ask him to stay two more years', { k: { unity: 2 }, g: { bishops: 2 } }),
  ], { minTurn: 8 }),
  E('pilgrim-walk', 'The Pilgrim Roads Revive', 'More young people than ever are walking the old pilgrim roads to Rome and Santiago. Hostels are full.', [
    C('Join a stage of the walk', { k: { reach: 2, faith: 2 }, g: { youth: 3 }, inf: -1 }),
    C('Fund new hostels along the way', { k: { treasury: -3, faith: 2 }, g: { youth: 2, laity: 1 } }),
  ], { region: 'europe' }),
  E('choir-tour', 'The Sistine Choir on Tour', 'A promoter offers a world tour for the choir, with an album and a documentary.', [
    C('Approve the tour', { k: { treasury: 5, reach: 2 }, g: { trad: -1 } }),
    C('Keep the choir for the liturgy', { k: { faith: 1 }, g: { trad: 2 } }),
  ]),
  E('library-digital', 'Digitising the Vatican Library', 'A technology company offers to scan a million manuscripts for free, in return for exclusive access for ten years.', [
    C('Accept with limits on the exclusivity', { k: { reach: 2, treasury: 2 }, g: { clergy: 1 } }),
    C('Refuse and seek public funding', { k: { authority: 1, treasury: -2 } }),
  ], { minTurn: 10 }),
  E('exorcist-demand', 'Calls for More Exorcists', 'Bishops report a surge in requests for exorcists. Some of the requests look like mental illness.', [
    C('Train priests alongside doctors', { k: { stability: 2, treasury: -2 }, g: { clergy: 2 } }),
    C('Leave it to local bishops', { k: { unity: -1 }, g: { trad: 1 } }),
  ]),
  E('gap-year', 'Gap-Year Missionaries', 'Hundreds of young volunteers want a year of service with the missions. The orders are not sure they can host them.', [
    C('Create a gap-year programme', { k: { reach: 3, treasury: -3 }, g: { youth: 4 } }),
    C('Direct them to existing orders', { k: { reach: 1 }, g: { youth: 1, clergy: 1 } }),
  ], { minTurn: 8 }),
  E('eucharistic-congress', 'A Eucharistic Congress Bid', 'Two cities want to host the next Eucharistic Congress. One is wealthy and secular, the other poor and devout.', [
    C('Choose the poor, devout city', { k: { faith: 3, treasury: -4 }, g: { south: 3, laity: 1 } }),
    C('Choose the wealthy city', { k: { treasury: 4, faith: 1 }, g: { south: -2 } }),
  ], { minTurn: 12 }),
  E('queues-peters', 'Queues at St Peter’s', 'Tourists are queuing for hours in the sun. A private firm offers to run a paid fast lane.', [
    C('Allow a small paid fast lane', { k: { treasury: 5, authority: -1 }, g: { laity: -2 } }),
    C('Hire more guides and keep it free', { k: { treasury: -2, authority: 1 }, g: { laity: 2 } }),
  ]),
  E('tabloid-rumour', 'A Tabloid Rumour', 'A newspaper claims you plan to sell part of the Vatican art collection. It is not true, but it is spreading.', [
    C('Deny it firmly and at once', { k: { authority: 1, stability: 1 } }),
    C('Use the story to launch a public art fund', { k: { treasury: 3, reach: 1 }, inf: -1 }),
  ]),
  E('parish-roof', 'A Leaking Parish Roof', 'A poor parish has been collecting buckets of rain at every Mass for three winters. The priest writes to you directly.', [
    C('Send the money for the roof', { k: { treasury: -2, faith: 1 }, g: { laity: 2, south: 1 } }),
    C('Ask the diocese to fund it', { g: { bishops: -1 } }),
  ]),
  E('patriarch-calls', 'The Patriarch Calls', 'The leader of an Orthodox church asks to meet you halfway, at a monastery on neutral ground.', [
    C('Travel to meet him', { k: { unity: 2, authority: 1 }, inf: -2, g: { trad: -1 } }),
    C('Invite him to Rome', { k: { reach: 2 }, g: { trad: -1 } }),
  ], { minTurn: 12 }),
  E('anglican-clergy', 'Anglican Clergy Seek Union', 'A group of Anglican clergy and their congregations ask to be received into full communion.', [
    C('Welcome them with a special structure', { k: { reach: 3, unity: -1 }, g: { trad: 2, clergy: 2 } }),
    C('Receive them one by one', { k: { stability: 1 }, g: { clergy: 1 } }),
  ], { minTurn: 14 }),
  E('peace-talks', 'An Offer to Host Peace Talks', 'Two rival states ask the Vatican to host talks. Neither expects success, and both want to be seen trying.', [
    C('Host them in the Apostolic Palace', { k: { authority: 3, treasury: -3 }, inf: -2 }),
    C('Offer a neutral venue elsewhere', { k: { stability: 1, reach: 1 } }),
  ], { region: 'mideast', minTurn: 10 }),
  E('rescue-boat', 'A Rescue Boat Asks for a Blessing', 'The crew of a charity vessel that saves migrants at sea have sent word that they would like your blessing.', [
    C('Bless the ship and the crew', { k: { faith: 2, authority: 1 }, g: { laity: 1, trad: -2, south: 2 } }),
    C('Send a quiet letter of thanks', { k: { stability: 1 } }),
  ]),
  E('seminarians-abroad', 'Seminarians Studying Abroad', 'Several dioceses send their students to Rome and never see them again. Local bishops complain of a brain drain.', [
    C('Set up regional seminaries', { k: { treasury: -4, unity: 1 }, g: { bishops: 3, south: 2 } }),
    C('Keep Rome as the centre of formation', { k: { authority: 1 }, g: { bishops: -2 } }),
  ], { minTurn: 8 }),
  E('missal-dispute', 'A Dispute over the Missal', 'A group of priests refuses to use a new translation of the Mass, saying it is too stiff to be prayed.', [
    C('Invite them to propose changes', { k: { unity: 2 }, g: { clergy: 2, trad: -1 } }),
    C('Hold firm on the approved text', { k: { authority: 2, unity: -2 }, g: { clergy: -2, trad: 1 } }),
  ], { minTurn: 9 }),
  E('university-trouble', 'A Catholic University in Trouble', 'A famous Catholic university is deep in debt, and its board is divided over what to cut.', [
    C('Offer an emergency loan', { k: { treasury: -5, authority: 1 }, g: { youth: 1, clergy: 1 } }),
    C('Ask the board to merge faculties', { k: { stability: 1 }, g: { clergy: -1 } }),
  ], { minTurn: 12 }),
  E('convent-fortune', 'A Fortune for a Convent', 'A developer offers a fortune for a convent that has stood empty for years. The last three sisters are undecided.', [
    C('Let them sell and fund a mission', { k: { treasury: 5, reach: 1 }, g: { trad: -2 } }),
    C('Help them turn it into a refuge', { k: { treasury: -2, faith: 2 }, g: { laity: 2 } }),
  ], { region: 'europe' }),
  E('relic-tour', 'Relics on the Road', 'The relics of a popular saint could tour the world’s cathedrals. Pilgrims would gather, and so would risk.', [
    C('Approve a short tour', { k: { faith: 3, treasury: -2, stability: -1 }, g: { laity: 2 } }),
    C('Keep the relics where they are', { k: { stability: 1 }, g: { trad: 1 } }),
  ]),
  E('tv-interview', 'A Television Interview Request', 'A leading broadcaster asks for an hour with you, live, with no questions agreed in advance.', [
    C('Accept the live interview', { k: { reach: 3, authority: -1 }, g: { youth: 2, trad: -1 } }),
    C('Offer a recorded and edited programme', { k: { reach: 1, stability: 1 } }),
  ], { minTurn: 8 }),
  E('cardinal-ill', 'A Cardinal Falls Ill', 'A senior cardinal has collapsed in the Curia and may not return to work. His department is without a head.', [
    C('Visit him and name a deputy', { k: { unity: 2, stability: 1 }, inf: -1 }),
    C('Wait for his recovery', { k: { stability: -1 }, g: { bishops: -1 } }),
  ]),
  E('gardens-open', 'The Gardens Open to Visitors', 'Tourist guides suggest opening more of the Vatican Gardens to ticketed visitors, at the cost of your privacy.', [
    C('Open them on weekdays', { k: { treasury: 4, reach: 1 } }),
    C('Keep them private', { k: { stability: 1 }, g: { trad: 1 } }),
  ]),
  E('world-cup-chaplains', 'Chaplains for the World Cup', 'A sports federation invites Catholic chaplains to serve at the next World Cup. It is a rare chance to reach millions.', [
    C('Send a team of young priests', { k: { reach: 3, treasury: -2 }, g: { youth: 3 } }),
    C('Send a short message instead', { k: { reach: 1 } }),
  ], { minTurn: 10 }),
  E('new-translation', 'A New Bible Translation Completed', 'Scholars have finished a new translation of the Bible into a language spoken by ten million people.', [
    C('Present the first copy yourself', { k: { reach: 3, faith: 2 }, g: { south: 3 }, inf: -2 }),
    C('Send it with a papal letter', { k: { reach: 2 }, g: { south: 1 } }),
  ], { region: 'africa' }),
  E('altar-server-shortage', 'Altar Servers Are Scarce', 'Many parishes cannot find enough altar servers. Some ask whether the rules could be widened.', [
    C('Allow parishes to widen the rota', { k: { faith: 1 }, g: { youth: 2, trad: -2 } }),
    C('Run a national recruitment drive', { k: { faith: 1, treasury: -2 }, g: { youth: 2, clergy: 1 } }),
  ]),
  E('deacons-call', 'Calls for More Permanent Deacons', 'Bishops in several countries say permanent deacons could fill gaps left by the shortage of priests.', [
    C('Expand the diaconate', { k: { faith: 2, unity: -1 }, g: { clergy: -1, laity: 2 } }),
    C('Keep numbers as they are', { k: { unity: 1 }, g: { trad: 1 } }),
  ], { minTurn: 12 }),
  E('charity-scam', 'A Fake Charity Uses Your Name', 'A website is collecting donations in your name for a charity that does not exist.', [
    C('Warn the public and report it', { k: { authority: 2, stability: 1 }, g: { laity: 1 } }),
    C('Quietly ask the police to act', { k: { authority: -1 } }),
  ], { minTurn: 6 }),
  E('apennines-quake', 'Quake in the Apennines', 'A strong earthquake has hit hill villages an hour from Rome. Churches are down and people are sleeping in cars.', [
    C('Open the Vatican to the homeless', { k: { treasury: -6, authority: 3, faith: 2 }, g: { laity: 3 } }),
    C('Send aid workers and a message of prayer', { k: { treasury: -2, authority: 1 } }),
  ], { region: 'europe' }),
  E('online-pilgrimage', 'An Online Pilgrimage Platform', 'A developer has built a way to “walk” a virtual pilgrimage to Rome and light a candle. Millions have tried it.', [
    C('Give it your blessing', { k: { reach: 3 }, g: { youth: 2, trad: -1 } }),
    C('Warn that it is no replacement for prayer', { k: { faith: 1 }, g: { trad: 2, youth: -1 } }),
  ], { minTurn: 12 }),
  E('confession-marathon', 'A Lent Confession Marathon', 'A cathedral plans a twenty-four hour confession marathon. Priests from three countries have offered to help.', [
    C('Join as a confessor yourself', { k: { faith: 4, stability: -1 }, g: { laity: 3 }, inf: -1 }),
    C('Praise it in your Lent message', { k: { faith: 2 } }),
  ]),
  E('curia-salaries', 'Curia Salaries Under Review', 'An audit finds that some lay employees of the Vatican have been paid below the living wage in Rome.', [
    C('Raise wages across the board', { k: { treasury: -5, unity: 2, stability: 2 }, g: { laity: 2 } }),
    C('Raise them for the lowest paid only', { k: { treasury: -2, unity: 1 } }),
  ], { minTurn: 8 }),
  E('art-loan', 'A Museum Asks to Borrow a Masterpiece', 'A famous gallery asks for a long loan of a masterpiece from the Vatican Museums, and offers a large fee.', [
    C('Agree to a one-year loan', { k: { treasury: 5, reach: 1 }, g: { trad: -1 } }),
    C('Decline politely', { k: { authority: 1 } }),
  ]),
  E('life-march', 'A Great March for Life', 'A huge march for the protection of human life is planned in a major capital. Organisers hope you will send a message.', [
    C('Send a strong message of support', { k: { faith: 2, authority: 1 }, g: { trad: 3, youth: -1 } }),
    C('Send a balanced message on all human life', { k: { unity: 2 }, g: { trad: 1, laity: 1 } }),
  ]),
  E('prison-holy-thursday', 'Holy Thursday in a Prison', 'A prison chaplain invites you to wash the feet of twelve inmates on Holy Thursday.', [
    C('Accept the invitation', { k: { faith: 3, authority: 1 }, g: { laity: 2, trad: -2 } }),
    C('Send a bishop in your place', { k: { stability: 1 } }),
  ]),
  E('colonnade-showers', 'Showers under the Colonnade', 'Volunteers want to build showers and a barber’s for homeless people beside St Peter’s Square.', [
    C('Fund the project', { k: { treasury: -3, faith: 2, authority: 1 }, g: { laity: 3 } }),
    C('Ask the city to provide them', { k: { stability: 1 }, g: { laity: -1 } }),
  ], { minTurn: 6 }),
  E('translator-error', 'A Homily Is Mistranslated', 'A translation error has made your homily sound like an attack on a national government. Crowds have gathered outside an embassy.', [
    C('Publish a clear correction at once', { k: { stability: 2, authority: 1 } }),
    C('Let the nuncio explain', { k: { stability: 1 }, inf: -1 }),
  ]),
  E('priests-protest', 'Priests Threaten Action', 'Parish priests in a poor country say they have not been paid for four months and may close their churches.', [
    C('Send emergency stipends', { k: { treasury: -4, faith: 1 }, g: { clergy: 4 } }),
    C('Ask the bishops to find the money', { g: { clergy: -2, bishops: -1 } }),
  ], { region: 'latam' }),
  E('theology-chair', 'A Chair of Theology Is Offered', 'A secular university offers to endow a chair of theology and invites a Vatican nominee.', [
    C('Nominate a respected scholar', { k: { reach: 2, authority: 1 }, g: { clergy: 1 } }),
    C('Decline to avoid interference', { k: { stability: 1 }, g: { trad: 1 } }),
  ], { minTurn: 10 }),
  E('film-prize', 'A Film Prize from the Vatican', 'Film critics suggest an annual Vatican prize for films that explore faith and hope.', [
    C('Create the prize', { k: { reach: 3, treasury: -2 }, g: { youth: 2 } }),
    C('Leave films to the critics', { k: { stability: 1 } }),
  ], { minTurn: 12 }),
  E('synod-seats', 'Who Sits at the Synod?', 'Planning for the next synod has stalled on one question: should lay people have a vote?', [
    C('Give a vote to selected lay delegates', { k: { unity: -1, reach: 2 }, g: { laity: 4, youth: 2, trad: -3 } }),
    C('Keep the vote to bishops', { k: { unity: 1, authority: 1 }, g: { bishops: 2, laity: -2 } }),
  ], { minTurn: 14 }),
  E('holy-year-hotels', 'Hotels Raise Prices before the Holy Year', 'Roman hotels have doubled their prices for the coming Holy Year, and pilgrim groups are asking for help.', [
    C('Open church-run hostels', { k: { treasury: -4, faith: 2 }, g: { laity: 3 } }),
    C('Negotiate with the hotels', { k: { stability: 1, treasury: 1 }, inf: -2 }),
  ], { minTurn: 14 }),
  E('doctors-advice', 'Doctors Advise Rest', 'Your physician says you have been working too hard and recommends a month of rest.', [
    C('Take a week and keep the rest of the schedule', { k: { stability: 1 }, inf: -1 }),
    C('Rest for a month', { k: { stability: 2, authority: -1 }, inf: 2 }),
  ], { minTurn: 12 }),
  E('shared-hymn', 'A Hymn Shared with Lutherans', 'A Lutheran choir and a Catholic choir have written a hymn together. They ask you to introduce it at an ecumenical service.', [
    C('Introduce it at the service', { k: { unity: 2, reach: 1 }, g: { trad: -2, youth: 1 } }),
    C('Send a letter of congratulation', { k: { stability: 1 } }),
  ], { minTurn: 8 }),
  E('mission-radio', 'Radio for the Remote Missions', 'A mission order says a handful of solar-powered radio stations would reach villages that no priest visits.', [
    C('Fund twenty stations', { k: { reach: 3, treasury: -3 }, g: { south: 3 } }),
    C('Fund five as a trial', { k: { reach: 1, treasury: -1 }, g: { south: 1 } }),
  ], { region: 'africa' }),
  E('archive-opening', 'Researchers Ask for the Archives', 'Historians ask you to open a century of papal archives to researchers a few years earlier than planned.', [
    C('Open them now', { k: { authority: 2, stability: -2 }, g: { laity: 2, trad: -1 } }),
    C('Follow the existing timetable', { k: { stability: 1 }, g: { laity: -1 } }),
  ], { minTurn: 14 }),
  E('curia-coffee', 'A Coffee Bar in the Curia', 'A young monsignor proposes a staff cafe where departments can meet. Others fear gossip.', [
    C('Open the cafe', { k: { unity: 2, treasury: -1 }, g: { clergy: 1 } }),
    C('Keep departments apart', { k: { stability: 1 } }),
  ]),
  E('rising-seas', 'A Church Threatened by Rising Seas', 'A parish on a low island has asked for help moving its church before the next storm season.', [
    C('Fund the move', { k: { treasury: -4, reach: 1, faith: 1 }, g: { south: 3 } }),
    C('Help the parish raise funds itself', { k: { reach: 1 }, g: { south: 1 } }),
  ], { region: 'asia' }),
  E('pastoral-letter', 'A Pastoral Letter on Work', 'Union leaders ask for a papal letter on fair pay and rest days. Employers warn against getting involved.', [
    C('Write the letter', { k: { authority: 2, faith: 1 }, g: { laity: 3, bishops: -1 } }),
    C('Speak on the subject in an audience', { k: { reach: 1, stability: 1 } }),
  ], { minTurn: 10 }),
  E('youth-cafes', 'Parish Cafes for Young Adults', 'A city parish has turned its hall into a cafe for young adults, with prayer at the end of the evening.', [
    C('Encourage other parishes to copy it', { k: { faith: 2, reach: 2 }, g: { youth: 3 } }),
    C('Praise it and leave it local', { k: { faith: 1 }, g: { youth: 1 } }),
  ]),
  E('feast-day-strike', 'A Feast Day Under Threat', 'A government wants to remove a Catholic feast from the public holiday calendar.', [
    C('Protest through diplomatic channels', { k: { authority: 1, stability: -1 }, region: { ties: -1 } }),
    C('Ask local bishops to lead the response', { k: { unity: 1 }, g: { bishops: 2 } }),
  ], { minTurn: 8 }),
];

/** Build 7 tuning: new matters are slightly harder than the Build 6 set, so a bigger pool keeps the measured balance targets. */
const POS = 0.8, NEG = 1.3;
const tune = (fx: Fx): Fx => { const o: Fx = { ...fx }; const sc = (m?: Record<string, number>) => { if (!m) return m; const r: Record<string, number> = {}; for (const [k, v] of Object.entries(m)) r[k] = Math.round(v * (v > 0 ? POS : NEG) * 10) / 10 || (v > 0 ? 0.5 : -0.5); return r; };
  if (fx.k) o.k = sc(fx.k) as Fx['k']; if (fx.g) o.g = sc(fx.g) as Fx['g']; return o; };
export const CHAIN_EVENTS_2: EventDef[] = RAW.map((e) => ({ ...e, choices: e.choices.map((c) => ({ ...c, fx: tune(c.fx) })) }));
