// Pontifex 1.5.0: causes of canonisation that develop over years. Included in the Full Game Unlock. British English.
// Described in our own words from the Church's norms: Divinus Perfectionis Magister (1983),
// the norms of the Congregation for the Causes of Saints (1983), and Sanctorum Mater (2007).
import type { EventDef, PapalState } from './types';

export type CauseStage = 'servant' | 'rome' | 'venerable' | 'blessed' | 'saint' | 'closed';
export type CauseKind = 'virtue' | 'martyr';
export interface Cause {
  id: string; name: string; place: string; kind: CauseKind; stage: CauseStage;
  opened: number; stageAt: number;
  /** Progress of the inquiry, 0–100. */
  evidence: number;
  /** A miracle attributed to the candidate's intercession has been reported and awaits a decision. */
  miracle?: boolean;
  /** The stage decision is waiting on the desk. */
  asked?: boolean;
  /** Months still to wait after the player asked for more study. */
  pause?: number;
  closedReason?: string;
}

export const CAUSE_STAGES: { id: CauseStage; title: string }[] = [
  { id: 'servant', title: 'Servant of God' },
  { id: 'rome', title: 'Servant of God · with Rome' },
  { id: 'venerable', title: 'Venerable' },
  { id: 'blessed', title: 'Blessed' },
  { id: 'saint', title: 'Saint' },
];
export const MAX_OPEN_CAUSES = 2;
export const OPEN_INFLUENCE = 3;
export const SUPPORT_INFLUENCE = 2;
export const SUPPORT_COOLDOWN = 6;
/** Minimum months in each stage before the next step can be considered. */
export const STAGE_MONTHS: Record<string, number> = { servant: 12, rome: 12, venerable: 12, blessed: 12 };

export const CAUSE_SOURCES = [
  { title: 'Divinus Perfectionis Magister (1983)', url: 'https://www.vatican.va/content/john-paul-ii/en/apost_constitutions/documents/hf_jp-ii_apc_25011983_divinus-perfectionis-magister.html' },
  { title: 'Sanctorum Mater (2007)', url: 'https://www.vatican.va/roman_curia/congregations/csaints/documents/rc_con_csaints_doc_20070517_sanctorum-mater_en.html' },
];

const PEOPLE: { name: string; place: string; kind: CauseKind; life: string }[] = [
  { name: 'Sister Lucia of the Poor', place: 'Recife', kind: 'virtue', life: 'a nun who spent fifty years caring for abandoned children' },
  { name: 'Father Tomasz Wieczorek', place: 'Kraków', kind: 'martyr', life: 'a parish priest killed for sheltering families during a persecution' },
  { name: 'Doctor Amara Okeke', place: 'Enugu', kind: 'virtue', life: 'a village doctor who treated the sick without payment and taught the faith' },
  { name: 'Brother Mateo Ruiz', place: 'Guatemala City', kind: 'martyr', life: 'a catechist murdered for teaching and sharing the faith in remote villages' },
  { name: 'Maria and Josef Keller', place: 'Cologne', kind: 'virtue', life: 'a married couple who fostered dozens of children and prayed together daily' },
  { name: 'Father Joseph Tran', place: 'Huế', kind: 'virtue', life: 'a priest who rebuilt his parish after years of hardship and forgave his persecutors' },
  { name: 'Sister Anne-Marie Dubois', place: 'Lyon', kind: 'virtue', life: 'a teacher who founded schools for girls in poor districts' },
  { name: 'Catechist Peter Wanjiru', place: 'Nairobi', kind: 'martyr', life: 'a catechist who died rather than deny Christ' },
];

export const stageTitle = (c: Cause) => CAUSE_STAGES.find((x) => x.id === c.stage)?.title ?? 'Closed';
export const stageIndex = (c: Cause) => Math.max(0, CAUSE_STAGES.findIndex((x) => x.id === c.stage));
const open = (c: Cause) => c.stage !== 'saint' && c.stage !== 'closed';
export const openCauses = (s: PapalState) => (s.causes ?? []).filter(open);
export const saintsFromCauses = (s: PapalState) => (s.causes ?? []).filter((c) => c.stage === 'saint').length;

