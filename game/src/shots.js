// Deterministic screenshot scenes behind ?shot=title|play|wave|over&seed=N. Each
// plays the real rules forward from a fresh world at a fixed step, steered by an
// autopilot, so the frame is what a real game looks like and the same seed always
// gives the same frame. The game itself never reads the query string for play.

import { BULLET, FIELD, STEP } from './config.js';
import { STATE_OVER, STATE_TITLE } from './world.js';

const IDLE = { moveX: 0, moveY: 0, aimX: FIELD.width / 2, aimY: 0, firing: false };

function nearest(list, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const item of list) {
    const d = (item.x - x) ** 2 + (item.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = item;
    }
  }
  return best;
}

// A competent pilot: keeps its distance from the nearest threat, chases sparks
// when safe, leads its target, fires whenever a target is in range.
function pilotControl(world) {
  const p = world.player;
  const foe = nearest(world.enemies, p.x, p.y);
  let moveX = 0;
  let moveY = 0;
  if (foe) {
    const d = Math.hypot(foe.x - p.x, foe.y - p.y);
    if (d < 150) {
      moveX = (p.x - foe.x) / (d || 1);
      moveY = (p.y - foe.y) / (d || 1);
    }
  }
  if (moveX === 0 && moveY === 0) {
    const spark = nearest(world.sparks, p.x, p.y);
    const target = spark ?? { x: FIELD.width / 2, y: FIELD.height / 2 };
    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 24) {
      moveX = dx / d;
      moveY = dy / d;
    }
  }
  // Stay off the walls.
  if (p.x < 90) moveX += 0.8;
  if (p.x > FIELD.width - 90) moveX -= 0.8;
  if (p.y < 110) moveY += 0.8;
  if (p.y > FIELD.height - 70) moveY -= 0.8;
  let aimX = p.x;
  let aimY = p.y - 100;
  let firing = false;
  if (foe) {
    const dist = Math.hypot(foe.x - p.x, foe.y - p.y);
    const lead = dist / BULLET.bulletSpeed;
    aimX = foe.x + foe.vx * lead;
    aimY = foe.y + foe.vy * lead;
    firing = dist < 720;
  }
  return { moveX, moveY, aimX, aimY, firing };
}

function runSteps(world, seconds, controlFn) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP, controlFn(world));
}

// Play the pilot until the arena is busy (enough enemies and bullets on
// screen), so the captured frame is mid-action rather than a quiet moment.
function runUntilBusy(world, minSeconds, maxSeconds, minEnemies) {
  let steps = 0;
  const max = Math.floor(maxSeconds / STEP);
  while (steps < max) {
    world.step(STEP, pilotControl(world));
    steps += 1;
    const busy = world.enemies.length >= minEnemies && world.bullets.length >= 3;
    if (steps * STEP >= minSeconds && busy) break;
  }
}

/**
 * Set `world` to the named scene and return a short description of where it
 * landed (shown in the maker's shot log, never in the game).
 */
export function stageShot(name, world) {
  if (name === 'play') {
    world.startRun();
    runUntilBusy(world, 12, 45, 6);
    return `play: wave ${world.wave}, score ${world.score}, hull ${world.player.hull}, enemies ${world.enemies.length}`;
  }
  if (name === 'wave') {
    world.startRun();
    world.beginWave(5);
    runUntilBusy(world, 7, 40, 8);
    return `wave: wave ${world.wave}, score ${world.score}, hull ${world.player.hull}, enemies ${world.enemies.length}`;
  }
  if (name === 'over') {
    world.startRun();
    // Phase one: the pilot plays properly until the hull is nearly gone.
    let guard = 0;
    while (world.player.hull > 1 && world.state !== STATE_OVER && guard < 60 / STEP) {
      world.step(STEP, pilotControl(world));
      guard += 1;
    }
    // Phase two: it stops flying altogether, and the swarm finishes the run.
    guard = 0;
    while (world.state !== STATE_OVER && guard < 120 / STEP) {
      world.step(STEP, IDLE);
      guard += 1;
    }
    // Let the explosion settle so the game-over screen reads cleanly.
    runSteps(world, 0.6, () => IDLE);
    return `over: wave ${world.wave}, score ${world.score}, state ${world.state}`;
  }
  // Title (and any unknown name): the attract drift behind the title screen.
  world.state = STATE_TITLE;
  for (let i = 0; i < 3 / STEP; i += 1) world.ambientStep(STEP);
  return 'title: attract drift';
}
