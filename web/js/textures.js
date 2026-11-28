// Procedural textures, all drawn locally at start-up (no downloaded assets).
import * as THREE from '../vendor/three.module.min.js';

export function seeded(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function toTexture(c, { srgb = true, repeat = false, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  return t;
}

const mix = (a, b, t) => a + (b - a) * t;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** Glass curtain-wall facade: albedo + night window emission, tiling. */
export function facade(seed, { tint = '#6f8796', warm = 0.75, density = 0.26, cols = 24, rows = 48 } = {}) {
  const r = seeded(seed);
  const W = 256, H = 512, cw = W / cols, ch = H / rows;
  const [ca, a] = canvas(W, H);
  const [ce, e] = canvas(W, H);
  const [tr, tg, tb] = hex(tint);
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  for (let y = 0; y < rows; y++) {
    const floorLit = r() < 0.08; // some floors fully lit (cleaners, trading floors)
    const floorDark = r() < 0.18;
    for (let x = 0; x < cols; x++) {
      const v = 0.85 + r() * 0.3;
      a.fillStyle = `rgb(${tr * v | 0},${tg * v | 0},${tb * v | 0})`;
      a.fillRect(x * cw, y * ch, cw, ch);
      const lit = !floorDark && (floorLit || r() < density);
      if (lit) {
        const isWarm = r() < warm;
        const b = 0.25 + Math.pow(r(), 2) * 0.75;
        e.fillStyle = isWarm ? `rgb(${255 * b | 0},${200 * b | 0},${130 * b | 0})` : `rgb(${190 * b | 0},${215 * b | 0},${255 * b | 0})`;
        e.fillRect(x * cw + 1, y * ch + 1, cw - 2, ch - 2);
      }
    }
  }
  // mullions and spandrels
  a.fillStyle = 'rgba(160,170,175,0.18)';
  for (let x = 0; x <= cols; x++) a.fillRect(x * cw - 0.5, 0, 1, H);
  a.fillStyle = 'rgba(20,24,28,0.6)';
  for (let y = 0; y <= rows; y++) a.fillRect(0, y * ch - 1, W, 2);
  return { map: toTexture(ca, { repeat: true }), emissive: toTexture(ce, { repeat: true }) };
}

/** Tileable water normal map from integer-frequency waves (seamless by construction). */
export function waterNormals(size = 256) {
  const r = seeded(7);
  const waves = [];
  for (let i = 0; i < 48; i++) {
    const k = 2 + Math.floor(Math.pow(r(), 1.6) * 30);
    const ang = r() * Math.PI * 2;
    const kx = Math.round(Math.cos(ang) * k), ky = Math.round(Math.sin(ang) * k);
    if (!kx && !ky) continue;
    waves.push({ kx, ky, amp: 1 / Math.pow(Math.hypot(kx, ky), 1.25), ph: r() * Math.PI * 2 });
  }
  const img = new ImageData(size, size);
  const TAU = Math.PI * 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let dx = 0, dy = 0;
    const u = x / size, v = y / size;
    for (const w of waves) {
      const c = Math.cos(TAU * (w.kx * u + w.ky * v) + w.ph) * w.amp * TAU;
      dx += c * w.kx; dy += c * w.ky;
    }
    const s = 0.012;
    let nx = -dx * s, ny = -dy * s, nz = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * size + x) * 4;
    img.data[i] = (nx * 0.5 + 0.5) * 255;
    img.data[i + 1] = (ny * 0.5 + 0.5) * 255;
    img.data[i + 2] = (nz * 0.5 + 0.5) * 255;
    img.data[i + 3] = 255;
  }
  const [c, g] = canvas(size, size);
  g.putImageData(img, 0, 0);
  const t = toTexture(c, { srgb: false, repeat: true, aniso: 8 });
  return t;
}

export function sand() {
  const r = seeded(11);
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#c9b48d'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26000; i++) {
    const v = r();
    g.fillStyle = v < 0.5 ? `rgba(120,100,70,${r() * 0.25})` : `rgba(240,230,205,${r() * 0.3})`;
    g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2);
  }
  // wave-formed sand ripples
  g.strokeStyle = 'rgba(110,90,60,0.12)'; g.lineWidth = 3;
  for (let y = 0; y < 512; y += 14) {
    g.beginPath();
    for (let x = 0; x <= 512; x += 8) g.lineTo(x, y + Math.sin(x * 0.02 + y) * 4);
    g.stroke();
  }
  return toTexture(c, { repeat: true, aniso: 8 });
}

