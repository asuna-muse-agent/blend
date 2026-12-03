// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the round order. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_OVER } from './world.js';
import { createInput } from './input.js';
import { actionAt, createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

// Test hook (used by the headless playtest only): a read-only snapshot of the run.
window.__blendState = () => ({
  phase: world.state.phase,
  round: world.state.round,
  entry: world.state.entry ? { a: world.state.entry.a, b: world.state.entry.b, blend: world.state.entry.blend } : null,
  typed: world.state.slots.map((slot) => slot.ch), // one entry per blend letter: '' or the letter
  hintUsed: world.state.hintUsed,
  hearts: world.state.hearts,
  score: world.state.score,
  streak: world.state.streak,
  found: world.state.found,
  guesses: world.state.guesses,
  correct: world.state.correct,
  timeLeft: world.state.timeLeft,
  feedback: world.state.feedback ? world.state.feedback.text : null,
});

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // The hit-test the input's clicks use: the button under the point on this screen.
  const input = createInput(canvas, (x, y) => actionAt(screen, x, y));

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.startRun();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. Round 1 of 10. ${world.state.entry.a} plus ${world.state.entry.b}.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${world.state.score}. Best ${best}.`);
  }

  /** Has the player typed anything into the current round's slots yet? */
  function nothingTyped() {
    return world.state.slots.every((slot) => slot.ch === '');
  }

  function handleEvents() {
    for (const event of input.takeEvents()) {
      if (event.type === 'letter') {
        if (screen !== SCREEN_PLAY) continue;
        // H doubles as the hint key before the player starts typing — unless the blend
        // itself starts with H, where H must type the letter.
        if (event.ch === 'H' && nothingTyped() && !world.state.entry.blend.startsWith('H')) {
          world.hint();
        } else {
          world.typeLetter(event.ch);
        }
      } else if (event.type === 'backspace') {
        if (screen === SCREEN_PLAY) world.backspace();
      } else if (event.type === 'action') {
        const name = event.name;
        if (name === 'confirm') {
          if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
          else if (screen === SCREEN_PAUSED) {
            screen = SCREEN_PLAY;
            announce('Playing.');
          } else if (screen === SCREEN_PLAY) world.submit();
        } else if (name === 'pause') {
          if (screen === SCREEN_PLAY) {
            screen = SCREEN_PAUSED;
            announce('Paused.');
          } else if (screen === SCREEN_PAUSED) {
            screen = SCREEN_PLAY;
            announce('Playing.');
          }
        } else if (name === 'start' || name === 'again' || name === 'restart') {
          startGame();
        } else if (name === 'resume') {
          screen = SCREEN_PLAY;
          announce('Playing.');
        } else if (name === 'howto') {
          world.reset();
          screen = SCREEN_TITLE;
          announce('How to play.');
        } else if (name === 'hint') {
          if (screen === SCREEN_PLAY) world.hint();
        } else if (name === 'skip') {
          if (screen === SCREEN_PLAY) world.skip();
        }
      }
    }
  }

  function step() {
    if (screen !== SCREEN_PLAY) return;
    const events = world.step(STEP);
    if (events & EVENT_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleEvents();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('BLEND. Two words walk in. One word walks out. Press Enter or click START.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
