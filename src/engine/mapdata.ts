import type { ContentDB, GameState } from './types';
export type MapMode = 'faith' | 'diocesan' | 'alerts';
export interface MapRegion { id: string; name: string; x: number; y: number; kind: string; available: boolean; catholicPct: number; faith: number; diocesanHealth: number; alert: 'none' | 'watch' | 'crisis'; stage: string; colour: string; radius: number; }
const clamp = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v));
/** 0 = deep red, 50 = gold, 100 = deep green. */
export function scaleColour(v: number): string { const x = clamp(v) / 100; const r = x < 0.5 ? 178 : Math.round(178 - (x - 0.5) * 2 * 140); const g = x < 0.5 ? Math.round(40 + x * 2 * 140) : Math.round(180 - (x - 0.5) * 2 * 40); const b = x < 0.5 ? 40 : Math.round(40 + (x - 0.5) * 2 * 30); const h = (n: number) => n.toString(16).padStart(2, '0'); return '#' + h(r) + h(g) + h(b); }
export function regionAlert(s: GameState, id: string): MapRegion['alert'] {
  const r = s.regions[id]; if (!r) return 'none';
  const crisis = s.pending.some((p) => p.region === id);
  if (crisis || r.religiousFreedom < 25 || r.govAttitude < 20) return 'crisis';
  if (r.religiousFreedom < 45 || r.publicOpinion < 35 || r.participation < 25) return 'watch';
  return 'none';
}
export function mapData(db: ContentDB, s: GameState, mode: MapMode, available: (id: string) => boolean, name: (id: string) => string): MapRegion[] {
  return db.regions.map((d) => { const r = s.regions[d.id]; const pct = r ? r.catholics / Math.max(0.001, r.population) : 0;
    const faith = clamp(pct * 100 * 0.7 + (r?.participation ?? 0) * 0.3);
    const diocesanHealth = r ? clamp((r.stage === 'province' ? 40 : r.stage === 'diocese' ? 30 : r.stage === 'mission' ? 12 : 0) + Math.min(30, r.dioceses * 3) + r.participation * 0.15 + r.missionaryPresence * 0.15) : 0;
    const alert = regionAlert(s, d.id);
    const colour = mode === 'faith' ? scaleColour(faith) : mode === 'diocesan' ? scaleColour(diocesanHealth) : alert === 'crisis' ? '#B22222' : alert === 'watch' ? '#D9A21B' : '#2E8B57';
    return { id: d.id, name: name(d.id), x: d.x, y: d.y, kind: d.kind, available: available(d.id), catholicPct: pct, faith, diocesanHealth, alert, stage: r?.stage ?? 'none', colour, radius: 10 + Math.min(18, pct * 30) };
  });
}
