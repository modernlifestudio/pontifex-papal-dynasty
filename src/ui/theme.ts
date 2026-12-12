import type { EraId } from '../engine/types';
export const PALETTE = { parchment: '#F3E9D2', parchmentDark: '#E4D3AE', crimson: '#7A1023', gilt: '#B8892B', slate: '#2F3A45', ink: '#2A1E14', muted: '#6B5B47' };
export const SCIFI = { bg: '#0D1420', panel: '#16223A', accent: '#59C3E8', gilt: '#D9B45A', ink: '#E6EEF7', muted: '#8DA2BD', crimson: '#C2405A' };
export function themeFor(era: EraId) { const sci = era === 'interplanetary' || era === 'galactic';
  return sci ? { bg: SCIFI.bg, panel: SCIFI.panel, ink: SCIFI.ink, muted: SCIFI.muted, accent: SCIFI.accent, gilt: SCIFI.gilt, crimson: SCIFI.crimson, font: 'Avenir Next', sci }
             : { bg: PALETTE.parchment, panel: PALETTE.parchmentDark, ink: PALETTE.ink, muted: PALETTE.muted, accent: PALETTE.crimson, gilt: PALETTE.gilt, crimson: PALETTE.crimson, font: 'Georgia', sci }; }
export type Theme = ReturnType<typeof themeFor>;
