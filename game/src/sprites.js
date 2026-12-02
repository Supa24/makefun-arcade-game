// How every combatant is drawn: bold neon shapes on the dark field, each kind a
// different silhouette and colour so the eye reads a threat at a glance. Pure
// canvas paths; world.js decides where things are, this file only paints them.

import { COLORS } from './config.js';

function polygon(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
}

export function drawPlayer(ctx, player, time) {
  const { x, y, angle } = player;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Engine glow behind the hull.
  const flicker = 0.75 + Math.sin(time * 31) * 0.25;
  ctx.fillStyle = `rgba(57, 230, 255, ${0.25 * flicker})`;
  ctx.beginPath();
  ctx.arc(-10, 0, 9 * flicker + 4, 0, Math.PI * 2);
  ctx.fill();
  // The prism hull: a bright arrowhead with a white core.
  polygon(ctx, [[16, 0], [-11, 11], [-6, 0], [-11, -11]]);
  ctx.fillStyle = COLORS.player;
  ctx.fill();
  ctx.strokeStyle = COLORS.playerCore;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = COLORS.playerCore;
  ctx.beginPath();
  ctx.arc(2, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawShardling(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.spin + time * 2.2);
  polygon(ctx, [[13, 0], [-9, 9], [-9, -9]]);
  ctx.fillStyle = COLORS.shardling;
  ctx.fill();
  ctx.fillStyle = '#ffd7e6';
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawDart(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  polygon(ctx, [[14, 0], [-10, 5], [-5, 0], [-10, -5]]);
  ctx.fillStyle = COLORS.dart;
  ctx.fill();
  ctx.restore();
}

export function drawWeaver(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.strokeStyle = COLORS.weaver;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, e.radius - 3, time * 4, time * 4 + Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#efe3ff';
  ctx.beginPath();
  ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBloom(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(time * 0.7 + e.spin);
  const r = e.radius;
  polygon(ctx, [[r, 0], [r * 0.31, r * 0.95], [-r * 0.81, r * 0.59], [-r * 0.81, -r * 0.59], [r * 0.31, -r * 0.95]]);
  ctx.fillStyle = COLORS.bloom;
  ctx.fill();
  ctx.strokeStyle = '#ffd7da';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Hit points read as a shrinking bright core.
  const frac = Math.max(0.15, e.hp / e.maxHp);
  ctx.fillStyle = '#fff0f1';
  ctx.beginPath();
  ctx.arc(0, 0, 8 * frac + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSpark(ctx, s, time) {
  const fade = Math.min(1, s.life / 1.2);
  const pulse = 0.8 + Math.sin(time * 9 + s.phase) * 0.2;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(time * 3 + s.phase);
  ctx.globalAlpha = fade;
  const r = s.radius * pulse;
  polygon(ctx, [[0, -r], [r * 0.38, -r * 0.38], [r, 0], [r * 0.38, r * 0.38], [0, r], [-r * 0.38, r * 0.38], [-r, 0], [-r * 0.38, -r * 0.38]]);
  ctx.fillStyle = COLORS.spark;
  ctx.fill();
  ctx.restore();
}

export function drawBullet(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.fillStyle = COLORS.bullet;
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export const ENEMY_DRAW = {
  shardling: drawShardling,
  dart: drawDart,
  weaver: drawWeaver,
  bloom: drawBloom,
};
