// Pontifex 1.3.0: endings collected across every dynasty, kept on this device. British English.
import { TRIUMPHS } from './engine';
import type { PapalState } from './types';

export type EndingReason = NonNullable<PapalState['ended']>['reason'];
export type EndingId = 'unity' | 'mission' | 'reform' | 'poor' | 'peace' | 'death' | 'renounced' | 'pushed' | 'schism' | 'crisis';

export interface EndingDef {
  id: EndingId;
  title: string;
  description: string;
  before: string;
  after: string;
  achievement: string;
  points: number;
  colour: string;
  triumph: boolean;
}

const triumphCopy: Record<string, { description: string; colour: string }> = {
  unity: { description: 'Through prayer and dialogue, the Church grew in communion while preserving its traditions.', colour: '#8C1D2C' },
  mission: { description: 'Missionaries, clergy and lay faithful carried the Gospel to Churches throughout the world.', colour: '#2E6B4E' },
  reform: { description: 'The Church’s servants cared faithfully for what had been entrusted to them, with honesty and transparency.', colour: '#365A7A' },
  poor: { description: 'The faithful recognised Christ in the poor and served them with greater charity.', colour: '#9A5825' },
  peace: { description: 'The Holy See worked for peace between nations and for the freedom of every person to worship.', colour: '#5D4C80' },
};

function def(id: EndingId, title: string, description: string, before: string, after: string, points: number, colour: string, triumph = false): EndingDef {
  return { id, title, description, before, after, achievement: 'pontifex_ending_' + id, points, colour, triumph };
}

export const ENDINGS: EndingDef[] = [
  ...TRIUMPHS.map((t) => {
    const c = triumphCopy[t.id];
    return def(t.id as EndingId, t.title, c.description, t.desc, 'Reached the ending “' + t.title + '”.', 40, c.colour, true);
  }),
  def('death', 'Rest in Peace', 'The Pope has died. The faithful pray for the repose of his soul, and the College of Cardinals gathers for a conclave.',
    'Discover another way a pontificate can end.', 'The faithful prayed for the Pope at the end of his life.', 15, '#45546A'),
  def('renounced', 'A Free Renunciation', 'After prayer and discernment, the Pope freely renounced his office. Canon law allows this when the decision is free and properly made known.',
    'Discover another way a pontificate can end.', 'Freely renounced the papal office.', 15, '#6B6254'),
  def('pushed', 'Trust Withdrawn', 'The Pope lost the confidence of the cardinals and left office. The Church prays that his successor may restore trust.',
    'Discover another way a pontificate can end.', 'Completed a pontificate marked by a loss of confidence.', 15, '#6F4A45'),
  def('schism', 'A Divided Church', 'A schism wounded the Church’s unity, and the Pope resigned. The faithful now pray and work for reconciliation.',
    'Discover another way a pontificate can end.', 'Completed a pontificate marked by division and the call to unity.', 15, '#574B5E'),
  def('crisis', 'A Church in Crisis', 'In a time of grave crisis, the Pope renounced his office. The Church entrusts her future to Christ as a new conclave approaches.',
    'Discover another way a pontificate can end.', 'Completed a pontificate that ended in a time of crisis.', 15, '#7B3F3F'),
];

export const ALL_ENDINGS_ACHIEVEMENT = {
  id: 'pontifex_ending_all',
  title: 'Chronicler of Pontificates',
  points: 50,
  before: 'Collect every ending in the Pontifex endings gallery.',
  after: 'Collected every ending in the Pontifex endings gallery.',
};

export const ENDINGS_KEY = 'pontifex.endings.v1';
export const ENDING_SOURCES = [
  { label: 'Code of Canon Law, canon 332', url: 'https://www.vatican.va/archive/cod-iuris-canonici/eng/documents/cic_lib2-cann330-367_en.html' },
  { label: 'Universi Dominici Gregis', url: 'https://www.vatican.va/content/john-paul-ii/en/apost_constitutions/documents/hf_jp-ii_apc_22021996_universi-dominici-gregis.html' },
  { label: 'Catechism of the Catholic Church, 2089', url: 'https://www.vatican.va/archive/ENG0015/__P7C.HTM' },
];

export interface CollectedEnding { pope: string; months: number }
export interface EndingsCollection { v: 1; collected: Partial<Record<EndingId, CollectedEnding>> }

export const emptyEndings = (): EndingsCollection => ({ v: 1, collected: {} });
export const isEndingId = (id: unknown): id is EndingId => typeof id === 'string' && ENDINGS.some((e) => e.id === id);
export const endingDef = (id: EndingId): EndingDef => ENDINGS.find((e) => e.id === id)!;
export const collectedCount = (c: EndingsCollection): number => ENDINGS.filter((e) => c.collected[e.id]).length;

