// Particles and weather: food, bubbles, splashes, fireworks, the fountain show and summer sandstorms.
import * as THREE from '../vendor/three.module.min.js';
import { dot, seeded } from './textures.js';
import { underwater } from './underwater.js';

class Particles {
  constructor(scene, max, { size = 1, additive = true, gravity = 0, drag = 0, attenuate = true, order = 0 } = {}) {
    this.max = max; this.gravity = gravity; this.drag = drag; this.next = 0;
    this.pos = new Float32Array(max * 3).fill(-9999);
    this.vel = new Float32Array(max * 3);
    this.base = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.ttl = new Float32Array(max);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.mat = new THREE.PointsMaterial({
      size, map: dot(), vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: attenuate,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = order;
    scene.add(this.points);
    this.alive = 0;
  }

  spawn(x, y, z, vx, vy, vz, ttl, r, g, b) {
    const i = this.next; this.next = (i + 1) % this.max;
    const k = i * 3;
    this.pos[k] = x; this.pos[k + 1] = y; this.pos[k + 2] = z;
    this.vel[k] = vx; this.vel[k + 1] = vy; this.vel[k + 2] = vz;
    this.base[k] = r; this.base[k + 1] = g; this.base[k + 2] = b;
    this.life[i] = ttl; this.ttl[i] = ttl;
    this.alive = Math.max(this.alive, 1);
  }

  update(dt, custom) {
    if (!this.alive) return;
    let any = 0;
    const drag = 1 - this.drag * dt;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue;
      any++;
      const k = i * 3;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.pos[k + 1] = -9999; this.col[k] = this.col[k + 1] = this.col[k + 2] = 0; continue; }
      this.vel[k + 1] -= this.gravity * dt;
      this.vel[k] *= drag; this.vel[k + 1] *= drag; this.vel[k + 2] *= drag;
      this.pos[k] += this.vel[k] * dt; this.pos[k + 1] += this.vel[k + 1] * dt; this.pos[k + 2] += this.vel[k + 2] * dt;
      if (custom) custom(i, k);
      const f = Math.min(1, this.life[i] / this.ttl[i] * 2.5);
      this.col[k] = this.base[k] * f; this.col[k + 1] = this.base[k + 1] * f; this.col[k + 2] = this.base[k + 2] * f;
    }
    this.alive = any;
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }
}

export class Effects {
  constructor(scene, sea, overlay) {
    this.scene = scene;
    this.sea = sea;
    this.overlay = overlay;
    this.octx = overlay.getContext('2d');
    this.r = seeded(31);
    this.food = [];
    this.flying = []; // food in the air, before it lands
    this.pelletGeo = new THREE.SphereGeometry(0.04, 8, 6);
    this.pelletMat = underwater(new THREE.MeshStandardMaterial({ color: 0xc8874a, emissive: 0x2a1a0c, roughness: 0.6 }));

    this.bubbles = new Particles(scene, 400, { size: 0.09, gravity: -0.6, drag: 0.8, order: 3 });
    this.spray = new Particles(scene, 500, { size: 0.12, gravity: 9.8, drag: 0.4, order: 12 });
    this.fireworks = new Particles(scene, 3000, { size: 9, gravity: 6, drag: 0.55, order: 20 });
    this.fountain = new Particles(scene, 10000, { size: 1.1, gravity: 9.8, drag: 0.05, order: 15 });
    this.nextFirework = 0;
    this.fountainLevel = 0;
    this.sand = 0;
    this.sandTarget = 0;
    this.rain = 0; this.rainTarget = 0;
    this.drops = Array.from({ length: 160 }, () => ({ x: Math.random(), y: Math.random(), s: 0.7 + Math.random() * 0.6 }));
    this.sandBurstUntil = -1;
    this.dust = Array.from({ length: 220 }, () => ({ x: Math.random(), y: Math.random(), s: 0.4 + Math.random(), l: 20 + Math.random() * 90 }));
    this.overlayClear = true;
  }

