// The run's state and rules: which blends are dealt, the letter slots, scoring, streaks,
// hearts, hints, the round clock, and the feedback banner. No drawing here, no input here.
import { BLENDS } from './blends.js';
import {
  BASE_POINTS, FEEDBACK_SECONDS, HEARTS, HINT_COST, ROUNDS, ROUND_SECONDS,
  STREAK_BONUS, TIME_BONUS_PER_SECOND,
} from './config.js';

export const EVENT_OVER = 1;

/** How many rounds of each difficulty a run deals: easy first, hard last. */
const BANDS = [
  { diff: 1, count: 3 },
  { diff: 2, count: 4 },
  { diff: 3, count: 3 },
];

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      phase: 'title', // title | play | over
      order: [],
      round: 0,
      entry: null,
      slots: [], // one per blend letter: { ch: '' | letter, locked: bool }
      hintUsed: false,
      hearts: HEARTS,
      score: 0,
      streak: 0,
      bestStreak: 0,
      found: 0,
      guesses: 0,
      correct: 0,
      timeLeft: ROUND_SECONDS,
      feedback: null, // { kind: 'good' | 'bad' | 'info', text, timer }
      overReason: '',
    };
  }

  /** Deal a run: 3 easy, 4 medium, 3 hard blends, no repeats, shuffled within each band. */
  function dealOrder() {
    const order = [];
    for (const band of BANDS) {
      const pool = BLENDS.map((entry, index) => index).filter((index) => BLENDS[index].diff === band.diff);
      order.push(...random.shuffle(pool).slice(0, band.count));
    }
    return order;
  }

  function startRound() {
    const entry = BLENDS[state.order[state.round]];
    state.entry = entry;
    state.slots = entry.blend.split('').map(() => ({ ch: '', locked: false }));
    state.hintUsed = false;
    state.timeLeft = ROUND_SECONDS;
    state.feedback = null;
  }

  function reset() {
    Object.assign(state, freshState());
  }

  function startRun() {
    reset();
    state.phase = 'play';
    state.order = dealOrder();
    startRound();
  }

  /** The assembled answer from the slots (locked hinge letters included). */
  function assembled() {
    return state.slots.map((slot) => slot.ch).join('');
  }

  function slotsFull() {
    return state.slots.every((slot) => slot.ch !== '' || slot.locked);
  }

  function nextSlot() {
    return state.slots.find((slot) => slot.ch === '' && !slot.locked);
  }

  /** True while a round-ending banner is up: input is frozen until the next round. */
  function blocked() {
    return state.feedback !== null && state.feedback.advance;
  }

  function typeLetter(ch) {
    if (state.phase !== 'play' || blocked()) return;
    const slot = nextSlot();
    if (slot) slot.ch = ch;
  }

  function backspace() {
    if (state.phase !== 'play' || blocked()) return;
    for (let index = state.slots.length - 1; index >= 0; index -= 1) {
      if (state.slots[index].ch !== '' && !state.slots[index].locked) {
        state.slots[index].ch = '';
        return;
      }
    }
  }

  /** Reveal the hinge letters in the slots (locked in), at a points cost. */
  function hint() {
    if (state.phase !== 'play' || blocked() || state.hintUsed) return false;
    const entry = state.entry;
    const hingeAt = entry.blend.indexOf(entry.hinge);
    state.hintUsed = true;
    state.score = Math.max(0, state.score - HINT_COST);
    for (let index = hingeAt; index < hingeAt + entry.hinge.length; index += 1) {
      state.slots[index].ch = entry.blend[index];
      state.slots[index].locked = true;
    }
    state.feedback = { kind: 'info', text: `Hinge revealed  −${HINT_COST} pts`, timer: FEEDBACK_SECONDS, advance: false };
    return true;
  }

  function endRun(reason) {
    state.phase = 'over';
    state.overReason = reason;
    state.feedback = null;
  }

  function advance() {
    if (state.hearts <= 0) {
      endRun('Out of hearts!');
      return EVENT_OVER;
    }
    if (state.round + 1 >= ROUNDS) {
      endRun('Run complete!');
      return EVENT_OVER;
    }
    state.round += 1;
    startRound();
    return 0;
  }

  function submit() {
    if (state.phase !== 'play' || blocked() || !slotsFull()) return 0;
    const guess = assembled();
    const entry = state.entry;
    state.guesses += 1;
    if (guess === entry.blend) {
      const points = BASE_POINTS + Math.ceil(state.timeLeft) * TIME_BONUS_PER_SECOND + state.streak * STREAK_BONUS;
      state.score += points;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      state.found += 1;
      state.correct += 1;
      state.feedback = {
        kind: 'good',
        text: `+${points}  •  ${entry.a} + ${entry.b} = ${entry.blend}`,
        timer: FEEDBACK_SECONDS,
        advance: true,
      };
    } else {
      state.hearts -= 1;
      state.streak = 0;
      state.feedback = {
        kind: 'bad',
        text: `Not quite — it was ${entry.blend}`,
        timer: FEEDBACK_SECONDS,
        advance: true,
      };
    }
    return 0;
  }

  function skip() {
    if (state.phase !== 'play' || blocked()) return 0;
    state.streak = 0;
    state.feedback = {
      kind: 'info',
      text: `Skipped — it was ${state.entry.blend}`,
      timer: FEEDBACK_SECONDS,
      advance: true,
    };
    return 0;
  }

  /** Advance the clock and the feedback banner. Returns EVENT_OVER when the run ends. */
  function step(dt) {
    if (state.phase !== 'play') return 0;
    if (state.feedback) {
      state.feedback.timer -= dt;
      if (state.feedback.timer <= 0) {
        if (state.feedback.advance) return advance();
        state.feedback = null;
      }
      return 0;
    }
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.guesses += 1;
      state.hearts -= 1;
      state.streak = 0;
      state.feedback = {
        kind: 'bad',
        text: `Time!  It was ${state.entry.blend}`,
        timer: FEEDBACK_SECONDS,
        advance: true,
      };
    }
    return 0;
  }

  /** Accuracy over guesses made (skips do not count). */
  function accuracy() {
    return state.guesses === 0 ? 0 : Math.round((100 * state.correct) / state.guesses);
  }

  return {
    state,
    reset,
    startRun,
    typeLetter,
    backspace,
    submit,
    hint,
    skip,
    step,
    accuracy,
  };
}
