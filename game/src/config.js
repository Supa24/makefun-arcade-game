// Shardstorm arena tuning: field, palette and the numbers every other file shares.

// The arena is a fixed logical size; main.js scales the canvas to the window.
export const FIELD = { width: 960, height: 720 };

// Fixed simulation step, in seconds: the world advances in these slices so a run
// plays the same on any display and the screenshot scenes are reproducible.
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 13,
  accel: 2600,
  maxSpeed: 330,
  drag: 6.5,
  fireCooldown: 0.115,
  startHull: 3,
  invulnerableSeconds: 2,
};

export const BULLET = { radius: 4, lifeSeconds: 0.9, bulletSpeed: 640 };

export const SPARK = {
  radius: 7,
  lifeSeconds: 5,
  magnetDistance: 90,
  magnetSpeed: 260,
  chainWindowSeconds: 2.2,
  points: 25,
  maxMultiplier: 8,
};

// Enemy kinds: hit points, speed, radius, score for the kill itself (sparks pay more).
export const ENEMY = {
  shardling: { hp: 1, speed: 74, radius: 13, score: 50 },
  dart: { hp: 1, speed: 178, radius: 11, score: 80 },
  weaver: { hp: 2, speed: 96, radius: 14, score: 100 },
  bloom: { hp: 6, speed: 42, radius: 27, score: 150 },
};

// Wave budgets: wave n fields about this many enemies, in a trickle, with the mix
// tilting toward the harder kinds as n grows (see waves.js).
export function waveBudget(wave) {
  return 6 + wave * 3;
}

export function waveSpeedScale(wave) {
  return 1 + Math.min(0.6, (wave - 1) * 0.06);
}

// Colours: deep-space field, neon combatants, the nearest threat always brightest.
export const COLORS = {
  background: '#070a1a',
  starDim: '#3d4a7a',
  starBright: '#aebfff',
  player: '#39e6ff',
  playerCore: '#e8feff',
  bullet: '#ffe066',
  spark: '#7dffcb',
  shardling: '#ff5d8f',
  dart: '#ffb340',
  weaver: '#c792ff',
  bloom: '#ff5964',
  hull: '#ff5d7a',
  text: '#eef2ff',
  textDim: '#8fa3d9',
  banner: '#ffd166',
};
