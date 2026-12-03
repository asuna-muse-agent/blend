// Keyboard and pointer input. Letters are queued as typed events; one-shot presses
// (confirm, pause) are queued as actions; clicks on the renderer's buttons are queued
// as the button's action. The loop takes each event once, so a press between two frames
// is never lost and never counted twice.

export function createInput(canvas, hitTest) {
  const queue = [];

  function logicalPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (/^Key[A-Z]$/.test(event.code)) {
      if (!event.repeat) queue.push({ type: 'letter', ch: event.code.slice(3) });
      event.preventDefault();
    } else if (event.code === 'Backspace') {
      if (!event.repeat) queue.push({ type: 'backspace' });
      event.preventDefault();
    } else if (event.code === 'Enter' || event.code === 'Space') {
      if (!event.repeat) queue.push({ type: 'action', name: 'confirm' });
      event.preventDefault();
    } else if (event.code === 'Escape' || event.code === 'KeyP') {
      if (!event.repeat) queue.push({ type: 'action', name: 'pause' });
      event.preventDefault();
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = logicalPoint(event);
    const action = hitTest(point.x, point.y);
    if (action) queue.push({ type: 'action', name: action });
  });

  return {
    /** Every queued event since the last call, in order. */
    takeEvents() {
      return queue.splice(0, queue.length);
    },
  };
}