function life(c: Cause) { return PEOPLE.find((p) => p.name === c.name)?.life ?? 'a holy life remembered by the local Church'; }

export function nextCandidate(s: PapalState): { name: string; place: string; kind: CauseKind; life: string } | null {
  const used = new Set((s.causes ?? []).map((c) => c.name));
  return PEOPLE.find((p) => !used.has(p.name)) ?? null;
}

export function openCauseStatus(s: PapalState, fullUnlock: boolean): string | null {
  if (!fullUnlock) return 'Causes of canonisation are included in the Full Game Unlock.';
  if (s.ended) return 'The see is vacant.';
  if (openCauses(s).length >= MAX_OPEN_CAUSES) return 'Two causes are already under way. See one through first.';
  if (!nextCandidate(s)) return 'No further causes are waiting to be opened.';
  if (s.influence < OPEN_INFLUENCE) return 'Needs ' + OPEN_INFLUENCE + ' Influence.';
  return null;
}

export function openCause(s: PapalState, fullUnlock: boolean): string | null {
  const err = openCauseStatus(s, fullUnlock);
  if (err) return err;
  const p = nextCandidate(s)!;
  s.causes ??= [];
  s.causes.push({ id: 'k' + (s.causes.length + 1), name: p.name, place: p.place, kind: p.kind, stage: 'servant', opened: s.turn, stageAt: s.turn, evidence: 10 });
  s.influence = Math.round((s.influence - OPEN_INFLUENCE) * 10) / 10;
  s.log.unshift('Cause opened: ' + p.name + ' of ' + p.place + ' is now a Servant of God.');
  s.log = s.log.slice(0, 60);
  return null;
}

export function supportStatus(s: PapalState, c: Cause, fullUnlock: boolean): string | null {
  if (!fullUnlock) return 'Causes of canonisation are included in the Full Game Unlock.';
  if (!open(c)) return 'This cause is finished.';
  const last = s.cooldowns['cause:' + c.id];
  if (last !== undefined && s.turn < last) return 'The inquiry can be helped again in ' + (last - s.turn) + ' month' + (last - s.turn === 1 ? '' : 's') + '.';
  if (s.influence < SUPPORT_INFLUENCE) return 'Needs ' + SUPPORT_INFLUENCE + ' Influence.';
  return null;
}

/** Sends help to the inquiry: gathers testimony and speeds the gathering of evidence. */
export function supportCause(s: PapalState, id: string, fullUnlock: boolean): string | null {
  const c = (s.causes ?? []).find((x) => x.id === id);
  if (!c) return 'No such cause.';
  const err = supportStatus(s, c, fullUnlock);
  if (err) return err;
  c.evidence = Math.min(100, c.evidence + 20);
  if (c.pause) c.pause = Math.max(0, c.pause - 3);
  s.cooldowns['cause:' + c.id] = s.turn + SUPPORT_COOLDOWN;
  s.influence = Math.round((s.influence - SUPPORT_INFLUENCE) * 10) / 10;
  return null;
}

const evId = (c: Cause, step: string) => 'cause-' + c.id + '-' + step;