export function parseEndings(raw: string | null): EndingsCollection {
  const out = emptyEndings();
  if (!raw) return out;
  try {
    const data = JSON.parse(raw);
    if (!data || data.v !== 1 || !data.collected || typeof data.collected !== 'object') return out;
    for (const e of ENDINGS) {
      const x = data.collected[e.id];
      if (x && typeof x === 'object') {
        out.collected[e.id] = {
          pope: typeof x.pope === 'string' ? x.pope : '',
          months: typeof x.months === 'number' && Number.isFinite(x.months) ? Math.max(0, Math.floor(x.months)) : 0,
        };
      }
    }
  } catch { /* unreadable collection */ }
  return out;
}

interface Found extends CollectedEnding { id: EndingId }

/** Reads the saved dynasty, including saves from versions before the gallery existed. */
export function endingsInGame(s: PapalState | null | undefined): Found[] {
  if (!s) return [];
  const found: Found[] = [];
  const triumphs = Array.isArray(s.triumphs) ? s.triumphs : [];
  let ti = 0;
  const add = (reason: string | undefined, pope: string, months: number) => {
    const id = reason === 'triumph' ? triumphs[ti++] : reason;
    if (isEndingId(id)) found.push({ id, pope: pope ?? '', months: Math.max(0, months ?? 0) });
  };
  for (const p of Array.isArray(s.popes) ? s.popes : []) if (p) add(p.reason, p.name, p.months);
  if (s.ended && s.pope) add(s.ended.reason, s.pope.name, s.turn - s.pope.startTurn);
  return found;
}

export function currentEnding(s: PapalState | null | undefined): EndingId | null {
  if (!s?.ended) return null;
  if (s.ended.reason === 'triumph') {
    const last = (s.triumphs ?? [])[(s.triumphs ?? []).length - 1];
    // Older saves may not have recorded the last triumph; match the saved ending text.
    const byText = TRIUMPHS.find((t) => s.ended!.text.includes(' has achieved a historic triumph: ' + t.title + '. '));
    const id = byText?.id ?? last;
    return isEndingId(id) ? id : null;
  }
  return isEndingId(s.ended.reason) ? s.ended.reason : null;
}

export function collectEndings(c: EndingsCollection, s: PapalState | null | undefined): { collection: EndingsCollection; added: EndingId[] } {
  if (!s) return { collection: c, added: [] };
  const collected = { ...c.collected };
  const added: EndingId[] = [];
  const put = (f: Found) => {
    if (!collected[f.id]) { collected[f.id] = { pope: f.pope, months: f.months }; added.push(f.id); }
  };
  const past: PapalState = { ...s, ended: undefined };
  for (const f of endingsInGame(past)) put(f);
  const now = currentEnding(s);
  if (now) put({ id: now, pope: s.pope.name, months: Math.max(0, s.turn - s.pope.startTurn) });
  for (const id of Array.isArray(s.triumphs) ? s.triumphs : []) {
    if (isEndingId(id)) put({ id, pope: '', months: 0 });
  }
  return added.length ? { collection: { v: 1, collected }, added } : { collection: c, added };
}

export function endingAchievementIds(c: EndingsCollection): string[] {
  const ids = ENDINGS.filter((e) => c.collected[e.id]).map((e) => e.achievement);
  if (ids.length === ENDINGS.length) ids.push(ALL_ENDINGS_ACHIEVEMENT.id);
  return ids;
}

interface Store {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

/** Serialised persistence. A failed read is retried before any write, so stored endings are not overwritten. */
export function createEndingsStore(storage: Store, onChange: (c: EndingsCollection) => void = () => undefined) {
  let collection = emptyEndings();
  let loaded = false;
  let dirty = false;
  let queue: Promise<unknown> = Promise.resolve();

  async function read(): Promise<boolean> {
    if (loaded) return true;
    try {
      collection = parseEndings(await storage.getItem(ENDINGS_KEY));
      loaded = true;
      return true;
    } catch {
      return false;
    }
  }

  // Games whose endings could not yet be read from storage are kept as snapshots.
  let waiting: Found[] = [];
  function merge(items: Found[]): EndingId[] {
    const added: EndingId[] = [];
    const collected = { ...collection.collected };
    for (const f of items) if (!collected[f.id]) { collected[f.id] = { pope: f.pope, months: f.months }; added.push(f.id); }
    if (added.length) { collection = { v: 1, collected }; dirty = true; }
    return added;
  }

  function run(game: PapalState | null | undefined): Promise<{ added: EndingId[]; collection: EndingsCollection }> {
    // Capture now: the game object is mutated in place and may move to a successor.
    const snapshot = collectEndings(emptyEndings(), game).collection;
    for (const e of ENDINGS) {
      const x = snapshot.collected[e.id];
      if (x && !waiting.some((w) => w.id === e.id)) waiting.push({ id: e.id, ...x });
    }
    const job = queue.then(async () => {
      if (!(await read())) return { added: [] as EndingId[], collection };
      const items = waiting;
      waiting = [];
      const added = merge(items);
      onChange(collection);
      if (dirty) {
        try {
          await storage.setItem(ENDINGS_KEY, JSON.stringify(collection));
          dirty = false;
        } catch { /* kept in memory and retried on the next save */ }
      }
      return { added, collection };
    });
    queue = job.catch(() => undefined);
    return job;
  }

  return { record: run, load: () => run(null), current: () => collection };
}
