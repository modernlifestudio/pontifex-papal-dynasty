/** Pontifex "Papal Daily Brief" design system: warm vellum, white briefing cards, Vatican gold, papal crimson, Roman slate. */
export const VATICAN = { vellum: '#F8F4EC', paper: '#FFFFFF', gold: '#B08D2B', crimson: '#8C1D2C', slate: '#1E293B', slateSoft: '#526072', olive: '#2E6B4E', hairline: '#E4DCCB', amber: '#B26B12' } as const;
export interface Theme { dark: boolean; bg: string; card: string; text: string; sub: string; gold: string; accent: string; good: string; bad: string; warn: string; border: string; pill: string; head: string }
export function themeFor(dark: boolean): Theme {
  return dark
    ? { dark, bg: '#0F141C', card: '#18202B', text: '#F4EFE4', sub: '#A6B0BD', gold: '#D4B45A', accent: '#D9566A', good: '#4FB07E', bad: '#E06A6A', warn: '#E0A040', border: '#2A3442', pill: '#222C38', head: '#121922' }
    : { dark, bg: VATICAN.vellum, card: VATICAN.paper, text: VATICAN.slate, sub: VATICAN.slateSoft, gold: VATICAN.gold, accent: VATICAN.crimson, good: VATICAN.olive, bad: VATICAN.crimson, warn: VATICAN.amber, border: VATICAN.hairline, pill: '#F1EBDD', head: VATICAN.paper };
}