function decisionFor(c: Cause): { step: string; e: EventDef } | null {
  const who = c.name;
  if (c.stage === 'servant') return { step: 'inquiry', e: { id: '', title: 'The diocesan inquiry is complete', chainOnly: true,
    text: 'The bishop of ' + c.place + ' has finished gathering testimony and writings about ' + who + ', ' + life(c) + '. The findings can now be sent to Rome.',
    choices: [
      { label: 'Send the findings to Rome', fx: { k: { authority: 1 } } },
      { label: 'Ask for more testimony first', fx: {} },
      { label: 'Close the cause', fx: { k: { faith: -1 } } },
    ] } };
  if (c.stage === 'rome') return { step: 'virtue', e: { id: '', title: c.kind === 'martyr' ? 'Was the death a true martyrdom?' : 'A holy life: heroic virtue', chainOnly: true,
    text: c.kind === 'martyr'
      ? 'Theologians in Rome have studied the death of ' + who + '. They must judge whether ' + who + ' freely accepted death for the faith or for a Christian virtue.'
      : 'Theologians and cardinals in Rome have studied the life of ' + who + '. They must judge whether the Christian virtues were lived to a heroic degree.',
    choices: [
      { label: c.kind === 'martyr' ? 'Recognise the martyrdom: declare Venerable' : 'Recognise heroic virtue: declare Venerable', fx: { k: { faith: 1, authority: 1 } } },
      { label: 'Ask for further study', fx: {} },
      { label: 'Close the cause', fx: { k: { faith: -1 } } },
    ] } };
  if (c.stage === 'venerable') {
    if (c.kind === 'martyr' && !c.miracle) return { step: 'beatify', e: { id: '', title: 'Beatification of a martyr', chainOnly: true,
      text: 'The Church has recognised the martyrdom of ' + who + '. A martyr may be beatified without a miracle, because giving one\u2019s life for Christ is itself a witness to the faith.',
      choices: [
        { label: 'Beatify ' + who, fx: { k: { faith: 2 }, g: { south: 1 } } },
        { label: 'Wait a little longer', fx: {} },
      ] } };
    return { step: 'miracle1', e: { id: '', title: 'A cure is reported', chainOnly: true,
      text: 'A cure that doctors cannot explain has been reported through the intercession of ' + who + ', who is Venerable. It must be examined carefully before beatification.',
      choices: [
        { label: 'Accept the miracle after medical review: beatify', fx: { k: { faith: 2 } } },
        { label: 'Ask for a fuller medical review', fx: { k: { stability: 1 } } },
        { label: 'Judge the cure unexplained but not miraculous', fx: {} },
      ] } };
  }
  if (c.stage === 'blessed') return { step: 'miracle2', e: { id: '', title: 'A further sign is reported', chainOnly: true,
    text: 'Since the beatification of ' + who + ', another cure that doctors cannot explain has been reported through this Blessed’s intercession. Canonisation normally requires such a miracle.',
    choices: [
      { label: 'Accept the miracle: canonise', fx: { k: { faith: 3, reach: 1 } } },
      { label: 'Ask for a fuller medical review', fx: { k: { stability: 1 } } },
      { label: 'Judge the cure unexplained but not miraculous', fx: {} },
    ] } };
  return null;
}

export function causeEvent(s: PapalState, id: string): EventDef | null {
  if (!id.startsWith('cause-')) return null;
  for (const c of s.causes ?? []) {
    for (const step of ['inquiry', 'virtue', 'beatify', 'miracle1', 'miracle2']) {
      if (evId(c, step) === id) {
        const d = decisionFor(c);
        const e = d && d.step === step ? d.e : fallback(step);
        return { ...e, id };
      }
    }
  }
  return null;
}
function fallback(step: string): EventDef {
  return { id: '', title: 'A cause of canonisation', chainOnly: true, text: 'This step of the cause has already been decided.', choices: [{ label: 'Continue', fx: {} }] };
}

export function isCauseEvent(id: string) { return id.startsWith('cause-'); }

/** Applies the player's decision on a cause. Called from resolveEvent. */
export function applyCauseDecision(s: PapalState, id: string, choice: number, lines?: string[]) {
  if (!isCauseEvent(id)) return;
  const c = (s.causes ?? []).find((x) => ['inquiry', 'virtue', 'beatify', 'miracle1', 'miracle2'].some((st) => evId(x, st) === id));
  if (!c) return;
  c.asked = false;
  const step = id.slice(('cause-' + c.id + '-').length);
  const advance = (stage: CauseStage) => { c.stage = stage; c.stageAt = s.turn; c.miracle = false; c.pause = 0; };
  const wait = () => { c.pause = 6; };
  const close = (why: string) => { c.stage = 'closed'; c.closedReason = why; };
  if (step === 'inquiry') {
    if (choice === 0) advance('rome');
    else if (choice === 1) { wait(); c.evidence = Math.min(100, c.evidence + 15); }
    else close('Closed after the diocesan inquiry.');
  } else if (step === 'virtue') {
    if (choice === 0) advance('venerable');
    else if (choice === 1) { wait(); c.evidence = Math.min(100, c.evidence + 10); }
    else close('Closed after study in Rome.');
  } else if (step === 'beatify') {
    if (choice === 0) { advance('blessed'); beatified(s, c); } else wait();
  } else if (step === 'miracle1') {
    if (choice === 0) { advance('blessed'); beatified(s, c); }
    else if (choice === 1) wait();
    else { wait(); c.miracle = false; }
  } else if (step === 'miracle2') {
    if (choice === 0) { advance('saint'); canonised(s, c); }
    else wait();
  }
}

