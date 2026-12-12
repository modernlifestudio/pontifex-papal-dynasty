import type { ContentDB, Effects, Condition } from '../engine/types';
import { INDICATOR_KEYS } from '../engine/indicators';
const FAC = ['cardinals', 'clergy', 'faithful', 'powers', 'mission', 'public'];
const ERAS = ['apostolic', 'imperial', 'medieval', 'renaissance', 'modernity', 'modern', 'interplanetary', 'galactic'];
export interface ValidationIssue { where: string; msg: string; }
function checkEffects(e: Effects | undefined, where: string, db: ContentDB, out: ValidationIssue[], ids: Set<string>) {
  if (!e) return;
  for (const k of Object.keys(e.ind ?? {})) if (!INDICATOR_KEYS.includes(k)) out.push({ where, msg: 'unknown indicator ' + k });
  for (const k of Object.keys(e.fac ?? {})) if (!FAC.includes(k)) out.push({ where, msg: 'unknown faction ' + k });
  for (const n of e.next ?? []) if (!ids.has(n.event)) out.push({ where, msg: 'follow-on event missing: ' + n.event });
  for (const d of e.delayed ?? []) checkEffects(d.effects, where + '/delayed', db, out, ids);
}
function checkCond(c: Condition | undefined, where: string, out: ValidationIssue[]) { if (!c) return; for (const e of c.eras ?? []) if (!ERAS.includes(e)) out.push({ where, msg: 'unknown era ' + e }); for (const k of Object.keys(c.ind ?? {})) if (!INDICATOR_KEYS.includes(k)) out.push({ where, msg: 'unknown indicator in condition ' + k }); }
export function validateContent(db: ContentDB): ValidationIssue[] {
  const out: ValidationIssue[] = []; const evIds = new Set(db.events.map((e) => e.id));
  const dupe = (arr: { id: string }[], name: string) => { const s = new Set<string>(); for (const x of arr) { if (s.has(x.id)) out.push({ where: name, msg: 'duplicate id ' + x.id }); s.add(x.id); } };
  dupe(db.events, 'events'); dupe(db.policies, 'policies'); dupe(db.projects, 'projects'); dupe(db.characters, 'characters'); dupe(db.milestones, 'milestones'); dupe(db.regions, 'regions'); dupe(db.powers, 'powers'); dupe(db.conclaves, 'conclaves'); dupe(db.scenarios, 'scenarios');
  if (db.eras.length !== 8) out.push({ where: 'eras', msg: 'expected 8 eras' }); if (db.methods.length !== 9) out.push({ where: 'methods', msg: 'expected 9 methods' });
  const titles = new Set<string>();
  for (const e of db.events) { const w = 'event ' + e.id; if (e.choices.length < 2 || e.choices.length > 4) out.push({ where: w, msg: 'needs 2–4 choices' }); if (!e.title || e.text.length < 25) out.push({ where: w, msg: 'text too short' }); if (titles.has(e.title)) out.push({ where: w, msg: 'duplicate title ' + e.title }); titles.add(e.title); checkCond(e.condition, w, out); for (const c of e.choices) checkEffects(c.effects, w + '/' + c.id, db, out, evIds); }
  for (const p of db.policies) { if (p.options.length < 2) out.push({ where: 'policy ' + p.id, msg: 'needs alternatives' }); if (!p.options.some((o) => o.id === p.default)) out.push({ where: 'policy ' + p.id, msg: 'default not an option' }); for (const o of p.options) for (const k of Object.keys(o.mod)) if (!INDICATOR_KEYS.includes(k)) out.push({ where: 'policy ' + p.id, msg: 'unknown indicator ' + k }); }
  for (const p of db.projects) checkEffects(p.effects, 'project ' + p.id, db, out, evIds);
  for (const m of db.milestones) checkEffects(m.effects, 'milestone ' + m.id, db, out, evIds);
  const regIds = new Set(db.regions.map((r) => r.id)); for (const c of db.characters) if (!regIds.has(c.region)) out.push({ where: 'character ' + c.id, msg: 'unknown region ' + c.region });
  for (const p of db.powers) for (const r of p.regions) if (!regIds.has(r)) out.push({ where: 'power ' + p.id, msg: 'unknown region ' + r });
  for (const s of db.scenarios) for (const k of Object.keys(s.indicators)) if (!INDICATOR_KEYS.includes(k)) out.push({ where: 'scenario ' + s.id, msg: 'unknown indicator ' + k });
  return out;
}
export const TARGETS = { decisionEvents: 1000, crisisEvents: 250, chains: 100, characters: 150, milestones: 100, projects: 75, policies: 100, diplomatic: 50, conclave: 50 };
export function countContent(db: ContentDB) {
  const chains = new Set(db.events.filter((e) => e.chain).map((e) => e.chain!.id));
  return { decisionEvents: db.events.filter((e) => e.kind === 'decision' || e.kind === 'correspondence').length, crisisEvents: db.events.filter((e) => e.kind === 'crisis').length, chains: chains.size, chainStages: db.events.filter((e) => e.chain).length,
    characters: db.characters.length, milestones: db.milestones.length, projects: db.projects.length, policies: db.policies.length, diplomatic: db.events.filter((e) => e.kind === 'diplomatic').length, conclave: db.conclaves.length,
    regions: db.regions.length, eras: db.eras.length, scenarios: db.scenarios.length, powers: db.powers.length, achievements: db.achievements.length, totalEvents: db.events.length };
}
