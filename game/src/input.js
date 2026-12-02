// Keyboard and mouse state: the game polls this each step instead of reacting to
// events mid-frame, so controls answer in the same frame they are read.

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, down: false, seen: false };
  const pressed = new Set();

  const code = (event) => event.code;

  window.addEventListener('keydown', (event) => {
    if (!keys.has(code(event))) pressed.add(code(event));
    keys.add(code(event));
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code(event))) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(code(event)));
  window.addEventListener('blur', () => {
    keys.clear();
    mouse.down = false;
  });

  const toField = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('pointermove', (event) => {
    const p = toField(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.seen = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toField(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.seen = true;
    mouse.down = true;
  });
  window.addEventListener('pointerup', () => {
    mouse.down = false;
  });

  return {
    mouse,
    down: (...codes) => codes.some((c) => keys.has(c)),
    justPressed: (...codes) => codes.some((c) => pressed.has(c)),
    endFrame: () => pressed.clear(),
  };
}