  /** Throw a handful of food from the shore (just below the screen) so it arcs out and lands at x, z. */
  dropFood(x, z, t) {
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(this.pelletGeo, this.pelletMat);
      const tx = x + (Math.random() - 0.5) * 1.4, tz = z + (Math.random() - 0.5) * 1.4;
      m.position.set((Math.random() - 0.5) * 0.6, 1.2, -3.5); // just below the bottom of the view
      const T = 0.85 + Math.random() * 0.25 + Math.min(1.2, Math.abs(z) / 60);
      const vel = new THREE.Vector3((tx - m.position.x) / T, (0 - m.position.y + 0.5 * 9.8 * T * T) / T, (tz - m.position.z) / T);
      this.scene.add(m);
      this.flying.push({ mesh: m, pos: m.position, vel, born: t, drift: Math.random() * 6 });
    }
  }

  eat(p) {
    const i = this.food.indexOf(p);
    if (i < 0) return;
    this.scene.remove(p.mesh);
    this.food.splice(i, 1);
    for (let k = 0; k < 4; k++) this.bubbles.spawn(p.pos.x, p.pos.y, p.pos.z, (Math.random() - 0.5) * 0.2, 0.3, (Math.random() - 0.5) * 0.2, 2.5, 0.5, 0.6, 0.65);
  }

  splash(x, z, strength) {
    const t = this.time || 0;
    this.sea.addRipple(x, z, 1.6 * strength, t);
    for (let i = 0; i < 70 * strength; i++) {
      const a = Math.random() * Math.PI * 2, s = 0.6 + Math.random() * 2.2;
      this.spray.spawn(x, 0.05, z, Math.cos(a) * s, 2.5 + Math.random() * 3.5 * strength, Math.sin(a) * s, 1.3, 0.9, 0.95, 1.0);
    }
    for (let i = 0; i < 30 * strength; i++) this.bubbles.spawn(x + (Math.random() - 0.5), -0.3 - Math.random() * 1.2, z + (Math.random() - 0.5), 0, 0.4, 0, 2.5, 0.55, 0.65, 0.7);
  }

  bubbleFrom(p, n = 1) {
    for (let i = 0; i < n; i++) this.bubbles.spawn(p.x + (Math.random() - 0.5) * 0.2, p.y, p.z + (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.1, 0.25, 0, 3.5, 0.45, 0.55, 0.6);
  }

  burst(colors, intense) {
    const x = -1800 + Math.random() * 3400, y = 420 + Math.random() * 380, z = -3600 - Math.random() * 700;
    const c = new THREE.Color(colors[(Math.random() * colors.length) | 0]);
    const n = intense ? 260 : 170;
    const power = 55 + Math.random() * 45;
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      const sp = power * (0.85 + Math.random() * 0.3);
      this.fireworks.spawn(x, y, z, Math.cos(a) * s * sp, u * sp, Math.sin(a) * s * sp, 2.2 + Math.random() * 1.4, c.r * 6, c.g * 6, c.b * 6);
    }
  }

  sandstorm(seconds, t) { this.sandBurstUntil = t + seconds; }

  /** Ramadan's iftar cannon on the beach: a muzzle flash, then a slow cloud of smoke. */
  iftarCannon() {
    const x = -700, y = 8, z = -2545;
    for (let i = 0; i < 90; i++) {
      this.fireworks.spawn(x, y, z, (Math.random() - 0.5) * 34, 6 + Math.random() * 26, (Math.random() - 0.5) * 34,
        0.5 + Math.random() * 0.5, 7, 3.6, 1.3);
    }
    if (!this.smokeMat) {
      this.smokeMat = new THREE.SpriteMaterial({ map: dot(), color: 0xd9d6d0, transparent: true, depthWrite: false, opacity: 0 });
      this.smoke = Array.from({ length: 7 }, () => {
        const s = new THREE.Sprite(this.smokeMat.clone());
        s.visible = false;
        this.scene.add(s);
        return { sprite: s, age: 99, vx: 0 };
      });
    }
    this.smoke.forEach((p, i) => {
      p.age = -i * 0.25;
      p.vx = (Math.random() - 0.3) * 4;
      p.sprite.position.set(x + (Math.random() - 0.5) * 12, y + 4, z + (Math.random() - 0.5) * 12);
    });
  }

  update(ctx) {
    const { t, dt, theme, night, audio, fountainOn } = ctx;
    this.time = t;

    // thrown food flies, lands with a plop, then sinks slowly and rests on the sand
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const p = this.flying[i];
      p.vel.y -= 9.8 * dt;
      p.pos.addScaledVector(p.vel, dt);
      if (p.pos.y <= 0) {
        p.pos.y = -0.05;
        this.flying.splice(i, 1);
        this.food.push(p);
        p.born = t;
        this.sea.addRipple(p.pos.x, p.pos.z, 0.5, t);
        for (let k = 0; k < 5; k++) this.spray.spawn(p.pos.x, 0.03, p.pos.z, (Math.random() - 0.5) * 0.8, 0.8 + Math.random() * 1.2, (Math.random() - 0.5) * 0.8, 0.6, 0.9, 0.95, 1.0);
      }
    }
    for (let i = this.food.length - 1; i >= 0; i--) {
      const p = this.food[i];
      if (p.pos.y > -3.4) { p.pos.y -= dt * 0.45; p.pos.x += Math.sin(t * 1.3 + p.drift) * dt * 0.08; }
      if (t - p.born > 45) { this.scene.remove(p.mesh); this.food.splice(i, 1); }
    }

    this.bubbles.update(dt, (i, k) => { if (this.bubbles.pos[k + 1] > -0.05) this.bubbles.life[i] = 0; });
    this.spray.update(dt, (i, k) => { if (this.spray.pos[k + 1] < 0) this.spray.life[i] = 0; });

    // fireworks on special nights
    if (theme.fireworks && night > 0.55 && t > this.nextFirework) {
      this.burst(theme.colors.filter((c) => c.toUpperCase() !== '#000000'), theme.intense);
      this.nextFirework = t + (theme.intense ? 0.25 : 0.7) + Math.random() * (theme.intense ? 0.6 : 1.6);
    }
    this.fireworks.update(dt);

    if (this.smoke) {
      for (const p of this.smoke) {
        p.age += dt;
        const s = p.sprite, life = 12;
        s.visible = p.age > 0 && p.age < life;
        if (!s.visible) continue;
        const k = p.age / life;
        s.scale.setScalar(40 + Math.sqrt(k) * 300);
        s.position.y += dt * (12 - k * 6);
        s.position.x += dt * p.vx * 4;
        s.material.opacity = Math.min(1, p.age * 2.5) * Math.pow(1 - k, 1.5) * 0.8;
      }
    }

    // fountain show in front of the skyline, driven by the music
    this.fountainLevel += ((fountainOn ? 1 : 0) - this.fountainLevel) * Math.min(1, dt * 0.8);
    if (this.fountainLevel > 0.02) {
      const jets = 15, bass = audio.bass;
      const lit = night > 0.3;
      for (let j = 0; j < jets; j++) {
        const pattern = 0.5 + 0.5 * Math.sin(t * 1.4 + j * 0.55 + Math.sin(t * 0.3) * 2);
        const h = (14 + pattern * 30 + bass * 45 + (audio.beat ? 25 : 0)) * this.fountainLevel;
        const emit = Math.round(dt * 120 * this.fountainLevel + Math.random());
        const x = -63 + j * 9, z = -150 - Math.sin(j * 0.7) * 10;
        const sway = Math.sin(t * 0.8 + j * 0.4) * 1.5;
        for (let e = 0; e < emit; e++) {
          const v = Math.sqrt(2 * 9.8 * h) * (0.94 + Math.random() * 0.08);
          const br = (lit ? 1.25 : 0.7) * (0.6 + Math.random() * 0.4);
          this.fountain.spawn(x + (Math.random() - 0.5) * 0.4, 0.2, z + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.5 + sway, v, (Math.random() - 0.5) * 0.5, v / 9.8 * 2.05, br * 0.95, br, br * 1.05);
        }
      }
    }
    this.fountain.update(dt, (i, k) => { if (this.fountain.pos[k + 1] < 0) this.fountain.life[i] = 0; });

    // sandstorm: haze plus streaks of blown dust drawn over the image
    const target = Math.max(this.sandTarget, t < this.sandBurstUntil ? 1 : 0);
    this.sand += (target - this.sand) * Math.min(1, dt * 0.6);
    this.rain += (this.rainTarget - this.rain) * Math.min(1, dt * 0.5);
    this.drawDust(dt);
  }

  drawDust(dt) {
    const g = this.octx, W = this.overlay.width, H = this.overlay.height;
    if (this.sand < 0.01 && this.rain < 0.02) {
      if (!this.overlayClear) { g.clearRect(0, 0, W, H); this.overlayClear = true; }
      return;
    }
    this.overlayClear = false;
    g.clearRect(0, 0, W, H);
    if (this.rain >= 0.02) {
      g.strokeStyle = `rgba(200,215,225,${0.35 * this.rain})`;
      g.lineWidth = 1;
      g.beginPath();
      const n = Math.ceil(this.drops.length * this.rain);
      for (let i = 0; i < n; i++) {
        const d = this.drops[i];
        d.y += dt * 1.6 * d.s; d.x -= dt * 0.18 * d.s;
        if (d.y > 1.05) { d.y = -0.05; d.x = Math.random() * 1.1; }
        g.moveTo(d.x * W, d.y * H); g.lineTo(d.x * W + 5, d.y * H - 16 * d.s);
      }
      g.stroke();
    }
    if (this.sand < 0.01) return;
    g.fillStyle = `rgba(196,150,96,${0.22 * this.sand})`;
    g.fillRect(0, 0, W, H);
    g.lineCap = 'round';
    for (const d of this.dust) {
      d.x += dt * 0.35 * d.s;
      d.y += dt * 0.02 * d.s;
      if (d.x > 1.1) { d.x = -0.1; d.y = Math.random(); }
      g.strokeStyle = `rgba(222,186,140,${0.18 * this.sand * d.s})`;
      g.lineWidth = 1 + d.s * 1.5;
      g.beginPath(); g.moveTo(d.x * W, d.y * H); g.lineTo(d.x * W - d.l * d.s, d.y * H - 2); g.stroke();
    }
  }
}
