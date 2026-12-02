// Everything the player sees: the starfield, the combatants, the HUD (score at
// the top, wave at the left, hull hearts in the right corner) and the title,
// banner, pause and game-over screens. Draws the world; never changes it.

import { COLORS, FIELD } from './config.js';
import { makeRandom } from './random.js';
import { ENEMY_DRAW, drawBullet, drawPlayer, drawSpark } from './sprites.js';
import { STATE_OVER, STATE_PLAY, STATE_TITLE } from './world.js';

export function formatScore(n) {
  return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-11, -4, -6, -13, 0, -6);
  ctx.bezierCurveTo(6, -13, 11, -4, 0, 6);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = COLORS.hull;
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255,93,122,0.4)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

export class Renderer {
  constructor() {
    // The starfield is fixed: generated once from its own seed.
    const rng = makeRandom(20261201);
    this.stars = [];
    for (let i = 0; i < 150; i += 1) {
      this.stars.push({ x: rng.range(0, FIELD.width), y: rng.range(0, FIELD.height), r: rng.range(0.6, 2.1), bright: rng.chance(0.3) });
    }
    this.background = document.createElement('canvas');
    this.background.width = FIELD.width;
    this.background.height = FIELD.height;
    const bctx = this.background.getContext('2d');
    const grad = bctx.createRadialGradient(480, 330, 60, 480, 360, 640);
    grad.addColorStop(0, '#0d1330');
    grad.addColorStop(0.6, '#080c20');
    grad.addColorStop(1, COLORS.background);
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const s of this.stars) {
      bctx.fillStyle = s.bright ? COLORS.starBright : COLORS.starDim;
      bctx.globalAlpha = s.bright ? 0.9 : 0.55;
      bctx.beginPath();
      bctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      bctx.fill();
    }
    bctx.globalAlpha = 1;
  }

  draw(ctx, world, ui) {
    ctx.save();
    if (world.shake > 0) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    ctx.drawImage(this.background, 0, 0);
    if (world.state === STATE_TITLE) ctx.globalAlpha = 0.75;
    for (const s of world.sparks) drawSpark(ctx, s, world.time);
    for (const e of world.enemies) ENEMY_DRAW[e.kind](ctx, e, world.time);
    for (const b of world.bullets) drawBullet(ctx, b);
    if (world.state !== STATE_TITLE && !world.player.dead) {
      const p = world.player;
      const blink = p.invulnerable > 0 && Math.floor(world.time * 14) % 2 === 0;
      if (!blink) drawPlayer(ctx, p, world.time);
    }
    world.particles.draw(ctx);
    ctx.globalAlpha = 1;
    for (const t of world.texts) {
      ctx.globalAlpha = Math.min(1, t.life / 0.4);
      ctx.fillStyle = t.color;
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    if (world.state !== STATE_TITLE) this.drawHud(ctx, world);
    if (world.state === STATE_PLAY && world.banner && world.time < world.banner.until) this.drawBanner(ctx, world);
    if (world.state === STATE_TITLE) this.drawTitle(ctx, world);
    if (world.state === STATE_OVER) this.drawGameOver(ctx, world);
    if (ui.paused && world.state === STATE_PLAY) this.drawPause(ctx);
    if (ui.muted) {
      ctx.fillStyle = COLORS.textDim;
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('MUTED', FIELD.width - 14, FIELD.height - 12);
    }
  }

  drawHud(ctx, world) {
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.textDim;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`WAVE ${Math.max(1, world.wave)}`, 16, 30);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.textDim;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('SCORE', FIELD.width / 2, 24);
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(formatScore(world.score), FIELD.width / 2, 54);
    if (world.multiplier > 1) {
      ctx.fillStyle = COLORS.spark;
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(`COMBO x${world.multiplier}`, FIELD.width / 2, 78);
      const frac = Math.max(0, world.chainTimer / 2.2);
      ctx.fillStyle = 'rgba(125,255,203,0.35)';
      ctx.fillRect(FIELD.width / 2 - 40, 86, 80 * frac, 3);
    }
    // Hull hearts in the top-right corner, one per life, spent ones hollow.
    const total = 3;
    for (let i = 0; i < total; i += 1) {
      heart(ctx, FIELD.width - 26 - i * 30, 30, 21, i < world.player.hull);
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.textDim;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('HULL', FIELD.width - 16, 58);
  }

  drawBanner(ctx, world) {
    const remain = world.banner.until - world.time;
    ctx.globalAlpha = Math.min(1, remain / 0.5);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.banner;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(world.banner.text, FIELD.width / 2, FIELD.height / 2 - 90);
    ctx.fillStyle = COLORS.text;
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText(world.banner.sub, FIELD.width / 2, FIELD.height / 2 - 58);
    ctx.globalAlpha = 1;
  }

  drawTitle(ctx, world) {
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.player;
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText('SHARDSTORM', FIELD.width / 2, 218);
    ctx.fillStyle = COLORS.text;
    ctx.font = '21px system-ui, sans-serif';
    ctx.fillText('Pilot the Prism Warden. Shatter the shard swarms. Bank their sparks.', FIELD.width / 2, 262);
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('WASD or arrow keys — fly        Mouse — aim        Click or Space — fire', FIELD.width / 2, 340);
    ctx.fillText('Grab sparks fast to raise your COMBO multiplier — greed pays, wrecks cost hull.', FIELD.width / 2, 372);
    ctx.fillText('Blooms split when they break. Darts flash before they lunge.', FIELD.width / 2, 404);
    if (Math.floor(world.time * 1.6) % 2 === 0) {
      ctx.fillStyle = COLORS.banner;
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.fillText('CLICK OR PRESS ENTER TO PLAY', FIELD.width / 2, 486);
    }
    if (world.best > 0) {
      ctx.fillStyle = COLORS.text;
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(`BEST ${formatScore(world.best)}`, FIELD.width / 2, 540);
    }
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('P — pause      M — mute', FIELD.width / 2, FIELD.height - 18);
  }

  drawGameOver(ctx, world) {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.bloom;
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('GAME OVER', FIELD.width / 2, 250);
    ctx.fillStyle = COLORS.textDim;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 310);
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(formatScore(world.score), FIELD.width / 2, 366);
    ctx.font = '21px system-ui, sans-serif';
    ctx.fillText(`You reached WAVE ${world.wave}`, FIELD.width / 2, 412);
    ctx.fillStyle = COLORS.banner;
    ctx.fillText(`BEST ${formatScore(world.best)}`, FIELD.width / 2, 448);
    if (Math.floor(world.time * 1.6) % 2 === 0) {
      ctx.fillStyle = COLORS.text;
      ctx.font = 'bold 21px system-ui, sans-serif';
      ctx.fillText('PRESS ENTER TO PLAY AGAIN', FIELD.width / 2, 516);
    }
  }

  drawPause(ctx) {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText('P or Esc to resume', FIELD.width / 2, FIELD.height / 2 + 36);
  }
}
