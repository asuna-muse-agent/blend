// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Big serif type for the words, plain system type for the chrome, so the game
// stays readable when the screenshots shrink to 768x480.
import { FIELD, DISPLAY_FONT, FONT, HEARTS, PALETTE, ROUNDS, ROUND_SECONDS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Clickable buttons per screen, in logical coordinates; input.js hit-tests against these. */
export const BUTTONS = {
  [SCREEN_TITLE]: [
    { id: 'start', x: 490, y: 592, w: 300, h: 72, label: '▶  START' },
  ],
  [SCREEN_PLAY]: [
    { id: 'hint', x: 120, y: 620, w: 200, h: 56, label: 'HINT  −25' },
    { id: 'skip', x: 960, y: 620, w: 200, h: 56, label: 'SKIP  →' },
  ],
  [SCREEN_PAUSED]: [
    { id: 'resume', x: 490, y: 296, w: 300, h: 56, label: 'RESUME' },
    { id: 'restart', x: 490, y: 366, w: 300, h: 56, label: 'RESTART' },
    { id: 'howto', x: 490, y: 436, w: 300, h: 56, label: 'HOW TO PLAY' },
  ],
  [SCREEN_OVER]: [
    { id: 'again', x: 490, y: 460, w: 300, h: 72, label: '↻  PLAY AGAIN' },
  ],
};

/** The button under logical point (x, y) on this screen, or null. */
export function actionAt(screen, x, y) {
  for (const button of BUTTONS[screen] ?? []) {
    if (x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h) return button.id;
  }
  return null;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function font(size, display) {
    const key = `${size}:${display ? 'd' : 'u'}`;
    if (!fonts.has(key)) fonts.set(key, `${display ? '700 ' : ''}${size}px ${display ? DISPLAY_FONT : FONT}`);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align, display) {
    context.font = font(size, display);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawButton(button, fill, labelColor) {
    context.fillStyle = fill;
    roundRect(button.x, button.y, button.w, button.h, 12);
    context.fill();
    text(button.label, button.x + button.w / 2, button.y + button.h / 2 + 12, 26, labelColor, 'center');
  }

  /** Largest display size that fits `word` inside `maxWidth`. */
  function fitSize(word, maxWidth, startSize) {
    let size = startSize;
    context.font = font(size, true);
    while (size > 20 && context.measureText(word).width > maxWidth) {
      size -= 2;
      context.font = font(size, true);
    }
    return size;
  }

  function drawPaper() {
    context.fillStyle = PALETTE.paper;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Faint ruled lines, like notebook paper.
    context.strokeStyle = 'rgba(43, 38, 32, 0.05)';
    context.lineWidth = 1;
    for (let y = 60; y < FIELD.height; y += 60) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(FIELD.width, y);
      context.stroke();
    }
  }

  function drawTitle(state, best) {
    drawPaper();
    text('BLEND', FIELD.width / 2, 148, 132, PALETTE.ink, 'center', true);
    text('Two words walk in. One word walks out.', FIELD.width / 2, 196, 30, PALETTE.muted, 'center');
    // The example: the whole game in one line.
    context.fillStyle = PALETTE.panel;
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(240, 232, 800, 96, 16);
    context.fill();
    context.stroke();
    text('BREAKFAST', 272, 292, 38, PALETTE.ink, 'left', true);
    text('+', 548, 292, 38, PALETTE.accent, 'center', true);
    text('LUNCH', 586, 292, 38, PALETTE.ink, 'left', true);
    text('=', 756, 292, 38, PALETTE.accent, 'center', true);
    text('BRUNCH', 796, 292, 38, PALETTE.accent, 'left', true);
    text('A portmanteau is two words fused into one. Find the hinge where they join.',
      FIELD.width / 2, 360, 24, PALETTE.muted, 'center');
    const rules = [
      'TYPE the blend, then press ENTER.  Correct: +100 points, plus time & streak bonuses.',
      'Wrong: lose a heart — you have 3.  HINT reveals the hinge letters (−25 pts).  SKIP costs no heart.',
      '10 rounds, 25 seconds each.  Streaks multiply your bonus — keep the chain alive.',
    ];
    rules.forEach((line, index) => text(line, FIELD.width / 2, 404 + index * 34, 23, PALETTE.ink, 'center'));
    text('Keys:  letters to type  •  Enter submit  •  Backspace delete  •  H hint (before typing)  •  Esc pause',
      FIELD.width / 2, 516, 21, PALETTE.muted, 'center');
    drawButton(BUTTONS[SCREEN_TITLE][0], PALETTE.accent, '#fffaf0');
    if (best > 0) text(`Best score: ${best}`, FIELD.width / 2, 692, 22, PALETTE.muted, 'center');
    else text('How many blends can you find?', FIELD.width / 2, 692, 22, PALETTE.muted, 'center');
  }

  function drawHearts(x, y, hearts) {
    context.font = font(34, true);
    context.textAlign = 'left';
    for (let index = 0; index < HEARTS; index += 1) {
      context.fillStyle = index < hearts ? PALETTE.bad : 'rgba(43, 38, 32, 0.18)';
      context.fillText('♥', x + index * 38, y);
    }
  }

  function drawHud(state) {
    text(`SCORE  ${state.score}`, 32, 48, 30, PALETTE.ink, 'left');
    text(`ROUND  ${state.round + 1}/${ROUNDS}`, FIELD.width / 2, 48, 30, PALETTE.ink, 'center');
    drawHearts(FIELD.width - 32 - HEARTS * 38, 48, state.hearts);
    if (state.streak >= 2) {
      text(`STREAK ×${state.streak}`, 32, 84, 24, PALETTE.accent, 'left');
    }
    // Timer bar.
    const barX = 32;
    const barW = FIELD.width - 64;
    const frac = Math.max(0, state.timeLeft / ROUND_SECONDS);
    context.fillStyle = 'rgba(43, 38, 32, 0.15)';
    roundRect(barX, 96, barW, 14, 7);
    context.fill();
    context.fillStyle = state.timeLeft <= 5 ? PALETTE.timerLow : PALETTE.timer;
    if (frac > 0) {
      roundRect(barX, 96, Math.max(14, barW * frac), 14, 7);
      context.fill();
    }
    text(`${Math.ceil(state.timeLeft)}s`, FIELD.width - 32, 92, 22, state.timeLeft <= 5 ? PALETTE.timerLow : PALETTE.muted, 'right');
  }

  function drawSlots(state) {
    const entry = state.entry;
    const n = entry.blend.length;
    const boxW = Math.min(58, (FIELD.width - 240) / n - 8);
    const boxH = 72;
    const gap = 8;
    const total = n * boxW + (n - 1) * gap;
    let x = (FIELD.width - total) / 2;
    const y = 392;
    let shake = 0;
    if (state.feedback && state.feedback.kind === 'bad') shake = Math.sin(state.feedback.timer * 42) * 7;
    context.textBaseline = 'middle';
    for (let index = 0; index < n; index += 1) {
      const slot = state.slots[index];
      const isHinge = slot.locked;
      context.fillStyle = PALETTE.slot;
      context.strokeStyle = state.feedback && state.feedback.kind === 'good'
        ? PALETTE.good
        : state.feedback && state.feedback.kind === 'bad' ? PALETTE.bad : PALETTE.slotEdge;
      context.lineWidth = 3;
      roundRect(x + shake, y, boxW, boxH, 10);
      context.fill();
      context.stroke();
      if (slot.ch) {
        text(slot.ch, x + shake + boxW / 2, y + boxH / 2 + 2, 44, isHinge ? PALETTE.hint : PALETTE.ink, 'center', true);
      } else if (index === state.slots.findIndex((s) => s.ch === '' && !s.locked)) {
        context.fillStyle = PALETTE.accent;
        context.fillRect(x + shake + boxW / 2 - 14, y + boxH - 12, 28, 4);
      }
      x += boxW + gap;
    }
    context.textBaseline = 'alphabetic';
  }

  function drawPlay(state) {
    drawPaper();
    drawHud(state);
    const entry = state.entry;
    // The two source words, sized to fit their half of the field.
    const sizeA = fitSize(entry.a, 500, 64);
    const sizeB = fitSize(entry.b, 500, 64);
    const size = Math.min(sizeA, sizeB);
    text(entry.a, 320, 268, size, PALETTE.ink, 'center', true);
    text('+', FIELD.width / 2, 268, 56, PALETTE.accent, 'center', true);
    text(entry.b, 960, 268, size, PALETTE.ink, 'center', true);
    text('blend them into ONE word', FIELD.width / 2, 330, 24, PALETTE.muted, 'center');
    drawSlots(state);
    if (state.feedback) {
      const color = state.feedback.kind === 'good' ? PALETTE.good
        : state.feedback.kind === 'bad' ? PALETTE.bad : PALETTE.hint;
      text(state.feedback.text, FIELD.width / 2, 540, 30, color, 'center');
    } else {
      text('Type the blend, then press Enter', FIELD.width / 2, 540, 24, PALETTE.muted, 'center');
    }
    drawButton(BUTTONS[SCREEN_PLAY][0], PALETTE.panel, PALETTE.hint);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(BUTTONS[SCREEN_PLAY][0].x, BUTTONS[SCREEN_PLAY][0].y, BUTTONS[SCREEN_PLAY][0].w, BUTTONS[SCREEN_PLAY][0].h, 12);
    context.stroke();
    drawButton(BUTTONS[SCREEN_PLAY][1], PALETTE.panel, PALETTE.muted);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(BUTTONS[SCREEN_PLAY][1].x, BUTTONS[SCREEN_PLAY][1].y, BUTTONS[SCREEN_PLAY][1].w, BUTTONS[SCREEN_PLAY][1].h, 12);
    context.stroke();
    text('Esc pause', FIELD.width / 2, 660, 20, PALETTE.muted, 'center');
  }

  function drawPaused() {
    context.fillStyle = 'rgba(36, 31, 24, 0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const x = (FIELD.width - 640) / 2;
    const y = 180;
    const height = 360;
    context.fillStyle = PALETTE.panel;
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(x, y, 640, height, 18);
    context.fill();
    context.stroke();
    text('Paused', FIELD.width / 2, y + 78, 52, PALETTE.ink, 'center', true);
    text('The clock is waiting for you.', FIELD.width / 2, y + 122, 24, PALETTE.muted, 'center');
    for (const button of BUTTONS[SCREEN_PAUSED]) {
      drawButton(button, PALETTE.accent, '#fffaf0');
    }
  }

  function drawOver(state, best) {
    drawPaper();
    const title = state.overReason || 'Run complete!';
    const lines = [
      `Blends found:  ${state.found} / ${ROUNDS}`,
      `Best streak:  ×${state.bestStreak}`,
      `Accuracy:  ${state.correct} of ${state.guesses} guesses  (${state.guesses === 0 ? 0 : Math.round((100 * state.correct) / state.guesses)}%)`,
    ];
    const height = 520;
    const x = (FIELD.width - 640) / 2;
    const y = 100;
    context.fillStyle = PALETTE.panel;
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(x, y, 640, height, 18);
    context.fill();
    context.stroke();
    text(title, FIELD.width / 2, y + 72, 52, PALETTE.ink, 'center', true);
    text(`SCORE  ${state.score}`, FIELD.width / 2, y + 144, 56, PALETTE.accent, 'center', true);
    lines.forEach((line, index) => text(line, FIELD.width / 2, y + 198 + index * 40, 26, PALETTE.ink, 'center'));
    text(`Best score: ${best}`, FIELD.width / 2, y + 322, 22, PALETTE.muted, 'center');
    drawButton(BUTTONS[SCREEN_OVER][0], PALETTE.accent, '#fffaf0');
    text('Press Enter or click to play again', FIELD.width / 2, y + height - 20, 20, PALETTE.muted, 'center');
  }

  /** Paint one frame: the paper, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PLAY) drawPlay(state);
    else if (screen === SCREEN_PAUSED) {
      drawPlay(state);
      drawPaused();
    } else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
