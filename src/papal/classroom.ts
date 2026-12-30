// Pontifex 1.5.1 Classroom mode: short, structured scenarios on Church history and governance
// for teachers and catechists. Pure logic and content, so it can be tested without React Native.
// Teaching notes are in our own words, with one short quotation and its source for each decision.

export const CLASSROOM_KEY = 'pontifex.classroom.v1';

export interface ClassroomSource { label: string; url: string }

export const SOURCES = {
  ccc880: { label: 'Catechism of the Catholic Church, 880–882', url: 'https://www.vatican.va/archive/ENG0015/__P2A.HTM' },
  ccc883: { label: 'Catechism of the Catholic Church, 883–885', url: 'https://www.vatican.va/archive/ENG0015/__P2A.HTM' },
  ccc886: { label: 'Catechism of the Catholic Church, 886–887', url: 'https://www.vatican.va/archive/ENG0015/__P2A.HTM' },
  cic331: { label: 'Code of Canon Law, canons 331–333', url: 'https://www.vatican.va/archive/cod-iuris-canonici/eng/documents/cic_lib2-cann330-367_en.html' },
  cic342: { label: 'Code of Canon Law, canons 342–343 and 349', url: 'https://www.vatican.va/archive/cod-iuris-canonici/eng/documents/cic_lib2-cann330-367_en.html' },
  udg: { label: 'Universi Dominici Gregis (1996)', url: 'https://www.vatican.va/content/john-paul-ii/en/apost_constitutions/documents/hf_jp-ii_apc_22021996_universi-dominici-gregis.html' },
  lg22: { label: 'Lumen Gentium, 22–23', url: 'https://www.vatican.va/archive/hist_councils/ii_vatican_council/documents/vat-ii_const_19641121_lumen-gentium_en.html' },
  cd38: { label: 'Christus Dominus, 38', url: 'https://www.vatican.va/archive/hist_councils/ii_vatican_council/documents/vat-ii_decree_19651028_christus-dominus_en.html' },
  na2: { label: 'Nostra Aetate, 2', url: 'https://www.vatican.va/archive/hist_councils/ii_vatican_council/documents/vat-ii_decl_19651028_nostra-aetate_en.html' },
  ur4: { label: 'Unitatis Redintegratio, 4', url: 'https://www.vatican.va/archive/hist_councils/ii_vatican_council/documents/vat-ii_decree_19641121_unitatis-redintegratio_en.html' },
  uus95: { label: 'Ut Unum Sint, 95', url: 'https://www.vatican.va/content/john-paul-ii/en/encyclicals/documents/hf_jp-ii_enc_25051995_ut-unum-sint.html' },
  pe8: { label: 'Praedicate Evangelium, 8', url: 'https://www.vatican.va/content/francesco/en/apost_constitutions/documents/20220319-costituzione-ap-praedicate-evangelium.html' },
  ec1: { label: 'Episcopalis Communio, 1–4', url: 'https://www.vatican.va/content/francesco/en/apost_constitutions/documents/papa-francesco_costituzione-ap_20180915_episcopalis-communio.html' },
  cbcew: { label: 'Catholic Bishops\' Conference of England and Wales, Bishops\' Conference – Synodal Process (2021)', url: 'https://www.cbcew.org.uk/bishops-conference-synodal-process/' },
} as const satisfies Record<string, ClassroomSource>;
export type SourceId = keyof typeof SOURCES;

export interface ClassroomChoice {
  id: string;
  label: string;
  /** What follows from this choice, shown after the class decides. */
  outcome: string;
  /** True for the choice that best matches the Church's teaching or history. */
  sound: boolean;
}
export interface ClassroomDecision {
  id: string;
  title: string;
  situation: string;
  choices: ClassroomChoice[];
  prompts: string[];
  teaching: string;
  quote: string;
  source: SourceId;
  /** Further sources the teaching note draws on. */
  alsoSources?: SourceId[];
}
export interface ClassroomScenario {
  id: string;
  title: string;
  era: string;
  topic: 'Church history' | 'Church governance';
  summary: string;
  decisions: ClassroomDecision[];
}

const C = (id: string, label: string, outcome: string, sound = false): ClassroomChoice => ({ id, label, outcome, sound });

