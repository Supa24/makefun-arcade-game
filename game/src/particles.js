// Particles: short-lived sparks, shards and rings that sell every hit and pickup.
// One pooled list, updated and drawn by world/render; no allocation surprises.

export class Particles {
  constructor(rng) {
    this.rng = rng;
    this.list = [];
  }

  burst(x, y, color, count = 12, speed = 240) {
    for (let i = 0; i < count; i += 1) {
      const a = this.rng.range(0, Math.PI * 2);
      const v = this.rng.range(speed * 0.25, speed);
      this.list.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: this.rng.range(0.25, 0.6),
        maxLife: 0.6,
        size: this.rng.range(1.5, 3.5),
        color,
        ring: false,
      });
    }
  }

  ring(x, y, color) {
    this.list.push({ x, y, vx: 0, vy: 0, life: 0.35, maxLife: 0.35, size: 6, color, ring: true });
  }

  trail(x, y, color) {
    this.list.push({
      x: x + this.rng.range(-3, 3),
      y: y + this.rng.range(-3, 3),
      vx: this.rng.range(-16, 16),
      vy: this.rng.range(-16, 16),
      life: 0.3,
      maxLife: 0.3,
      size: 2.4,
      color,
      ring: false,
    });
  }

  update(dt) {
    const keep = [];
    for (const p of this.list) {
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
      keep.push(p);
    }
    this.list = keep;
  }

  draw(ctx) {
    for (const p of this.list) {
      const frac = p.life / p.maxLife;
      ctx.globalAlpha = Math.max(0, frac);
      if (p.ring) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + (1 - frac) * 42, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }
}
