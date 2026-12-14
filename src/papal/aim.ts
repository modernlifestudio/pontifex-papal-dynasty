import { FREE_MONTHS, TRIUMPH_HOLD, TRIUMPH_MIN_REIGN, PUSH_LEVEL, TRIUMPHS } from './engine';

/** One or two sentences: what the game is for. Shown on the Desk, in the quick start and in the help sheet. */
export const AIM_SHORT = 'Lead the Church as pope and earn a historic triumph: meet all four goals of one of five paths and hold them for ' + TRIUMPH_HOLD + ' months in a row, without being forced out first.';

export interface AimSection { head: string; body: string; paths?: boolean }
/** The full "aim of the game" help text. Plain strings so tests can read them. */
export const AIM_SECTIONS: AimSection[] = [
  { head: 'Your aim', body: 'You are the pope. Your aim is to earn a historic triumph. Choose one of five paths, meet all four of its goals at the same time, then hold them for ' + TRIUMPH_HOLD + ' months in a row. No path can be held in your first ' + TRIUMPH_MIN_REIGN + ' months, so the earliest triumph comes after about three years.' },
  { head: 'How you play', body: 'Each turn is one month. Answer the matters on your Papal Desk, draft decrees, send missions and run the Treasury, then tap Advance Month. Every choice shows what it gains and what it costs, so each one is a trade.' },
  { head: 'The five paths to triumph', body: 'Tap a path on the Papal Desk to see its four goals and how close you are.', paths: true },
  { head: 'What ends a reign early', body: 'Approval under ' + PUSH_LEVEL + '% for several months and the cardinals ask you to step aside. The Curia in open revolt does the same. Traditionalists and Unity both collapsing brings schism. Faith or Unity falling to 8, or the Treasury below minus €60m, is a crisis. And popes are mortal.' },
  { head: 'After a reign', body: 'When a reign ends, in triumph or not, the cardinals meet in conclave and you choose a successor. The dynasty carries on and your legacy score grows with every pope.' },
  { head: 'Free and Full Game', body: 'The free edition covers the first ' + FREE_MONTHS + ' months of your pontificate. A triumph, conclaves and successors are part of the Full Game, a single one-off unlock with no ads and no subscription.' },
];
export const AIM_PATHS = () => TRIUMPHS.map((t) => ({ id: t.id, title: t.title, desc: t.desc }));
