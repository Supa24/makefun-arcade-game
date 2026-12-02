// The wave director: decides which enemies a wave fields and feeds them into the
// arena in a trickle from the edges, so a wave escalates instead of arriving at
// once. Pure decisions here; world.js owns the enemies themselves.

import { FIELD, waveBudget } from './config.js';

// The mix for a wave: mostly shardlings early, darts and weavers joining from
// wave 2, blooms from wave 3, the hard kinds growing share as waves climb.
export function waveComposition(wave, rng) {
  const total = waveBudget(wave);
  const kinds = [];
  for (let i = 0; i < total; i += 1) {
    const roll = rng.next();
    let kind = 'shardling';
    if (wave >= 3 && roll < 0.1 + wave * 0.008) kind = 'bloom';
    else if (wave >= 2 && roll < 0.3) kind = 'weaver';
    else if (wave >= 2 && roll < 0.55) kind = 'dart';
    kinds.push(kind);
  }
  return kinds;
}

// A spawn point just outside a random edge, never near the player's corner.
export function spawnPoint(rng) {
  const edge = rng.int(0, 3);
  const margin = 30;
  if (edge === 0) return { x: rng.range(margin, FIELD.width - margin), y: -margin };
  if (edge === 1) return { x: FIELD.width + margin, y: rng.range(margin, FIELD.height - margin) };
  if (edge === 2) return { x: rng.range(margin, FIELD.width - margin), y: FIELD.height + margin };
  return { x: -margin, y: rng.range(margin, FIELD.height - margin) };
}

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.queue = [];
    this.spawnTimer = 0;
  }

  startWave(wave) {
    this.queue = waveComposition(wave, this.rng);
    this.spawnTimer = 0.4;
  }

  get pending() {
    return this.queue.length;
  }

  // Returns the kind to spawn this step, or null: one enemy every ~0.7 s, a
  // little faster in later waves, never flooding the arena.
  poll(dt, wave, aliveCount) {
    if (this.queue.length === 0) return null;
    this.spawnTimer -= dt;
    const interval = Math.max(0.3, 0.75 - wave * 0.03);
    if (this.spawnTimer > 0 || aliveCount > 26) return null;
    this.spawnTimer = interval;
    return this.queue.shift();
  }
}