export const SCENARIOS: ClassroomScenario[] = [
  {
    id: 'peter', title: 'Peter and the unity of the Church', era: 'From the Gospels to today', topic: 'Church governance',
    summary: 'Why the Bishop of Rome, the Pope, has a special role, and how he serves the unity of the bishops and the faithful.',
    decisions: [
      {
        id: 'peter-1', title: 'The rock and the keys',
        situation: 'In the Gospel, Jesus gives Simon a new name, Peter, which means "rock", and promises him the keys of the kingdom of heaven. Your class is asked: what did Jesus give Peter?',
        choices: [
          C('a', 'A special office of shepherding and holding the Church together', 'The class reads this as a real responsibility given to Peter, which his successors continue.', true),
          C('b', 'Only a new name, with no special role', 'The class treats the new name as a courtesy title. The promise of the keys is left unexplained.'),
          C('c', 'Power to rule like an earthly king', 'The class pictures Peter as a worldly ruler. The Church understands his office as service, not domination.'),
        ],
        prompts: ['Why might Jesus have chosen the image of a rock and of keys?', 'How is being a shepherd different from being a king?'],
        teaching: 'Jesus made Peter the rock of his Church, gave him the keys and made him shepherd of the whole flock. This pastoral office belongs to the foundation of the Church and is continued by the bishops under the primacy of the Pope.',
        quote: 'The Lord made Simon alone, whom he named Peter, the "rock" of his Church.',
        source: 'ccc880',
      },
      {
        id: 'peter-2', title: 'The Bishop of Rome',
        situation: 'A visitor asks your class why the Bishop of Rome is called the Pope and why Catholics look to him for unity.',
        choices: [
          C('a', 'Because he is the successor of Peter and the visible source of unity', 'The class explains the link between Peter, Rome and the unity of the whole Church.', true),
          C('b', 'Because Rome was the largest city, so its bishop was the richest', 'The class gives a political reason. The Church bases the Pope\'s role on the office given to Peter.'),
          C('c', 'Because each country elects its own Pope', 'The class imagines many Popes. There is one Bishop of Rome, who serves the unity of the whole Church.'),
        ],
        prompts: ['What does "visible source and foundation of unity" mean in practice?', 'Can you think of a time when unity in a group needed someone to hold it together?'],
        teaching: 'The Pope is the Bishop of Rome and the successor of Peter. As Vicar of Christ and pastor of the whole Church, he has full, supreme and universal power, which he can always exercise freely.',
        quote: 'is the perpetual and visible source and foundation of the unity both of the bishops and of the whole company of the faithful.',
        source: 'ccc880',
      },
      {
        id: 'peter-3', title: 'A pope resigns',
        situation: 'In 2013 Pope Benedict XVI resigned. A pupil asks whether anyone had to approve his resignation for it to be valid.',
        choices: [
          C('a', 'No. It must be made freely and clearly shown, but no one needs to accept it', 'The class learns that a Pope\'s resignation depends on his own free decision.', true),
          C('b', 'Yes. The cardinals must vote to accept it', 'The class adds a condition that Church law does not require.'),
          C('c', 'Yes. The governments of the world must agree', 'The class gives civil governments a role in Church governance that they do not have.'),
        ],
        prompts: ['Why might the law insist that a resignation is made freely?', 'What happens next when the papacy becomes vacant?'],
        teaching: 'Church law says that if the Roman Pontiff resigns, the resignation must be made freely and properly manifested to be valid, but it does not need to be accepted by anyone. The cardinals then prepare to elect his successor.',
        quote: 'it is required for validity that the resignation is made freely and properly manifested but not that it is accepted by anyone.',
        source: 'cic331',
      },
    ],
  },
  {
    id: 'conclave', title: 'Choosing a Pope: the conclave', era: 'Rules set in 1996', topic: 'Church governance',
    summary: 'How the cardinals elect a new Pope after the papacy becomes vacant, and why the rules are so careful.',
    decisions: [
      {
        id: 'conclave-1', title: 'Who votes?',
        situation: 'The papacy is vacant and the cardinals gather in Rome. Some cardinals are over eighty. Your class must decide who may vote in the conclave.',
        choices: [
          C('a', 'Cardinals who had not yet turned eighty when the papacy became vacant', 'The class follows the rule: cardinals who reached eighty before the vacancy do not vote.', true),
          C('b', 'Every cardinal, of any age', 'The class includes cardinals over eighty, who by the rules do not take part in the election.'),
          C('c', 'All the bishops of the world', 'The class widens the vote beyond the cardinals, who are charged with electing the Pope.'),
        ],
        prompts: ['Why do you think an age limit was set for electors?', 'How could older cardinals still support the election?'],
        teaching: 'The cardinals form a special college that provides for the election of the Pope. Cardinals who celebrate their eightieth birthday before the day the Apostolic See becomes vacant do not take part in the election, though they may join the preparatory meetings and lead the faithful in prayer.',
        quote: 'those Cardinals who celebrate their eightieth birthday before the day when the Apostolic See becomes vacant do not take part in the election.',
        source: 'udg',
      },
      {
        id: 'conclave-2', title: 'How the vote is cast',
        situation: 'The cardinals enter the Sistine Chapel. The class is asked how each elector should make his choice known.',
        choices: [
          C('a', 'By secret ballot', 'The class chooses the only form of voting the rules allow, which protects each elector\'s freedom.', true),
          C('b', 'By shouting a name aloud together', 'Election by acclamation is no longer allowed.'),
          C('c', 'By asking a small group to choose for everyone', 'Election by a committee chosen by the others is no longer allowed.'),
        ],
        prompts: ['Why is secrecy important when choosing a Pope?', 'What might go wrong if votes were public?'],
        teaching: 'The election takes place in the Sistine Chapel, and the only way the electors may vote is by secret ballot. The strictest secrecy is kept about everything that concerns the election.',
        quote: 'the only form by which the electors can manifest their vote in the election of the Roman Pontiff is by secret ballot',
        source: 'udg',
      },
      {
        id: 'conclave-3', title: 'How many votes are needed?',
        situation: 'The votes are counted. One cardinal has more votes than anyone else, but not a large majority. Has a Pope been elected?',
        choices: [
          C('a', 'Only if he has at least two thirds of the votes', 'The class applies the rule for a valid election.', true),
          C('b', 'Yes, if he has more votes than anyone else', 'The class accepts a simple lead, which is not enough for a valid election.'),
          C('c', 'Only if every cardinal votes for him', 'The class requires unanimity, which the rules do not ask for.'),
        ],
        prompts: ['Why might the Church ask for a large majority rather than a simple one?', 'What does the white smoke tell the people waiting outside?'],
        teaching: 'For a valid election at least two thirds of the votes are required, counted from the total number of electors present and voting. If no one reaches this, the cardinals vote again.',
        quote: 'for the valid election of the Roman Pontiff at least two thirds of the votes are required',
        source: 'udg',
      },
    ],
  },
  {
    id: 'council', title: 'Bishops together: councils and synods', era: 'From the early Church to the Second Vatican Council', topic: 'Church history',
    summary: 'How the bishops, united with the Pope, have met through history to settle important questions, and how the Synod of Bishops helps the Pope today.',
    decisions: [
      {
        id: 'council-1', title: 'An ecumenical council',
        situation: 'In 1962 bishops from all over the world came to Rome for the Second Vatican Council. Your class asks what makes such a council different from other meetings.',
        choices: [
          C('a', 'The bishops of the whole Church gather, united with the Pope', 'The class identifies an ecumenical council as the bishops acting together with the Pope.', true),
          C('b', 'The bishops of one country meet on their own', 'That describes a local or national meeting, not an ecumenical council.'),
          C('c', 'Rulers of nations decide Church teaching', 'The class gives civil rulers authority over Church teaching, which they do not have.'),
        ],
        prompts: ['Why is it valuable for bishops from every part of the world to meet?', 'What questions might a council need to discuss?'],
        teaching: 'The college of bishops exercises its power over the universal Church in a solemn way in an ecumenical council. Councils held through the centuries show the collegial character of the bishops.',
        quote: 'The college of bishops exercises power over the universal Church in a solemn manner in an ecumenical council.',
        source: 'ccc883',
      },
      {
        id: 'council-2', title: 'The Pope and the council',
        situation: 'A council has finished its work and written its documents. The class is asked whether the council\'s decisions stand on their own.',
        choices: [
          C('a', 'No. A council must be confirmed or at least recognised by the Pope', 'The class keeps the council united with Peter\'s successor.', true),
          C('b', 'Yes. The council is above the Pope', 'The class separates the bishops from their head.'),
          C('c', 'Yes, once the documents are printed', 'The class treats publication as approval.'),
        ],
        prompts: ['Why does the Church want the bishops and the Pope to act together?', 'What could happen if they acted against each other?'],
        teaching: 'The college of bishops has no authority unless it is united with the Pope as its head. There is never an ecumenical council that is not confirmed or at least recognised by Peter\'s successor.',
        quote: 'there never is an ecumenical council which is not confirmed or at least recognized as such by Peter\'s successor.',
        source: 'ccc883',
      },
      {
        id: 'council-3', title: 'The Synod of Bishops',
        situation: 'After the Second Vatican Council, Pope Paul VI set up the Synod of Bishops in 1965. The class is asked what the Synod is for.',
        choices: [
          C('a', 'To help the Pope with counsel on important questions for the whole Church', 'The class sees the Synod as bishops supporting the Pope.', true),
          C('b', 'To elect the next Pope', 'Electing the Pope belongs to the cardinal electors in conclave.'),
          C('c', 'To replace the bishops of each diocese', 'The Synod does not take over the work of diocesan bishops.'),
        ],
        prompts: ['How does listening to bishops from many countries help the Pope?', 'What does "synod", meaning "journeying together", suggest?'],
        teaching: 'The Synod of Bishops, instituted by Paul VI in 1965, is one of the most precious fruits of the Second Vatican Council. It normally has a consultative role, offering information and counsel to the Pope.',
        quote: 'the Synod of Bishops is one of the most precious fruits of the Second Vatican Council.',
        source: 'ec1',
      },
    ],
  },
  {
    id: 'local', title: 'The Pope, the Curia and the local Churches', era: 'The Church today', topic: 'Church governance',
    summary: 'How the universal Church is served by the Roman Curia, and how bishops care for their own dioceses and work together in bishops\' conferences.',
    decisions: [
      {
        id: 'local-1', title: 'The Roman Curia',
        situation: 'Letters and visitors arrive in Rome from dioceses around the world. Offices of the Roman Curia help to answer them. The class asks what the Curia is for.',
        choices: [
          C('a', 'To serve the Pope in his care for the universal Church', 'The class describes the Curia as a help to the Pope\'s ministry.', true),
          C('b', 'To govern countries on behalf of their governments', 'The Curia is not a civil government.'),
          C('c', 'To choose who becomes Pope', 'The Curia does not elect the Pope.'),
        ],
        prompts: ['Why would a Pope need helpers to care for a worldwide Church?', 'How can offices in Rome stay close to the needs of local Churches?'],
        teaching: 'The Roman Curia is at the service of the Pope. Its work is also linked to the bishops, to bishops\' conferences and to the Eastern Churches, which express the communion among the bishops.',
        quote: 'The Roman Curia is at the service of the Pope',
        source: 'pe8',
      },
      {
        id: 'local-2', title: 'The bishop of a diocese',
        situation: 'Your local bishop visits the school. A pupil asks whether the bishop is only a helper of the Pope or has his own responsibility.',
        choices: [
          C('a', 'He is the shepherd of his own diocese, in communion with the Pope', 'The class recognises the bishop\'s own pastoral office in his diocese.', true),
          C('b', 'He has no responsibility of his own', 'The class overlooks the bishop\'s proper care for his diocese.'),
          C('c', 'He governs every diocese in the world', 'Each bishop cares for the portion of the People of God entrusted to him.'),
        ],
        prompts: ['What does a bishop do for the people of his diocese?', 'How can a bishop care for his own diocese and still care about the whole Church?'],
        teaching: 'Each bishop is the visible source and foundation of unity in his own particular Church. The Pope\'s primacy strengthens and protects the proper power that bishops have in the Churches entrusted to them.',
        quote: 'The individual bishops are the visible source and foundation of unity in their own particular Churches.',
        source: 'ccc886',
      },
      {
        id: 'local-3', title: 'Bishops\' conferences',
        situation: 'The bishops of a country meet to plan shared work in schools, charity and worship. The class asks what this meeting is.',
        choices: [
          C('a', 'A bishops\' conference, where the bishops of a nation or territory act together', 'The class names the way bishops of a country work together.', true),
          C('b', 'A meeting of parish councils', 'A bishops\' conference is made up of bishops.'),
          C('c', 'A court that judges governments', 'A bishops\' conference is a pastoral body, not a civil court.'),
        ],
        prompts: ['What kinds of work are easier for bishops to do together?', 'How can a bishops\' conference listen to people in its local Churches?'],
        teaching: 'An episcopal conference is like a council in which the bishops of a nation or territory jointly exercise their pastoral office. The bishops\' conference of England and Wales describes the bishops\' key role in listening to the people of God in their particular Church.',
        quote: 'An episcopal conference is, as it were, a council in which the bishops of a given nation or territory jointly exercise their pastoral office',
        source: 'cd38',
        alsoSources: ['cbcew'],
      },
    ],
  },
  {
    id: 'unity', title: 'The Church reaches out: unity and dialogue', era: 'The Second Vatican Council and after', topic: 'Church history',
    summary: 'How the Second Vatican Council encouraged the search for Christian unity and respect for other religions, and how the Pope serves unity.',
    decisions: [
      {
        id: 'unity-1', title: 'Christian unity',
        situation: 'Christians of different Churches in your town want to pray and work together. The class is asked how Catholics should respond.',
        choices: [
          C('a', 'Take part in the work for unity, with prayer, fairness and dialogue', 'The class follows the Council\'s call to work for Christian unity.', true),
          C('b', 'Refuse all contact with other Christians', 'The class turns away from the search for unity.'),
          C('c', 'Speak about other Christians unfairly', 'Unfair words make good relations harder.'),
        ],
        prompts: ['What can Christians who are divided still do together?', 'Why does fairness matter when we talk about others?'],
        teaching: 'The Second Vatican Council asked all Catholics to recognise the signs of the times and to take an active part in the work of ecumenism, avoiding words and actions that do not represent other Christians with truth and fairness.',
        quote: 'The Sacred Council exhorts all the Catholic faithful to recognize the signs of the times and to take an active and intelligent part in the work of ecumenism.',
        source: 'ur4',
      },
      {
        id: 'unity-2', title: 'Other religions',
        situation: 'Pupils from different faiths share a classroom. The class discusses how the Catholic Church looks at other religions.',
        choices: [
          C('a', 'With sincere reverence for what is true and holy in them', 'The class reflects the Council\'s respect for other religions.', true),
          C('b', 'By saying nothing good can be found in them', 'The class rejects the Council\'s teaching on respect.'),
          C('c', 'By saying that all religions teach exactly the same thing', 'Respect does not mean that all teachings are the same.'),
        ],
        prompts: ['How can we respect others while holding our own faith?', 'What good things might people of different religions share?'],
        teaching: 'The Church rejects nothing that is true and holy in other religions and regards their ways of life and teachings with sincere reverence, while always proclaiming Christ.',
        quote: 'The Catholic Church rejects nothing that is true and holy in these religions.',
        source: 'na2',
      },
      {
        id: 'unity-3', title: 'The Pope and unity',
        situation: 'In 1995 Pope John Paul II wrote about the role of the Bishop of Rome and invited other Christians to think about it with him. The class asks how his office relates to the bishops.',
        choices: [
          C('a', 'He serves unity together with the bishops, who are his brothers in the ministry', 'The class sees the Pope\'s office joined to the mission of all the bishops.', true),
          C('b', 'He acts apart from the bishops', 'The class separates the Pope from the bishops.'),
          C('c', 'Unity is not part of his role', 'Serving unity is at the heart of the Pope\'s office.'),
        ],
        prompts: ['Why might other Christians be interested in how the Pope serves unity?', 'How can leaders serve unity by listening?'],
        teaching: 'The office of the Bishop of Rome is not separated from the mission given to all the bishops. The Bishop of Rome is a member of the college, and the bishops are his brothers in the ministry. Whatever concerns the unity of Christians is part of the concerns of the primacy.',
        quote: 'The Bishop of Rome is a member of the "College", and the Bishops are his brothers in the ministry.',
        source: 'uus95',
      },
    ],
  },
];