function beatified(s: PapalState, c: Cause) {
  s.kpi.faith = Math.min(100, Math.round((s.kpi.faith + 1) * 10) / 10);
  s.log.unshift(c.name + ' has been beatified and may now be called Blessed.');
  s.log = s.log.slice(0, 60);
}
function canonised(s: PapalState, c: Cause) {
  s.stats.canonisations++;
  s.fin.feast = 2;
  s.log.unshift(c.name + ' has been canonised and may now be called Saint.');
  s.log = s.log.slice(0, 60);
}

/** Monthly progress of every open cause; queues a decision on the desk when a stage is ready. */
export function tickCauses(s: PapalState, lines: string[]) {
  if (!s.causes) return;
  for (const c of s.causes) {
    if (!open(c)) continue;
    if (c.pause && c.pause > 0) { c.pause--; continue; }
    c.evidence = Math.min(100, Math.round((c.evidence + 3 + (s.kpi.faith >= 60 ? 1 : 0)) * 10) / 10);
    if (c.asked) continue;
    const months = s.turn - c.stageAt;
    const need = STAGE_MONTHS[c.stage] ?? 12;
    if (months < need) continue;
    if ((c.stage === 'servant' || c.stage === 'rome') && c.evidence < 45) continue;
    if ((c.stage === 'venerable' || c.stage === 'blessed') && c.evidence < 55) continue;
    const d = decisionFor(c);
    if (!d) continue;
    const id = evId(c, d.step);
    if (s.pending.some((p) => p.id === id)) { c.asked = true; continue; }
    if (s.pending.length >= 3) continue;
    s.pending.push({ id });
    c.asked = true;
    lines.push('A cause of canonisation needs your decision: ' + c.name + '.');
  }
}

/** Causes continue through the dynasty; clear desk flags for decisions lost when a reign ends. */
export function causesOnSuccession(s: PapalState) {
  for (const c of s.causes ?? []) if (c.asked && !s.pending.some((p) => ['inquiry', 'virtue', 'beatify', 'miracle1', 'miracle2'].some((st) => evId(c, st) === p.id))) c.asked = false;
}

export function causeLegacy(s: PapalState): number {
  const cs = s.causes ?? [];
  return cs.filter((c) => c.stage === 'saint').length * 5 + cs.filter((c) => c.stage === 'blessed').length * 2 + cs.filter((c) => c.stage === 'venerable').length;
}

export function causeEpilogue(s: PapalState): string {
  const saints = saintsFromCauses(s);
  const openN = openCauses(s).length;
  if (!saints && !openN) return '';
  const parts = [];
  if (saints) parts.push(saints + (saints === 1 ? ' cause' : ' causes') + ' of canonisation reached sainthood');
  if (openN) parts.push(openN + (openN === 1 ? ' cause continues' : ' causes continue') + ' under the next Pope');
  return ' ' + parts.join(', and ') + '.';
}

export const CAUSE_ACHIEVEMENTS = [
  { id: 'pontifex_cause_opened', title: 'Opening a Cause', points: 10,
    before: 'Open a cause of canonisation.',
    after: 'You opened a cause of canonisation.' },
  { id: 'pontifex_cause_saint', title: 'Raised to the Altars', points: 20,
    before: 'Guide a cause of canonisation through to sainthood.',
    after: 'A cause you guided reached sainthood.' },
];
