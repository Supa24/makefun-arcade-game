// The simulation: player, bullets, enemies, sparks, scoring and waves. Fixed-step
// and seeded, so a run is reproducible. Rendering and sound live elsewhere; this
// file only decides what happens and reports it as events main.js can voice.

import { BULLET, COLORS, ENEMY, FIELD, PLAYER, SPARK, waveSpeedScale } from './config.js';
import { Particles } from './particles.js';
import { WaveDirector, spawnPoint } from './waves.js';

export const STATE_TITLE = 'title';
export const STATE_PLAY = 'play';
export const STATE_OVER = 'over';

const dist2 = (a, b) => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
};

export class World {
  constructor(rng) {
    this.rng = rng;
    this.particles = new Particles(rng);
    this.director = new WaveDirector(rng);
    this.state = STATE_TITLE;
    this.time = 0;
    this.best = 0;
    this.resetActors();
    this.score = 0;
    this.wave = 0;
  }

  resetActors() {
    this.player = {
      x: FIELD.width / 2,
      y: FIELD.height / 2 + 120,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: PLAYER.radius,
      hull: PLAYER.startHull,
      fireTimer: 0,
      invulnerable: 0,
      dead: false,
    };
    this.bullets = [];
    this.enemies = [];
    this.sparks = [];
    this.texts = [];
    this.multiplier = 1;
    this.chainTimer = 0;
    this.shake = 0;
    this.banner = null;
    this.intermission = 0;
    this.events = [];
  }

  startRun() {
    this.resetActors();
    this.score = 0;
    this.state = STATE_PLAY;
    this.beginWave(1);
  }

  beginWave(wave) {
    this.wave = wave;
    this.director.startWave(wave);
    this.banner = { text: `WAVE ${wave}`, sub: wave === 1 ? 'Defend the prism' : 'They come faster now', until: this.time + 1.8 };
  }

  spawnEnemy(kind) {
    const spec = ENEMY[kind];
    const p = spawnPoint(this.rng);
    this.enemies.push({
      kind,
      x: p.x,
      y: p.y,
      vx: 0,
      vy: 0,
      hp: spec.hp,
      maxHp: spec.hp,
      radius: spec.radius,
      angle: 0,
      spin: this.rng.range(0, Math.PI * 2),
      phase: this.rng.range(0, Math.PI * 2),
      dashTimer: this.rng.range(1, 2.2),
      dashTime: 0,
      dashAngle: 0,
    });
  }

  addText(x, y, text, color = COLORS.text) {
    this.texts.push({ x, y, text, color, life: 0.9 });
  }

  // Title-screen drift: a few shardlings wander and wrap, no player, no stakes.
  ambientStep(dt) {
    this.time += dt;
    while (this.enemies.length < 7) {
      this.spawnEnemy('shardling');
      const e = this.enemies[this.enemies.length - 1];
      e.x = this.rng.range(60, FIELD.width - 60);
      e.y = this.rng.range(60, FIELD.height - 60);
    }
    for (const e of this.enemies) {
      e.x += Math.cos(e.phase) * 26 * dt + Math.sin(this.time + e.phase) * 12 * dt;
      e.y += Math.sin(e.phase) * 26 * dt;
      if (e.x < -40) e.x = FIELD.width + 40;
      if (e.x > FIELD.width + 40) e.x = -40;
      if (e.y < -40) e.y = FIELD.height + 40;
      if (e.y > FIELD.height + 40) e.y = -40;
    }
    this.particles.update(dt);
  }