export interface ClassroomState { v: 1; choices: Record<string, string>; className: string }
export const emptyClassroom = (): ClassroomState => ({ v: 1, choices: {}, className: '' });

export const scenarioById = (id: string): ClassroomScenario | undefined => SCENARIOS.find((s) => s.id === id);
export const decisionById = (id: string): { scenario: ClassroomScenario; decision: ClassroomDecision; index: number } | null => {
  for (const scenario of SCENARIOS) { const index = scenario.decisions.findIndex((d) => d.id === id); if (index >= 0) return { scenario, decision: scenario.decisions[index], index }; }
  return null;
};

/** Records the class's choice. Unknown decisions or choices are ignored. */
export function choose(state: ClassroomState, decisionId: string, choiceId: string): ClassroomState {
  const found = decisionById(decisionId);
  if (!found || !found.decision.choices.some((c) => c.id === choiceId)) return state;
  return { ...state, choices: { ...state.choices, [decisionId]: choiceId } };
}

export const chosenChoice = (state: ClassroomState, decision: ClassroomDecision): ClassroomChoice | null =>
  decision.choices.find((c) => c.id === state.choices[decision.id]) ?? null;

export function scenarioProgress(state: ClassroomState, scenario: ClassroomScenario): { answered: number; total: number; complete: boolean } {
  const answered = scenario.decisions.filter((d) => chosenChoice(state, d)).length;
  return { answered, total: scenario.decisions.length, complete: answered === scenario.decisions.length };
}

