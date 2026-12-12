import type { EraId } from '../engine/types';
/** Vatican palette: deep crimson, antique gold, warm parchment and ivory cards, obsidian ink. */
export const PALETTE = { parchment: '#F4EBD8', parchmentDark: '#E6D7B5', ivory: '#FFFAEF', crimson: '#8E1328', gilt: '#B08D3C', slate: '#2F3A45', ink: '#15110E', muted: '#6E5E4A' };
export const SCIFI = { bg: '#0D1420', panel: '#16223A', accent: '#59C3E8', gilt: '#D9B45A', ink: '#E6EEF7', muted: '#8DA2BD', crimson: '#C2405A' };
export function themeFor(era: EraId) { const sci = era === 'interplanetary' || era === 'galactic';
  return sci ? { bg: SCIFI.bg, panel: SCIFI.panel, ink: SCIFI.ink, muted: SCIFI.muted, accent: SCIFI.accent, gilt: SCIFI.gilt, crimson: SCIFI.crimson, font: 'Avenir Next', sci }
             : { bg: PALETTE.parchment, panel: PALETTE.ivory, ink: PALETTE.ink, muted: PALETTE.muted, accent: PALETTE.crimson, gilt: PALETTE.gilt, crimson: PALETTE.crimson, font: 'System', sci }; }
export type Theme = ReturnType<typeof themeFor>;
