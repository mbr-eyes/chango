// Particules et effets visuels sur un canvas plein écran.

const MAX_PARTICLES = 420;

export class FX {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.rings = [];
    this.raf = 0;
    this.last = 0;
    this.reduced = false;
    this.resize = this.resize.bind(this);
    this.tick = this.tick.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.dpr = dpr;
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.max(1, Math.round(this.w * dpr));
    this.canvas.height = Math.max(1, Math.round(this.h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setReduced(value) {
    this.reduced = Boolean(value);
    if (this.reduced) this.clear();
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
    this.ctx.clearRect(0, 0, this.w, this.h);
  }

  burst(x, y, {
    colors = ['#ffd166', '#ff9f1c', '#fff4e0'],
    count = 10,
    speed = 150,
    spread = Math.PI * 2,
    angle = 0,
    gravity = 480,
    size = 4,
    life = 0.75,
    shape = 'circle',
    glow = false,
    drag = 0.985,
  } = {}) {
    if (this.reduced) return;
    const room = MAX_PARTICLES - this.particles.length;
    if (room <= 0) return;
    const n = Math.min(count, room);
    for (let i = 0; i < n; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const v = speed * (0.35 + Math.random() * 0.9);
      const l = life * (0.65 + Math.random() * 0.7);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        gravity,
        drag,
        size: size * (0.55 + Math.random() * 0.9),
        life: l,
        maxLife: l,
        color: colors[(Math.random() * colors.length) | 0],
        shape,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 9,
        glow,
      });
    }
    this.start();
  }

  ring(x, y, color = '#ffd166', {
    radius = 8,
    maxRadius = 70,
    life = 0.45,
    width = 3,
  } = {}) {
    if (this.reduced) return;
    this.rings.push({ x, y, color, radius, maxRadius, life, maxLife: life, width });
    this.start();
  }

  confetti(count = 80, colors = ['#ffd166', '#ff9f1c', '#2a9d8f', '#e63946', '#a855f7', '#4cc9f0']) {
    if (this.reduced) return;
    const room = MAX_PARTICLES - this.particles.length;
    const n = Math.min(count, room);
    for (let i = 0; i < n; i++) {
      const l = 2.4 + Math.random() * 1.8;
      this.particles.push({
        x: Math.random() * this.w,
        y: -20 - Math.random() * this.h * 0.3,
        vx: (Math.random() - 0.5) * 120,
        vy: 70 + Math.random() * 170,
        gravity: 130,
        drag: 0.995,
        size: 4 + Math.random() * 6,
        life: l,
        maxLife: l,
        color: colors[(Math.random() * colors.length) | 0],
        shape: Math.random() < 0.3 ? 'circle' : 'rect',
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 8,
        glow: false,
      });
    }
    this.start();
  }

  start() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  tick(now) {
    const dt = Math.min(0.034, (now - this.last) / 1000 || 0.016);
    this.last = now;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;

      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.glow) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
      } else {
        ctx.shadowBlur = 0;
      }

      if (p.shape === 'rect') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.7);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      const radius = r.radius + (r.maxRadius - r.radius) * (1 - Math.pow(1 - t, 3));
      ctx.globalAlpha = (1 - t) * 0.8;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width * (1 - t * 0.6);
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    if (this.particles.length || this.rings.length) {
      this.raf = requestAnimationFrame(this.tick);
    } else {
      this.raf = 0;
      ctx.clearRect(0, 0, this.w, this.h);
    }
  }

  destroy() {
    window.removeEventListener('resize', this.resize);
    this.clear();
  }
}
