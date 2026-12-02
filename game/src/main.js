// Boot and the frame loop: wires input, sound, simulation and rendering
// together, advances the world in fixed steps, and translates between screens
// (title -> play -> game over -> play again) on clicks and keys. With ?shot= in
// the address it instead stages one deterministic scene (see shots.js), which
// is how the maker's screenshots are taken; normal play ignores the query.

import { FIELD, STEP } from './config.js';
import { Sfx } from './audio.js';
import { createInput } from './input.js';
import { makeRandom } from './random.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';
import { STATE_OVER, STATE_PLAY, STATE_TITLE, World } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '7') >>> 0;

const sfx = new Sfx();
const renderer = new Renderer();
const ui = { paused: false, muted: false };

function voiceEvents(events) {
  for (const e of events) {
    if (e.type === 'shoot') sfx.shoot();
    else if (e.type === 'explosion') sfx.explosion(false);
    else if (e.type === 'bigExplosion') sfx.explosion(true);
    else if (e.type === 'pickup') sfx.pickup(e.multiplier);
    else if (e.type === 'hurt') sfx.hurt();
    else if (e.type === 'waveClear') sfx.waveClear();
    else if (e.type === 'gameOver') sfx.gameOver();
  }
}

if (shotName !== null) {
  const world = new World(makeRandom(seed));
  const note = stageShot(shotName, world);
  renderer.draw(ctx, world, ui);
  window.__shotInfo = note;
  window.__shotReady = true;
} else {
  const input = createInput(canvas);
  let world = new World(makeRandom((Date.now() % 2147483647) >>> 0));
  let last = performance.now();
  let accumulator = 0;

  const startRun = () => {
    sfx.unlock();
    const best = world.best;
    world = new World(makeRandom((Date.now() % 2147483647) >>> 0));
    world.best = best;
    world.startRun();
    ui.paused = false;
  };

  const controlFromInput = () => {
    const p = world.player;
    let moveX = (input.down('ArrowRight', 'KeyD') ? 1 : 0) - (input.down('ArrowLeft', 'KeyA') ? 1 : 0);
    let moveY = (input.down('ArrowDown', 'KeyS') ? 1 : 0) - (input.down('ArrowUp', 'KeyW') ? 1 : 0);
    const len = Math.hypot(moveX, moveY);
    if (len > 0) {
      moveX /= len;
      moveY /= len;
    }
    const aimX = input.mouse.seen ? input.mouse.x : p.x + Math.cos(p.angle) * 120;
    const aimY = input.mouse.seen ? input.mouse.y : p.y + Math.sin(p.angle) * 120;
    return { moveX, moveY, aimX, aimY, firing: input.mouse.down || input.down('Space') };
  };

  const frame = (now) => {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    accumulator += dt;

    if (input.justPressed('KeyM')) {
      sfx.unlock();
      ui.muted = sfx.toggleMute();
    }
    if (world.state === STATE_TITLE && (input.justPressed('Enter') || input.mouse.down)) startRun();
    else if (world.state === STATE_OVER && input.justPressed('Enter')) startRun();
    else if (world.state === STATE_PLAY && input.justPressed('KeyP', 'Escape')) ui.paused = !ui.paused;
    if (input.mouse.down && world.state !== STATE_PLAY) sfx.unlock();

    while (accumulator >= STEP) {
      accumulator -= STEP;
      if (!ui.paused) {
        if (world.state === STATE_TITLE) world.ambientStep(STEP);
        else voiceEvents(world.step(STEP, controlFromInput()));
      }
    }
    renderer.draw(ctx, world, ui);
    status.textContent = world.state === STATE_PLAY
      ? `Score ${world.score}, wave ${world.wave}, hull ${world.player.hull}`
      : world.state === STATE_OVER
        ? `Game over. Final score ${world.score}, wave ${world.wave}.`
        : 'Shardstorm title screen.';
    input.endFrame();
  };
  requestAnimationFrame(frame);
}
