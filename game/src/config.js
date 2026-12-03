// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Rounds per run, and the hearts a run starts with. */
export const ROUNDS = 10;
export const HEARTS = 3;

/** Seconds on the clock for each round; a timeout costs a heart like a wrong guess. */
export const ROUND_SECONDS = 25;

/** Scoring: base points for a correct blend, plus a time bonus per second left on the
 * clock, plus a streak bonus per blend already in the current streak. */
export const BASE_POINTS = 100;
export const TIME_BONUS_PER_SECOND = 4;
export const STREAK_BONUS = 10;

/** What a hint costs, in points (never below zero). */
export const HINT_COST = 25;

/** How long the correct/wrong banner stays up before the next round starts. */
export const FEEDBACK_SECONDS = 1.4;

/** Warm paper-and-ink look: cream paper, dark ink, orange accent, green for right, red for wrong. */
export const PALETTE = {
  backdrop: '#241f18',
  paper: '#f7efdc',
  panel: '#fffaf0',
  panelEdge: '#e3d5b8',
  ink: '#2b2620',
  muted: '#7a6f5c',
  accent: '#d96f32',
  accentDark: '#b4541f',
  gold: '#d9a441',
  good: '#2f7d46',
  goodSoft: '#d9ecd9',
  bad: '#b3372a',
  badSoft: '#f3d9d4',
  slot: '#efe6cf',
  slotEdge: '#c9b98f',
  hint: '#8a6fb8',
  timer: '#d96f32',
  timerLow: '#b3372a',
};

export const DISPLAY_FONT = 'Georgia, "Times New Roman", serif';
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'blend.best';
