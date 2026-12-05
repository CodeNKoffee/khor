// Fish of the Arabian Gulf off Dubai, each with its own body outline, fins and painted markings:
// hammour (orange-spotted grouper), sheri (spangled emperor), safi (rabbitfish), the Arabian angelfish,
// kanaad (kingfish) and schools of ooma (sardines). Bodies bend along the spine in the vertex shader.
import * as THREE from '../vendor/three.module.min.js';
import { underwater } from './underwater.js';
import { seeded } from './textures.js';

/** A material that swims: the vertex shader bends the body side to side, more towards the tail. */
export function swimMaterial(params, swim) {
  const m = underwater(new THREE.MeshStandardMaterial(params));
  m.userData.patchKey = 'swim';
  m.userData.patchVertex = (vs, shader) => {
    shader.uniforms.uSwim = swim.phase;
    shader.uniforms.uAmp = swim.amp;
    shader.uniforms.uK = swim.k;
    return 'uniform float uSwim; uniform float uAmp; uniform float uK;\n' + vs.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float fu = clamp(position.z + 0.5, 0.0, 1.0);
      transformed.x += sin(position.z * uK - uSwim) * uAmp * pow(1.0 - fu, 1.7);
    `);
  };
  return m;
}

/** Fin from [z, y] points (vertical fin) or [z, x] points when horizontal. */
export function finGeometry(points, horizontal = false) {
  const shape = new THREE.Shape(points.map(([z, v]) => new THREE.Vector2(z, v)));
  const g = new THREE.ShapeGeometry(shape, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getX(i), v = p.getY(i);
    if (horizontal) p.setXYZ(i, v, 0, z); else p.setXYZ(i, 0, v, z);
  }
  g.computeVertexNormals();
  return g;
}

// ---------- body ----------
/** Smooth interpolation through [u, value] control points (u: 0 tail .. 1 snout). */
function curve(points) {
  return (u) => {
    let i = 0;
    while (i < points.length - 2 && u > points[i + 1][0]) i++;
    const [u0, v0] = points[i], [u1, v1] = points[i + 1];
    const k = THREE.MathUtils.clamp((u - u0) / (u1 - u0), 0, 1);
    const s = k * k * (3 - 2 * k);
    return v0 + (v1 - v0) * s;
  };
}

/** A fish body one unit long: height and width outlines are given separately, so a deep, flat angelfish
 *  and a round, torpedo-shaped kingfish each get their real silhouette. The back is a little fuller than the belly. */
function outline(spec) {
  return { hh: curve(spec.height), ww: curve(spec.wide ?? spec.height.map(([u, v]) => [u, v * spec.width])), belly: spec.belly ?? 0.9, rise: curve(spec.rise ?? [[0, 0], [1, 0]]) };
}

export function bodyGeometry(spec, rings = 40, segs = 32) {
  const { hh, ww, belly, rise } = outline(spec);
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= rings; i++) {
    const u = i / rings;
    const h = hh(u), w = ww(u), y0 = rise(u);
    for (let j = 0; j <= segs; j++) {
      const th = (j / segs) * Math.PI * 2;
      const s = Math.sin(th);
      pos.push(Math.cos(th) * w, y0 + s * h * (s < 0 ? belly : 1), u - 0.5);
      uv.push(j / segs, u);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const a0 = i * (segs + 1) + j, a1 = a0 + segs + 1;
    idx.push(a0, a1, a0 + 1, a1, a1 + 1, a0 + 1);
  }
  // close both ends with a fan, so a broad snout (the whale shark's) is not an open hole
  for (const i of [0, rings]) {
    const c = pos.length / 3, u = i / rings;
    pos.push(0, rise(u), u - 0.5); uv.push(0.5, u);
    for (let j = 0; j < segs; j++) {
      const a = i * (segs + 1) + j;
      if (i === 0) idx.push(c, a + 1, a); else idx.push(c, a, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------- fins ----------
/** A fin that grows from the body outline along the back (side 1) or belly (side -1), from u0 (rear) to u1.
 *  `h` gives its height across that span. UVs run root to tip, so the ray texture follows the fin rays. */
function bodyFin(spec, { u: [u0, u1], h, sweep = 0.35 }, side, cols = 28, rows = 5) {
  const { hh, belly, rise } = outline(spec), fh = curve(h);
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= cols; i++) {
    const k = i / cols, u = u0 + (u1 - u0) * k;
    const rootY = rise(u) + side * hh(u) * (side < 0 ? belly : 1) * 0.94;
    const len = fh(k);
    for (let j = 0; j <= rows; j++) {
      const f = j / rows;
      // rays lean back towards the tail, and the membrane bows slightly
      pos.push(0, rootY + side * len * f, u - 0.5 - len * f * sweep);
      uv.push(k * 6, f);
    }
  }
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = i * (rows + 1) + j, b = a + rows + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** A fan of rays from one point: tail fins and pectoral fins. `shape` sets the length of each ray across the fan:
 *  round (hammour), forked (sheri, sardine), lunate (kingfish) or truncate (angelfish). */
function fanFin({ len, half, shape = 'round', fork = 0.4 }, cols = 30, rows = 6) {
  const ray = (a) => { // a: -1 .. 1 across the fan
    const e = Math.abs(a);
    if (shape === 'round') return 1 - 0.18 * e * e;
    if (shape === 'truncate') return 0.9 + 0.1 * e;
    if (shape === 'lunate') return (1 - fork) + fork * Math.pow(e, 0.6) * 1.15;
    return (1 - fork) + fork * e * e * 1.1; // forked
  };
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= cols; i++) {
    const a = (i / cols) * 2 - 1, th = a * half, L = len * ray(a);
    for (let j = 0; j <= rows; j++) {
      const f = j / rows;
      pos.push(0, Math.sin(th) * L * f, -Math.cos(th) * L * f);
      uv.push((i / cols) * 7, f);
    }
  }
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = i * (rows + 1) + j, b = a + rows + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// ---------- skins ----------
const W = 512, H = 256; // x: around the body (0.25 = back, 0.75 = belly); y: snout (top) to tail (bottom)
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const back = (x) => Math.cos((x / W - 0.25) * Math.PI * 2) * 0.5 + 0.5; // 1 on the back, 0 on the belly

function baseGradient(g, stops) {
  // stops: [back colour, flank colour, belly colour]
  const [a, b, c] = stops.map(hex);
  for (let x = 0; x < W; x++) {
    const k = back(x);
    const col = k > 0.5 ? b.map((v, i) => v + (a[i] - v) * ((k - 0.5) * 2) ** 0.9) : c.map((v, i) => v + (b[i] - v) * (k * 2) ** 1.4);
    g.fillStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`;
    g.fillRect(x, 0, 1, H);
  }
}

