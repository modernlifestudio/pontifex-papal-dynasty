// Pontifex 1.2.0 Conclave party mode. 3-8 players pass one phone and vote in secret. Free.

export const PARTY_MIN_PLAYERS = 3;
export const PARTY_MAX_PLAYERS = 8;
export const PARTY_MAX_ROUNDS = 12;

export interface Cardinal { id: string; name: string; see: string }

export const PARTY_CARDINALS: Cardinal[] = [
  { id: 'bellini', name: 'Cardinal Bellini', see: 'Milan' },
  { id: 'duarte', name: 'Cardinal Duarte', see: 'Lisbon' },
  { id: 'okonkwo', name: 'Cardinal Okonkwo', see: 'Lagos' },
  { id: 'nakamura', name: 'Cardinal Nakamura', see: 'Osaka' },
  { id: 'moreau', name: 'Cardinal Moreau', see: 'Lyon' },
  { id: 'kowalski', name: 'Cardinal Kowalski', see: 'Kraków' },
];

export type Smoke = 'black' | 'white';
export interface PartyResult {
  counts: Record<string, number>;
  winner: string | null;
  smoke: Smoke;
  needed: number;
}

/** Two-thirds majority: at least two thirds of the votes cast. */
export function votesNeeded(players: number): number { return Math.ceil((players * 2) / 3); }

export function clampPlayers(n: number): number { return Math.max(PARTY_MIN_PLAYERS, Math.min(PARTY_MAX_PLAYERS, Math.floor(n) || PARTY_MIN_PLAYERS)); }

export function tallyVotes(votes: string[], players: number): PartyResult {
  const counts: Record<string, number> = {};
  for (const c of PARTY_CARDINALS) counts[c.id] = 0;
  for (const v of votes) if (v in counts) counts[v] += 1;
  const needed = votesNeeded(players);
  const winner = PARTY_CARDINALS.find((c) => counts[c.id] >= needed)?.id ?? null;
  return { counts, winner, smoke: winner ? 'white' : 'black', needed };
}

export function cardinalName(id: string | null): string {
  return PARTY_CARDINALS.find((c) => c.id === id)?.name ?? '';
}