/** Index of the first unanswered decision, or the last one when the scenario is complete. */
export function resumeIndex(state: ClassroomState, scenario: ClassroomScenario): number {
  const i = scenario.decisions.findIndex((d) => !chosenChoice(state, d));
  return i < 0 ? scenario.decisions.length - 1 : i;
}

export const totalAnswered = (state: ClassroomState): number => SCENARIOS.reduce((n, s) => n + scenarioProgress(state, s).answered, 0);
export const totalDecisions = (): number => SCENARIOS.reduce((n, s) => n + s.decisions.length, 0);

export function setClassName(state: ClassroomState, name: string): ClassroomState {
  return { ...state, className: name.replace(/\s+/g, ' ').replace(/^ /, '').slice(0, 40) };
}

export function resetScenario(state: ClassroomState, scenarioId: string): ClassroomState {
  const scenario = scenarioById(scenarioId); if (!scenario) return state;
  const choices = { ...state.choices }; for (const d of scenario.decisions) delete choices[d.id];
  return { ...state, choices };
}

export function deserialiseClassroom(raw: string | null): ClassroomState {
  const out = emptyClassroom();
  if (!raw) return out;
  try {
    const p = JSON.parse(raw) as Partial<ClassroomState> | null;
    if (!p || typeof p !== 'object') return out;
    if (typeof p.className === 'string') out.className = setClassName(out, p.className).className;
    if (p.choices && typeof p.choices === 'object') for (const [d, c] of Object.entries(p.choices)) {
      if (typeof c === 'string') { const next = choose(out, d, c); out.choices = next.choices; }
    }
  } catch { /* start fresh */ }
  return out;
}