  step(dt, control) {
    this.time += dt;
    this.events = [];
    if (this.state !== STATE_PLAY) {
      this.particles.update(dt);
      return this.events;
    }
    const player = this.player;

    // Spawning and wave flow.
    const kind = this.director.poll(dt, this.wave, this.enemies.length);
    if (kind) this.spawnEnemy(kind);
    if (this.director.pending === 0 && this.enemies.length === 0 && !player.dead) {
      if (this.intermission <= 0) {
        const bonus = 100 * this.wave;
        this.score += bonus;
        this.addText(FIELD.width / 2, FIELD.height / 2 - 60, `WAVE BONUS +${bonus}`, COLORS.banner);
        this.events.push({ type: 'waveClear', wave: this.wave });
        this.intermission = 2.2;
      }
    }
    if (this.intermission > 0) {
      this.intermission -= dt;
      if (this.intermission <= 0) this.beginWave(this.wave + 1);
    }

    this.stepPlayer(dt, control);
    this.stepBullets(dt);
    this.stepEnemies(dt);
    this.stepSparks(dt);
    this.particles.update(dt);
    for (const t of this.texts) {
      t.y -= 34 * dt;
      t.life -= dt;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
    if (this.chainTimer > 0) {
      this.chainTimer -= dt;
      if (this.chainTimer <= 0) this.multiplier = 1;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    return this.events;
  }

  stepPlayer(dt, control) {
    const p = this.player;
    if (p.dead) return;
    p.vx += control.moveX * PLAYER.accel * dt;
    p.vy += control.moveY * PLAYER.accel * dt;
    const damp = Math.max(0, 1 - PLAYER.drag * dt);
    p.vx *= damp;
    p.vy *= damp;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > PLAYER.maxSpeed) {
      p.vx = (p.vx / speed) * PLAYER.maxSpeed;
      p.vy = (p.vy / speed) * PLAYER.maxSpeed;
    }
    p.x = Math.min(FIELD.width - p.radius, Math.max(p.radius, p.x + p.vx * dt));
    p.y = Math.min(FIELD.height - p.radius, Math.max(p.radius, p.y + p.vy * dt));
    p.angle = Math.atan2(control.aimY - p.y, control.aimX - p.x);
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (speed > 60) this.particles.trail(p.x - Math.cos(p.angle) * 12, p.y - Math.sin(p.angle) * 12, COLORS.player);

    p.fireTimer -= dt;
    if (control.firing && p.fireTimer <= 0) {
      p.fireTimer = PLAYER.fireCooldown;
      this.bullets.push({
        x: p.x + Math.cos(p.angle) * 16,
        y: p.y + Math.sin(p.angle) * 16,
        vx: Math.cos(p.angle) * BULLET.bulletSpeed,
        vy: Math.sin(p.angle) * BULLET.bulletSpeed,
        angle: p.angle,
        radius: BULLET.radius,
        life: BULLET.lifeSeconds,
      });
      this.events.push({ type: 'shoot' });
    }
  }

  stepBullets(dt) {
    const keep = [];
    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) continue;
      let hit = false;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const rr = e.radius + b.radius;
        if (dist2(b, e) < rr * rr) {
          hit = true;
          e.hp -= 1;
          this.particles.burst(b.x, b.y, COLORS.bullet, 3, 140);
          if (e.hp <= 0) this.killEnemy(e);
          break;
        }
      }
      if (!hit) keep.push(b);
    }
    this.bullets = keep;
    this.enemies = this.enemies.filter((e) => e.hp > 0);
  }

  killEnemy(e) {
    const spec = ENEMY[e.kind];
    this.score += spec.score;
    this.addText(e.x, e.y - 14, `+${spec.score}`, COLORS.text);
    this.particles.burst(e.x, e.y, { shardling: COLORS.shardling, dart: COLORS.dart, weaver: COLORS.weaver, bloom: COLORS.bloom }[e.kind], e.kind === 'bloom' ? 26 : 12, e.kind === 'bloom' ? 320 : 240);
    this.particles.ring(e.x, e.y, COLORS.text);
    this.events.push({ type: e.kind === 'bloom' ? 'bigExplosion' : 'explosion' });
    const drops = e.kind === 'bloom' ? 5 : this.rng.int(1, 3);
    for (let i = 0; i < drops; i += 1) {
      this.sparks.push({
        x: e.x + this.rng.range(-10, 10),
        y: e.y + this.rng.range(-10, 10),
        vx: this.rng.range(-40, 40),
        vy: this.rng.range(-40, 40),
        radius: SPARK.radius,
        life: SPARK.lifeSeconds,
        phase: this.rng.range(0, Math.PI * 2),
      });
    }
    if (e.kind === 'bloom') {
      for (let i = 0; i < 3; i += 1) {
        const child = {
          kind: 'shardling', x: e.x + this.rng.range(-16, 16), y: e.y + this.rng.range(-16, 16),
          vx: 0, vy: 0, hp: ENEMY.shardling.hp, maxHp: ENEMY.shardling.hp, radius: ENEMY.shardling.radius,
          angle: 0, spin: this.rng.range(0, 6), phase: this.rng.range(0, 6), dashTimer: 1, dashTime: 0, dashAngle: 0,
        };
        this.enemies.push(child);
      }
    }
  }

  stepEnemies(dt) {
    const p = this.player;
    const scale = waveSpeedScale(this.wave);
    for (const e of this.enemies) {
      const spec = ENEMY[e.kind];
      const toPlayer = Math.atan2(p.y - e.y, p.x - e.x);
      e.angle = toPlayer;
      if (e.kind === 'dart') {
        e.dashTimer -= dt;
        if (e.dashTimer <= 0 && e.dashTime <= 0) {
          e.dashTime = 0.42;
          e.dashAngle = toPlayer;
          e.dashTimer = this.rng.range(1.4, 2.4);
        }
        if (e.dashTime > 0) {
          e.dashTime -= dt;
          e.vx = Math.cos(e.dashAngle) * spec.speed * 2.7 * scale;
          e.vy = Math.sin(e.dashAngle) * spec.speed * 2.7 * scale;
        } else {
          e.vx = Math.cos(toPlayer) * spec.speed * 0.45 * scale;
          e.vy = Math.sin(toPlayer) * spec.speed * 0.45 * scale;
        }
      } else if (e.kind === 'weaver') {
        const sway = Math.sin(this.time * 3.4 + e.phase) * 0.9;
        const a = toPlayer + sway * 0.7;
        e.vx = Math.cos(a) * spec.speed * scale;
        e.vy = Math.sin(a) * spec.speed * scale;
      } else {
        e.vx = Math.cos(toPlayer) * spec.speed * scale;
        e.vy = Math.sin(toPlayer) * spec.speed * scale;
        if (e.kind === 'shardling') {
          e.vx += Math.cos(this.time * 2 + e.phase) * 18;
          e.vy += Math.sin(this.time * 2 + e.phase) * 18;
        }
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;
    }
    // Gentle separation so packs read as individuals, not one blob.
    for (let i = 0; i < this.enemies.length; i += 1) {
      for (let j = i + 1; j < this.enemies.length; j += 1) {
        const a = this.enemies[i];
        const b = this.enemies[j];
        const rr = a.radius + b.radius;
        const d2 = dist2(a, b);
        if (d2 > 0.01 && d2 < rr * rr) {
          const d = Math.sqrt(d2);
          const push = ((rr - d) / d) * 0.5;
          const dx = (a.x - b.x) * push;
          const dy = (a.y - b.y) * push;
          a.x += dx; a.y += dy;
          b.x -= dx; b.y -= dy;
        }
      }
    }
    // Touching the player costs hull, unless the player is still flashing.
    if (!p.dead && p.invulnerable <= 0) {
      for (const e of this.enemies) {
        const rr = e.radius + p.radius - 2;
        if (dist2(e, p) < rr * rr) {
          e.hp = 0;
          this.particles.burst(e.x, e.y, COLORS.bloom, 16, 280);
          this.hurtPlayer();
          break;
        }
      }
      this.enemies = this.enemies.filter((e) => e.hp > 0);
    }
  }

  hurtPlayer() {
    const p = this.player;
    p.hull -= 1;
    p.invulnerable = PLAYER.invulnerableSeconds;
    this.shake = 11;
    this.events.push({ type: 'hurt', hull: p.hull });
    if (p.hull <= 0) {
      p.dead = true;
      this.state = STATE_OVER;
      this.best = Math.max(this.best, this.score);
      this.particles.burst(p.x, p.y, COLORS.player, 42, 380);
      this.particles.ring(p.x, p.y, COLORS.player);
      this.events.push({ type: 'gameOver', score: this.score, wave: this.wave });
    }
  }

  stepSparks(dt) {
    const p = this.player;
    const keep = [];
    for (const s of this.sparks) {
      s.life -= dt;
      if (s.life <= 0) continue;
      const d2 = dist2(s, p);
      if (!p.dead && d2 < SPARK.magnetDistance * SPARK.magnetDistance) {
        const d = Math.sqrt(d2) || 1;
        s.vx += ((p.x - s.x) / d) * SPARK.magnetSpeed * dt * 4;
        s.vy += ((p.y - s.y) / d) * SPARK.magnetSpeed * dt * 4;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.96;
      s.vy *= 0.96;
      if (!p.dead && d2 < (p.radius + s.radius + 4) * (p.radius + s.radius + 4)) {
        if (this.chainTimer > 0) this.multiplier = Math.min(SPARK.maxMultiplier, this.multiplier + 1);
        else this.multiplier = 1;
        this.chainTimer = SPARK.chainWindowSeconds;
        const points = SPARK.points * this.multiplier;
        this.score += points;
        this.addText(s.x, s.y - 10, `+${points}`, COLORS.spark);
        this.events.push({ type: 'pickup', multiplier: this.multiplier });
        continue;
      }
      keep.push(s);
    }
    this.sparks = keep;
  }
}