/** Fish skin laid out as u = around the body (top at 0.25), v = tail(0) to nose(1). */
export function fishSkin(kind, seed = 1) {
  const r = seeded(seed);
  const W = 512, H = 256;
  const [c, g] = canvas(W, H);
  const pal = {
    hammour: { top: '#4f3c2b', belly: '#d8c9ad' },
    whaleshark: { top: '#34495a', belly: '#dfe3e4' },
    dugong: { top: '#857b72', belly: '#b8ada2' },
  }[kind];
  const [t1, t2, t3] = hex(pal.top), [b1, b2, b3] = hex(pal.belly);
  for (let x = 0; x < W; x++) {
    const top = Math.cos((x / W - 0.25) * Math.PI * 2) * 0.5 + 0.5;
    const k = Math.pow(top, 0.8);
    g.fillStyle = `rgb(${mix(b1, t1, k) | 0},${mix(b2, t2, k) | 0},${mix(b3, t3, k) | 0})`;
    g.fillRect(x, 0, 1, H);
  }
  const onBack = () => { // pick u mostly away from the belly (belly is around 0.75)
    let u; do { u = r(); } while (Math.abs(((u - 0.75 + 1.5) % 1) - 0.5) < 0.18 && r() < 0.9);
    return u;
  };
  if (kind === 'hammour') {
    for (let i = 0; i < 6; i++) { // faint dark saddles
      g.fillStyle = 'rgba(30,20,12,0.18)';
      const y = 40 + i * 32 + r() * 10;
      g.beginPath(); g.ellipse(W * 0.25, y, W * 0.18, 12, 0, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 520; i++) {
      const u = onBack(), v = r();
      g.fillStyle = `rgba(${170 + r() * 40 | 0},${85 + r() * 30 | 0},${30 + r() * 20 | 0},${0.55 + r() * 0.35})`;
      g.beginPath(); g.arc(u * W, v * H, 1.5 + r() * 3, 0, Math.PI * 2); g.fill();
    }
  } else if (kind === 'whaleshark') {
    g.strokeStyle = 'rgba(230,235,235,0.35)'; g.lineWidth = 1.4;
    for (let y = 10; y < H; y += 18) { g.beginPath(); g.moveTo(W * 0.02, y); g.lineTo(W * 0.48, y); g.stroke(); }
    for (let i = 0; i < 900; i++) {
      const u = onBack(), v = r();
      g.fillStyle = `rgba(240,242,240,${0.55 + r() * 0.4})`;
      g.beginPath(); g.arc(u * W, v * H, 1 + r() * 2.2, 0, Math.PI * 2); g.fill();
    }
  } else {
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(${90 + r() * 60 | 0},${80 + r() * 50 | 0},${70 + r() * 40 | 0},${r() * 0.18})`;
      g.beginPath(); g.arc(r() * W, r() * H, 2 + r() * 8, 0, Math.PI * 2); g.fill();
    }
  }
  return toTexture(c);
}

export function turtleShell() {
  const r = seeded(5);
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#4a3a22'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) {
    const cx = x * 48 + (y % 2) * 24, cy = y * 56 + 20;
    const grd = g.createRadialGradient(cx, cy, 2, cx, cy, 26);
    grd.addColorStop(0, `rgb(${150 + r() * 40 | 0},${105 + r() * 30 | 0},${50 + r() * 20 | 0})`);
    grd.addColorStop(1, '#3b2c18');
    g.fillStyle = grd;
    g.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2 + Math.PI / 6;
      g.lineTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 26);
    }
    g.closePath(); g.fill();
  }
  return toTexture(c);
}

export function dot() {
  const [c, g] = canvas(64, 64);
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  return toTexture(c, { srgb: false });
}

/** Moon disc lit for a phase (0 new, 0.5 full). Lit limb faces +x; rotate the sprite toward the sun. */
export function drawMoon(tex, phase) {
  const c = tex.image, g = c.getContext('2d');
  const S = c.width, R = S / 2 - 2;
  const img = g.createImageData(S, S);
  const ang = phase * Math.PI * 2;
  const L = [Math.sin(ang), 0, -Math.cos(ang)];
  const r = seeded(3);
  const maria = Array.from({ length: 9 }, () => [r() * 1.4 - 0.7, r() * 1.4 - 0.7, 0.15 + r() * 0.25]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const nx = (x - S / 2) / R, ny = (y - S / 2) / R;
    const d2 = nx * nx + ny * ny;
    const i = (y * S + x) * 4;
    if (d2 > 1) { img.data[i + 3] = 0; continue; }
    const nz = Math.sqrt(1 - d2);
    let lit = Math.max(0, nx * L[0] + nz * L[2]);
    lit = Math.min(1, lit * 3);
    let albedo = 0.9;
    for (const [mx, my, mr] of maria) if ((nx - mx) ** 2 + (ny - my) ** 2 < mr * mr) albedo -= 0.12;
    const v = 0.03 + lit * albedo; // faint earthshine on the dark side
    img.data[i] = 255 * v; img.data[i + 1] = 250 * v; img.data[i + 2] = 235 * v;
    img.data[i + 3] = 255 * Math.min(1, (1 - d2) * 40) * (0.25 + 0.75 * Math.min(1, lit * 4 + 0.05));
  }
  g.putImageData(img, 0, 0);
  tex.needsUpdate = true;
}

export function moonTexture() {
  const [c] = canvas(128, 128);
  return toTexture(c);
}
