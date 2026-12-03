// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world, so the frame is what a short game really looks like and the same seed
// always gives the same frame.
import { FEEDBACK_SECONDS, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Type a whole word into the slots, one letter at a time. */
function typeWord(world, word) {
  for (const ch of word) world.typeLetter(ch);
}

/** Step the world until the feedback banner clears (the next round has started). */
function clearFeedback(world) {
  let guard = 0;
  while (world.state.feedback && guard < 10000) {
    world.step(STEP);
    guard += 1;
  }
}

/** A wrong answer: the blend with its last letter swapped for a different one. */
function wrongAnswer(blend) {
  const last = blend[blend.length - 1];
  return blend.slice(0, -1) + (last === 'A' ? 'B' : 'A');
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'end') {
    world.reset();
    return { screen: SCREEN_TITLE, best: 0 };
  }
  world.startRun();
  if (name === 'play') {
    // Round 1 answered correctly, caught mid-banner: the slots show the full blend in
    // green, the points banner is up, the clock shows time still left.
    typeWord(world, world.state.entry.blend);
    world.submit();
    world.state.feedback.timer = FEEDBACK_SECONDS * 0.5;
    world.state.timeLeft = 14.6;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // End: a full run with a believable mix — 7 found, 2 wrong, 1 skipped.
  const plan = ['right', 'right', 'wrong', 'right', 'skip', 'right', 'right', 'wrong', 'right', 'right'];
  for (const move of plan) {
    if (world.state.phase !== 'play') break;
    if (move === 'right') {
      typeWord(world, world.state.entry.blend);
      world.submit();
    } else if (move === 'wrong') {
      typeWord(world, wrongAnswer(world.state.entry.blend));
      world.submit();
    } else {
      world.skip();
    }
    clearFeedback(world);
  }
  const best = Math.max(world.state.score, 940);
  return { screen: world.state.phase === 'over' ? SCREEN_OVER : SCREEN_PLAY, best };
}