/** Overlapping scale rows, gill cover and lateral line: the details that make a fish read as a fish. */
function anatomy(g, r, { scale = 7, scaleAlpha = 0.12, lateral = 'rgba(255,255,255,0.18)', gill = 0.16 }) {
  g.lineWidth = 1;
  for (let y = H * 0.16; y < H; y += scale * 0.75) {
    for (let x = (y / scale) % 2 ? 0 : scale / 2; x < W; x += scale) {
      g.strokeStyle = `rgba(0,0,0,${scaleAlpha * (0.6 + r() * 0.6)})`;
      g.beginPath(); g.arc(x, y, scale * 0.55, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      g.strokeStyle = `rgba(255,255,255,${scaleAlpha * 0.5})`;
      g.beginPath(); g.arc(x, y - 1, scale * 0.5, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke();
    }
  }
  g.strokeStyle = lateral; g.lineWidth = 1.2;
  for (const x0 of [W * 0.11, W * 0.39]) {
    g.beginPath(); g.moveTo(x0, H * 0.17);
    for (let y = H * 0.17; y < H * 0.96; y += 8) g.lineTo(x0 + Math.sin(y * 0.05) * 1.5 + (x0 < W / 4 ? 1 : -1) * (y / H) * 6, y);
    g.stroke();
  }
  // gill cover: a curved edge across each flank behind the head
  g.strokeStyle = `rgba(0,0,0,${gill})`; g.lineWidth = 2.2;
  for (const cx of [0, W * 0.5, W]) {
    g.beginPath(); g.ellipse(cx, H * 0.06, W * 0.13, H * 0.11, 0, 0, Math.PI); g.stroke();
  }
}

function dots(g, r, n, { color, size = [1.5, 3], where = () => true, alpha = [0.6, 0.95] }) {
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H;
    if (!where(x, y)) continue;
    g.fillStyle = typeof color === 'function' ? color(r) : color;
    g.globalAlpha = alpha[0] + r() * (alpha[1] - alpha[0]);
    g.beginPath(); g.arc(x, y, size[0] + r() * (size[1] - size[0]), 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
}

const PAINT = {
  hammour(g, r) {
    baseGradient(g, ['#5b4a33', '#8a7553', '#d9cdb2']);
    g.fillStyle = 'rgba(40,28,16,0.22)'; // five oblique dark bands
    for (let i = 0; i < 5; i++) {
      const y = H * (0.22 + i * 0.15);
      for (const cx of [W * 0.12, W * 0.38]) { g.beginPath(); g.ellipse(cx, y, W * 0.11, H * 0.05, (cx < W / 4 ? 0.5 : -0.5), 0, Math.PI * 2); g.fill(); }
    }
    dots(g, r, 1500, { color: (r) => `rgb(${190 + r() * 40 | 0},${95 + r() * 35 | 0},${35 + r() * 20 | 0})`, size: [1.2, 2.6], where: (x) => back(x) > 0.18 });
    anatomy(g, r, { scale: 6, scaleAlpha: 0.08 });
  },
  sheri(g, r) {
    baseGradient(g, ['#6b6a4c', '#a9a27a', '#e4dfc8']);
    for (let y = H * 0.18; y < H * 0.95; y += 6) for (let x = 3; x < W; x += 7) { // a blue spot on each scale
      if (back(x) < 0.25 || r() < 0.35) continue;
      g.fillStyle = `rgba(${70 + r() * 40 | 0},${150 + r() * 50 | 0},${210 + r() * 40 | 0},${0.45 + r() * 0.35})`;
      g.fillRect(x + (r() - 0.5) * 2, y, 2.2, 1.6);
    }
    g.strokeStyle = 'rgba(80,170,230,0.75)'; g.lineWidth = 2; // blue streaks on the cheeks
    for (const cx of [W * 0.06, W * 0.44]) for (let k = 0; k < 4; k++) {
      g.beginPath(); g.moveTo(cx - 14 + k * 6, H * 0.02 + k * 5); g.lineTo(cx + 18 + k * 6, H * 0.12 + k * 4); g.stroke();
    }
    anatomy(g, r, { scale: 7, scaleAlpha: 0.11 });
  },
  safi(g, r) {
    baseGradient(g, ['#5d6650', '#9aa08a', '#dfe2d6']);
    dots(g, r, 900, { color: 'rgba(245,245,230,1)', size: [1, 2.2], where: (x) => back(x) > 0.2, alpha: [0.45, 0.8] });
    dots(g, r, 120, { color: 'rgba(90,75,45,1)', size: [3, 7], alpha: [0.08, 0.18] });
    anatomy(g, r, { scale: 4, scaleAlpha: 0.06, gill: 0.12 });
  },
  angelfish(g, r) {
    baseGradient(g, ['#121d3f', '#1b2b5c', '#24346a']);
    // the yellow blotch across the middle of each flank
    for (const cx of [W * 0.0, W * 0.5, W]) {
      const grd = g.createRadialGradient(cx, H * 0.47, 4, cx, H * 0.47, W * 0.2);
      grd.addColorStop(0, 'rgba(255,214,40,1)'); grd.addColorStop(0.6, 'rgba(248,196,30,0.95)'); grd.addColorStop(1, 'rgba(248,196,30,0)');
      g.fillStyle = grd; g.beginPath(); g.ellipse(cx, H * 0.47, W * 0.2, H * 0.085, 0, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(120,170,255,0.35)'; g.lineWidth = 1; // fine blue lines on the head
    for (let y = 4; y < H * 0.28; y += 5) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + Math.sin(y) * 2); g.stroke(); }
    anatomy(g, r, { scale: 4, scaleAlpha: 0.08, lateral: 'rgba(160,190,255,0.12)', gill: 0.3 });
  },
  kingfish(g, r) {
    baseGradient(g, ['#2f4659', '#b9c3c8', '#f2f4f2']);
    g.strokeStyle = 'rgba(40,55,70,0.5)'; g.lineWidth = 2; // narrow wavy bars down the flanks
    for (let y = H * 0.22; y < H * 0.95; y += 7) for (const cx of [W * 0.13, W * 0.37]) {
      g.beginPath();
      for (let k = -1; k <= 1; k += 0.25) g.lineTo(cx + k * W * 0.1, y + Math.sin(k * 6 + y) * 2.5);
      g.stroke();
    }
    anatomy(g, r, { scale: 3, scaleAlpha: 0.03, lateral: 'rgba(20,30,40,0.35)', gill: 0.18 });
  },
  sardine(g, r) {
    baseGradient(g, ['#2a5c6c', '#cfd8d8', '#f4f6f4']);
    g.fillStyle = 'rgba(230,190,90,0.45)'; // golden midline band
    g.fillRect(W * 0.08, H * 0.15, W * 0.05, H * 0.8); g.fillRect(W * 0.37, H * 0.15, W * 0.05, H * 0.8);
    anatomy(g, r, { scale: 4, scaleAlpha: 0.05, gill: 0.2 });
  },
};

PAINT.whaleshark = (g, r) => {
  baseGradient(g, ['#27404f', '#496679', '#e8ecec']);
  g.lineCap = 'round';
  // pale stripes across the head and front of the back, like the real checkerboard
  g.strokeStyle = 'rgba(226,233,230,0.55)'; g.lineWidth = 2.4;
  for (let y = H * 0.1; y < H * 0.52; y += 9) {
    for (let x = 0; x < W; x += 2) {
      if (back(x) < 0.3 || r() < 0.06) continue;
      g.beginPath(); g.moveTo(x, y + Math.sin(x * 0.08) * 1.5); g.lineTo(x + 2, y + Math.sin((x + 2) * 0.08) * 1.5); g.stroke();
    }
  }
  // pale spots over the back and flanks, each ringed a little darker
  dots(g, r, 2400, { color: 'rgb(240,242,234)', size: [1.1, 3.4], where: (x, y) => back(x) > 0.2 && y > H * 0.14, alpha: [0.75, 0.97] });
  dots(g, r, 600, { color: 'rgb(15,30,40)', size: [2.4, 4.6], where: (x, y) => back(x) > 0.3 && y > H * 0.14, alpha: [0.05, 0.12] });
  // three low ridges running down the back
  g.strokeStyle = 'rgba(14,26,34,0.45)'; g.lineWidth = 3;
  for (const dx of [-0.075, 0, 0.075]) { g.beginPath(); g.moveTo(W * (0.25 + dx), H * 0.1); g.lineTo(W * (0.25 + dx), H); g.stroke(); }
  // five gill slits on each flank, just behind the head
  g.strokeStyle = 'rgba(8,16,22,0.85)'; g.lineWidth = 3;
  for (const cx of [0, W * 0.5, W]) for (let k = 0; k < 5; k++) {
    const y = H * (0.15 + k * 0.021);
    g.beginPath(); g.moveTo(cx - W * 0.045, y + 1); g.quadraticCurveTo(cx, y - 3, cx + W * 0.045, y + 1); g.stroke();
  }
  g.fillStyle = 'rgba(8,16,22,0.5)'; g.fillRect(0, 0, W, H * 0.012); // dark rim along the lip
};

const skinCache = new Map();
function skin(kind, seed) {
  const key = kind + seed;
  if (!skinCache.has(key)) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    PAINT[kind](c.getContext('2d'), seeded(seed));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    skinCache.set(key, t);
  }
  return skinCache.get(key);
}

/** Fin membrane: the base colour with fine rays and a soft, slightly see-through edge. */
const finCache = new Map();
function finTexture(color, spots = null) {
  const key = color + (spots || '');
  if (finCache.has(key)) return finCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = seeded(77);
  g.fillStyle = color; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2.2;
  for (let x = 4; x < 128; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
  if (spots) dots(g, r, 60, { color: spots, size: [1.5, 3] });
  const fade = g.createLinearGradient(0, 0, 0, 128); // thinner, lighter membrane towards the edge
  fade.addColorStop(0, 'rgba(255,255,255,0)'); fade.addColorStop(1, 'rgba(255,255,255,0.18)');
  g.fillStyle = fade; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.flipY = false;
  finCache.set(key, t);
  return t;
}

// ---------- species ----------
// Body outlines run from the tail (u = 0) to the snout (u = 1); fin heights are in body lengths.
export const SPECIES = {
  hammour: { // orange-spotted grouper: heavy, big-headed, rounded tail
    size: [0.6, 1.0], speed: 1.2, wag: 6, count: 3,
    height: [[0, 0.04], [0.1, 0.065], [0.3, 0.125], [0.55, 0.155], [0.78, 0.155], [0.92, 0.12], [0.99, 0.06], [1, 0.02]], width: 0.7,
    fin: '#6b5638', finSpots: '#c06a2a',
    dorsal: { u: [0.16, 0.74], h: [[0, 0.01], [0.12, 0.085], [0.35, 0.08], [0.6, 0.055], [0.9, 0.05], [1, 0.01]] },
    anal: { u: [0.1, 0.32], h: [[0, 0.01], [0.3, 0.085], [0.8, 0.06], [1, 0.01]] },
    caudal: { len: 0.17, half: 0.8, shape: 'round' }, pectoral: { len: 0.15, u: 0.74 }, pelvic: { len: 0.1, u: 0.7 },
    eye: [0.9, 0.42, 0.024],
  },
  sheri: { // spangled emperor: deep body, sloping forehead, forked tail, blue spots
    size: [0.4, 0.55], speed: 1.5, wag: 7, count: 3,
    height: [[0, 0.035], [0.1, 0.055], [0.3, 0.14], [0.55, 0.19], [0.75, 0.185], [0.9, 0.13], [0.98, 0.05], [1, 0.02]], width: 0.42,
    rise: [[0, 0], [0.7, 0.01], [1, -0.03]], fin: '#8c8460',
    dorsal: { u: [0.16, 0.72], h: [[0, 0.01], [0.12, 0.08], [0.6, 0.07], [0.9, 0.065], [1, 0.01]] },
    anal: { u: [0.1, 0.3], h: [[0, 0.01], [0.3, 0.08], [1, 0.01]] },
    caudal: { len: 0.21, half: 0.85, shape: 'fork', fork: 0.45 }, pectoral: { len: 0.18, u: 0.73 }, pelvic: { len: 0.1, u: 0.68 },
    eye: [0.87, 0.4, 0.026],
  },
  safi: { // rabbitfish: flat oval body, long low spiny fins, pale spots
    size: [0.25, 0.35], speed: 1.4, wag: 8, count: 4,
    height: [[0, 0.035], [0.1, 0.065], [0.3, 0.17], [0.55, 0.22], [0.78, 0.19], [0.93, 0.1], [1, 0.025]], width: 0.3,
    fin: '#8c9479',
    dorsal: { u: [0.1, 0.86], h: [[0, 0.01], [0.06, 0.07], [0.5, 0.06], [0.95, 0.05], [1, 0.01]] },
    anal: { u: [0.08, 0.55], h: [[0, 0.01], [0.08, 0.065], [0.9, 0.05], [1, 0.01]] },
    caudal: { len: 0.17, half: 0.8, shape: 'fork', fork: 0.25 }, pectoral: { len: 0.13, u: 0.75 },
    eye: [0.88, 0.45, 0.03],
  },
  angelfish: { // Arabian angelfish: deep navy disc, yellow bar, trailing fins, pale tail
    size: [0.3, 0.4], speed: 1.0, wag: 6, count: 2,
    height: [[0, 0.05], [0.1, 0.1], [0.28, 0.27], [0.5, 0.33], [0.72, 0.3], [0.88, 0.2], [0.97, 0.08], [1, 0.03]], width: 0.2,
    fin: '#1a275a', tailColor: '#e9e4c8',
    dorsal: { u: [0.02, 0.74], h: [[0, 0.02], [0.1, 0.32], [0.3, 0.2], [0.75, 0.1], [1, 0.01]], sweep: 0.6 },
    anal: { u: [0.03, 0.5], h: [[0, 0.02], [0.12, 0.28], [0.5, 0.14], [1, 0.01]], sweep: 0.6 },
    caudal: { len: 0.15, half: 0.65, shape: 'truncate' }, pectoral: { len: 0.12, u: 0.76 }, pelvic: { len: 0.12, u: 0.72 },
    eye: [0.88, 0.5, 0.03],
  },
  kingfish: { // kanaad (narrow-barred Spanish mackerel): sleek, silver, crescent tail
    size: [1.0, 1.4], speed: 2.3, wag: 5, count: 2, turn: 1.6,
    height: [[0, 0.012], [0.08, 0.02], [0.35, 0.08], [0.62, 0.09], [0.85, 0.07], [0.97, 0.03], [1, 0.008]], width: 0.72,
    fin: '#3c5163',
    dorsal: { u: [0.5, 0.76], h: [[0, 0.005], [0.15, 0.03], [0.85, 0.065], [1, 0.005]] },
    second: { u: [0.3, 0.42], h: [[0, 0.005], [0.45, 0.06], [1, 0.005]], sweep: 0.5 },
    anal: { u: [0.28, 0.4], h: [[0, 0.005], [0.45, 0.055], [1, 0.005]], sweep: 0.5 },
    caudal: { len: 0.2, half: 1.05, shape: 'lunate', fork: 0.75 }, pectoral: { len: 0.12, u: 0.78 },
    eye: [0.93, 0.35, 0.018],
  },
  sardine: { // ooma (sardine): small, silver, forked tail
    size: [0.14, 0.18], speed: 2.4, wag: 11,
    height: [[0, 0.02], [0.15, 0.045], [0.5, 0.09], [0.75, 0.085], [0.92, 0.05], [1, 0.012]], width: 0.5,
    fin: '#9fb3b5',
    dorsal: { u: [0.45, 0.6], h: [[0, 0.005], [0.6, 0.06], [1, 0.005]] },
    anal: { u: [0.12, 0.25], h: [[0, 0.005], [0.5, 0.03], [1, 0.005]] },
    caudal: { len: 0.18, half: 0.8, shape: 'fork', fork: 0.55 }, pectoral: { len: 0.1, u: 0.8 },
    eye: [0.9, 0.3, 0.03],
  },
};

const geoCache = new Map();
const eyeMats = {
  iris: new THREE.MeshStandardMaterial({ color: 0xc9a54a, roughness: 0.25 }),
  pupil: new THREE.MeshStandardMaterial({ color: 0x030303, roughness: 0.05, metalness: 0.5 }),
};

/** Build one fish of the given species into `group`. `swim` holds the shared bending uniforms. */
export function buildFish(kind, group, swim, seed) {
  const sp = SPECIES[kind];
  const o = outline(sp);
  if (!geoCache.has(kind)) {
    const pect = fanFin({ len: sp.pectoral.len, half: 0.45, shape: 'round' });
    geoCache.set(kind, {
      body: bodyGeometry(sp),
      caudal: fanFin(sp.caudal), dorsal: bodyFin(sp, sp.dorsal, 1),
      second: sp.second && bodyFin(sp, sp.second, 1), anal: sp.anal && bodyFin(sp, sp.anal, -1),
      pect, pelvic: sp.pelvic && fanFin({ len: sp.pelvic.len, half: 0.3, shape: 'round' }),
    });
  }
  const geo = geoCache.get(kind);
  const shiny = kind === 'kingfish' || kind === 'sardine';
  const body = swimMaterial({ map: skin(kind, seed % 3), roughness: shiny ? 0.3 : 0.5, metalness: kind === 'sardine' ? 0.35 : 0.05 }, swim);
  const finParams = (color) => ({ map: finTexture(color, kind === 'hammour' ? sp.finSpots : null), roughness: 0.7, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false });
  const fin = swimMaterial(finParams(sp.fin), swim);
  const tail = sp.tailColor ? swimMaterial(finParams(sp.tailColor), swim) : fin;
  const pectMat = swimMaterial({ ...finParams(sp.fin), opacity: 0.55 }, swim);
  group.add(new THREE.Mesh(geo.body, body));
  const caudal = new THREE.Mesh(geo.caudal, tail);
  caudal.position.z = -0.49; caudal.position.y = o.rise(0);
  group.add(caudal, new THREE.Mesh(geo.dorsal, fin));
  if (geo.second) group.add(new THREE.Mesh(geo.second, fin));
  if (geo.anal) group.add(new THREE.Mesh(geo.anal, fin));
  const pu = sp.pectoral.u, pz = pu - 0.5, py = o.rise(pu) - o.hh(pu) * 0.25, px = o.ww(pu) * 0.95;
  const [eu, eyFrac, er] = sp.eye, ez = eu - 0.5;
  const ey = o.rise(eu) + o.hh(eu) * eyFrac, ex = o.ww(eu) * Math.sqrt(1 - eyFrac * eyFrac) * 0.92;
  [-1, 1].forEach((s) => {
    const p = new THREE.Mesh(geo.pect, pectMat); // pectoral fins: low on the flank, swept back and out
    p.position.set(s * px, py, pz); p.rotation.set(0.25, s * 0.55, s * 0.35);
    group.add(p);
    if (geo.pelvic) {
      const v = new THREE.Mesh(geo.pelvic, fin);
      const vu = sp.pelvic.u;
      v.position.set(s * o.ww(vu) * 0.3, o.rise(vu) - o.hh(vu) * o.belly * 0.9, vu - 0.5); v.rotation.set(-0.5, s * 0.2, 0);
      group.add(v);
    }
    const iris = new THREE.Mesh(new THREE.SphereGeometry(er, 14, 10), eyeMats.iris);
    iris.position.set(s * ex, ey, ez); iris.scale.x = 0.35;
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(er * 0.6, 12, 8), eyeMats.pupil);
    pupil.position.set(s * (ex + er * 0.12), ey, ez); pupil.scale.x = 0.3;
    group.add(iris, pupil);
  });
  const mu = 0.985;
  const mr = Math.max(o.ww(mu) * 0.9, 0.009);
  addMouth(group, [0, o.rise(mu) - o.hh(mu) * 0.1, 0.5 - mr * 0.5], [mr, Math.max(o.hh(mu) * 1.2, 0.014), mr * 0.9]);
  return sp;
}


// ---------- mouths and the shark ----------
const mouthGeo = new THREE.SphereGeometry(1, 14, 10);
const mouthMat = underwater(new THREE.MeshStandardMaterial({ color: 0x2a0d12, roughness: 0.9, side: THREE.DoubleSide }));

/** A dark gape at the snout that stays hidden until the fish bites. `size` is [half-width, full height, depth]. */
function addMouth(group, [x, y, z], size) {
  const mesh = new THREE.Mesh(mouthGeo, mouthMat);
  mesh.position.set(x, y, z);
  mesh.visible = false;
  mesh.renderOrder = 1;
  group.add(mesh);
  group.userData.mouth = { mesh, size };
}

/** Opens the mouth: 0 closed, 1 wide open. Does nothing for a creature without one. */
export function setMouth(group, open) {
  const m = group.userData.mouth;
  if (!m) return;
  m.mesh.visible = open > 0.03;
  m.mesh.scale.set(m.size[0], m.size[1] * open, m.size[2]);
}

/** The whale shark: broad flat head, terminal mouth, five gill slits, three back ridges, pale spots and a
 *  tall asymmetric tail. One unit long like the other fish; the scene scales it to 11 m. */
export function buildWhaleShark(group, swim) {
  const spec = {
    height: [[0, 0.014], [0.1, 0.032], [0.3, 0.078], [0.5, 0.1], [0.7, 0.105], [0.86, 0.085], [0.96, 0.05], [1, 0.03]],
    wide: [[0, 0.012], [0.1, 0.026], [0.3, 0.07], [0.5, 0.1], [0.7, 0.112], [0.85, 0.13], [0.95, 0.14], [1, 0.12]],
    belly: 0.78,
  };
  const o = outline(spec);
  const body = swimMaterial({ map: skin('whaleshark', 3), roughness: 0.62 }, swim);
  const finMat = (opacity = 1) => swimMaterial({ map: finTexture('#38526a', '#dfe6e4'), roughness: 0.7, side: THREE.DoubleSide, transparent: opacity < 1, opacity }, swim);
  const fin = finMat();
  group.add(new THREE.Mesh(bodyGeometry(spec, 64, 40), body));
  // dorsal fins and a small anal fin grow from the body outline
  group.add(new THREE.Mesh(bodyFin(spec, { u: [0.46, 0.6], h: [[0, 0.004], [0.2, 0.075], [0.55, 0.115], [1, 0.01]], sweep: 0.95 }, 1), fin));
  group.add(new THREE.Mesh(bodyFin(spec, { u: [0.2, 0.25], h: [[0, 0.004], [0.5, 0.04], [1, 0.004]], sweep: 0.7 }, 1), fin));
  group.add(new THREE.Mesh(bodyFin(spec, { u: [0.15, 0.19], h: [[0, 0.004], [0.5, 0.035], [1, 0.004]], sweep: 0.7 }, -1), fin));
  // tail: a tall upper lobe, a shorter lower one
  group.add(new THREE.Mesh(finGeometry([[-0.49, 0.02], [-0.58, 0.1], [-0.76, 0.3], [-0.66, 0.12], [-0.61, 0.02], [-0.64, -0.06], [-0.69, -0.15], [-0.57, -0.07], [-0.49, -0.02]]), fin));
  // pectorals: long swept-back wings, drooping a little
  const pect = finGeometry([[0.0, 0.0], [-0.03, 0.06], [-0.1, 0.17], [-0.17, 0.22], [-0.14, 0.1], [-0.09, 0.03], [-0.05, 0.0]], true);
  const pu = 0.76;
  [-1, 1].forEach((k) => {
    const p = new THREE.Mesh(pect, fin);
    p.position.set(k * o.ww(pu) * 0.9, o.rise(pu) - o.hh(pu) * 0.5, pu - 0.5);
    p.scale.x = k; p.rotation.z = k * -0.28;
    group.add(p);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 10, 8), eyeMats.pupil); // small eyes at the corners of the head
    eye.position.set(k * o.ww(0.965) * 0.97, o.hh(0.965) * 0.15, 0.465);
    group.add(eye);
  });
  addMouth(group, [0, -o.hh(1) * 0.15, 0.497], [0.105, 0.04, 0.03]);
}