const LETTERS = ['A', 'B', 'C', 'D'];
export const choiceLetter = (decision: ClassroomDecision, choiceId: string): string => LETTERS[decision.choices.findIndex((c) => c.id === choiceId)] ?? '';

/** Sources used by the answered decisions, in scenario order, without repeats. */
export function usedSources(state: ClassroomState): ClassroomSource[] {
  const seen = new Set<string>(); const out: ClassroomSource[] = [];
  for (const s of SCENARIOS) for (const d of s.decisions) if (chosenChoice(state, d)) {
    for (const id of [d.source, ...(d.alsoSources ?? [])]) { const src = SOURCES[id]; if (!seen.has(src.label)) { seen.add(src.label); out.push(src); } }
  }
  return out;
}

/**
 * Plain-text summary of the class's choices for sharing, printing or saving.
 * Source links are included only when asked for (the teacher's copy); the copy shown
 * on screen in front of the class lists source names without web addresses.
 */
export function summaryText(state: ClassroomState, opts: { links: boolean }): string {
  const lines: string[] = ['Pontifex Classroom: summary of our class\'s choices'];
  if (state.className.trim()) lines.push('Class: ' + state.className.trim());
  lines.push('Decisions made: ' + totalAnswered(state) + ' of ' + totalDecisions());
  for (const s of SCENARIOS) {
    const p = scenarioProgress(state, s);
    if (!p.answered) continue;
    lines.push('', s.title + ' (' + s.era + ')');
    s.decisions.forEach((d, i) => {
      const c = chosenChoice(state, d);
      lines.push((i + 1) + '. ' + d.title + ': ' + (c ? choiceLetter(d, c.id) + '. ' + c.label : 'Not yet decided'));
      if (c) lines.push('   Discussion: ' + d.prompts[0]);
    });
  }
  const sources = usedSources(state);
  if (sources.length) {
    lines.push('', 'Sources');
    for (const src of sources) lines.push('- ' + src.label + (opts.links ? ' ' + src.url : ''));
  }
  lines.push('', 'Pontifex is a work of fiction; these classroom scenarios are historical settings for discussion.');
  return lines.join('\n');
}

/** A simple printable page of the same summary, for the teacher's records. */
export function summaryHtml(state: ClassroomState): string {
  const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const body = summaryText(state, { links: true }).split('\n').map((l) => (l ? '<p>' + esc(l) + '</p>' : '')).join('\n');
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Pontifex Classroom summary</title><style>body{font-family:Georgia,serif;color:#1E293B;margin:32px;line-height:1.45}p{margin:4px 0}</style></head><body>\n' + body + '\n</body></html>';
}
