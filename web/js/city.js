// Dubai skyline and harbour, built at real-world scale (metres). The camera stands just offshore,
// looking south-east across the Gulf; downtown is ~4.5 km away and softened by coastal haze.
import * as THREE from '../vendor/three.module.min.js';
import { facade, seeded } from './textures.js';

function scaleUV(geo, su, sv) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geo;
}

/** Joins simple geometries (position, normal, uv) into one, so many small parts cost a single draw call. */
function mergeGeometries(list) {
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const size = parts[0].attributes[name].itemSize;
    const arr = new Float32Array(parts.reduce((n, g) => n + g.attributes[name].count * size, 0));
    let o = 0;
    for (const g of parts) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  return out;
}

function twist(geo, turns) {
  const p = geo.attributes.position;
  geo.computeBoundingBox();
  const h = geo.boundingBox.max.y - geo.boundingBox.min.y, y0 = geo.boundingBox.min.y;
  for (let i = 0; i < p.count; i++) {
    const a = ((p.getY(i) - y0) / h) * turns;
    const x = p.getX(i), z = p.getZ(i);
    p.setXYZ(i, x * Math.cos(a) - z * Math.sin(a), p.getY(i), x * Math.sin(a) + z * Math.cos(a));
  }
  geo.computeVertexNormals();
  return geo;
}

/** Burj Al Arab, 321 m: two glass wings in a V that meet at the mast, a white fabric sail across the open side,
 *  white X-braced exoskeleton trusses along the curve, the helipad and the cantilevered sky restaurant. */
function burjAlArab() {
  const group = new THREE.Group();
  const front = (t) => { // the sail's curved leading edge, base to crown: [distance from the mast, height]
    const a = [128, 0], c = [150, 185], b = [14, 296], k = 1 - t;
    return [k * k * a[0] + 2 * k * t * c[0] + t * t * b[0], k * k * a[1] + 2 * k * t * c[1] + t * t * b[1]];
  };
  const spread = (x) => 6 + x * 0.36; // half-width of the V's open side at that depth
  const levels = 56;
  const wingPos = [], wingUV = [], memPos = [], memUV = [], idx = [], midx = [];
  const cols = 10;
  for (let i = 0; i <= levels; i++) {
    const [x, y] = front(i / levels), w = spread(x);
    for (const side of [-1, 1]) for (let j = 0; j <= cols; j++) { // glass wing from the mast to the sail edge
      const f = j / cols;
      wingPos.push(x * f, y, side * w * f);
      wingUV.push(f * 6 * (side > 0 ? 1 : -1), y / 18);
    }
    for (let j = 0; j <= 16; j++) { // fabric sail, bowed outward between the wing tips
      const f = j / 16;
      memPos.push(x + Math.sin(f * Math.PI) * (3 + w * 0.14), y, -w + 2 * w * f);
      memUV.push(f, y / 300);
    }
  }
  const row = (cols + 1) * 2;
  for (let i = 0; i < levels; i++) for (let s = 0; s < 2; s++) for (let j = 0; j < cols; j++) {
    const a0 = i * row + s * (cols + 1) + j, a1 = a0 + row;
    idx.push(a0, a1, a0 + 1, a1, a1 + 1, a0 + 1);
  }
  for (let i = 0; i < levels; i++) for (let j = 0; j < 16; j++) {
    const a0 = i * 17 + j, a1 = a0 + 17;
    midx.push(a0, a1, a0 + 1, a1, a1 + 1, a0 + 1);
  }
  const mk = (pos, uv, index) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index); g.computeVertexNormals();
    return g;
  };
  const glass = facade(12, { tint: '#7d95a3', warm: 0.95, density: 0.32, cols: 14, rows: 30 });
  const wings = new THREE.MeshStandardMaterial({ map: glass.map, emissiveMap: glass.emissive, emissive: 0xffffff, emissiveIntensity: 0,
    roughness: 0.35, metalness: 0.35, side: THREE.DoubleSide, envMapIntensity: 0.8 });
  const membrane = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, emissive: 0xdfe8ff, emissiveIntensity: 0, roughness: 0.6, side: THREE.DoubleSide });
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.45, metalness: 0.2 });
  group.add(new THREE.Mesh(mk(wingPos, wingUV, idx), wings), new THREE.Mesh(mk(memPos, memUV, midx), membrane));

  // exoskeleton: X-braced trusses running up the curve on both wings, just behind the sail edge
  const strut = new THREE.CylinderGeometry(1, 1, 1, 6);
  const members = [];
  const edge = (t, side, inset) => { const [x, y] = front(t), w = spread(x); return new THREE.Vector3(x * (1 - inset), y, side * (w * (1 - inset) + 2.5)); };
  for (const side of [-1, 1]) {
    const n = 16;
    for (let i = 0; i < n; i++) {
      const t0 = i / n * 0.93, t1 = (i + 1) / n * 0.93;
      const o0 = edge(t0, side, 0), o1 = edge(t1, side, 0), i0 = edge(t0, side, 0.2), i1 = edge(t1, side, 0.2);
      members.push([o0, o1, 2.2], [i0, i1, 1.6], [o0, i1, 1.3], [i0, o1, 1.3]);
    }
  }
  // the mast: the spine at the back, rising above the roof
  members.push([new THREE.Vector3(-0.5, 0, 0), new THREE.Vector3(0.5, 321, 0), 3.4]);
  const trusses = new THREE.InstancedMesh(strut, white, members.length);
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), m = new THREE.Matrix4(), d = new THREE.Vector3();
  members.forEach(([a, b, r], i) => {
    d.subVectors(b, a); const len = d.length();
    q.setFromUnitVectors(up, d.normalize());
    m.compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(r, len, r));
    trusses.setMatrixAt(i, m);
  });
  group.add(trusses);

  // helipad on one side near the crown, and the sky restaurant cantilevered from the other
  const [hx, hy] = front(0.72);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 1.6, 28), white);
  pad.position.set(hx * 0.55, hy, -(spread(hx) * 0.55 + 16));
  const padArm = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 18), white);
  padArm.position.set(hx * 0.55, hy - 3, -(spread(hx) * 0.55 + 6));
  const pod = new THREE.Mesh(new THREE.CapsuleGeometry(6, 30, 6, 16), white);
  pod.rotation.z = Math.PI / 2; pod.position.set(26, 200, spread(26) + 7);
  group.add(pad, padArm, pod);

  // island and podium
  const island = new THREE.Mesh(new THREE.CylinderGeometry(78, 90, 4, 40), new THREE.MeshStandardMaterial({ color: 0xcfc2a2, roughness: 1 }));
  island.position.set(60, 0.5, 0);
  const podium = new THREE.Mesh(new THREE.CylinderGeometry(58, 62, 12, 40), white);
  podium.position.set(60, 6, 0);
  group.add(island, podium);
  return { group, membrane, wings };
}

export function buildCity(scene) {
  const r = seeded(2025);
  const city = new THREE.Group();
  scene.add(city);
  const glowMaterials = [];

  const glass = (seed, tint, opts = {}) => {
    const f = facade(seed, { tint, ...opts });
    const m = new THREE.MeshStandardMaterial({
      map: f.map, emissiveMap: f.emissive, emissive: 0xffffff, emissiveIntensity: 0,
      metalness: opts.metal ?? 0.55, roughness: opts.rough ?? 0.16, envMapIntensity: 1.1,
    });
    glowMaterials.push(m);
    return m;
  };
  const mats = [
    glass(1, '#2f4654', { metal: 0.8, rough: 0.12 }), glass(2, '#43606c', { metal: 0.75, rough: 0.14 }),
    glass(3, '#25333c', { density: 0.3, metal: 0.85, rough: 0.1 }), glass(4, '#5a676d', { warm: 0.4, metal: 0.7 }),
    glass(5, '#8a7f6e', { metal: 0.1, rough: 0.6, density: 0.45 }),
    glass(6, '#a39580', { metal: 0.05, rough: 0.75, density: 0.5, warm: 0.9 }),
  ];
  const lowMat = glass(8, '#7d725f', { metal: 0, rough: 0.9, density: 0.18, warm: 0.95, cols: 12, rows: 8 });
  const pick = () => mats[(r() * mats.length) | 0];

  const tower = (x, z, w, d, h, kind, mat = pick()) => {
    let geo;
    if (kind === 'cyl') geo = new THREE.CylinderGeometry(w / 2, w / 2, h, 28, 1);
    else if (kind === 'oval') geo = new THREE.CylinderGeometry(w / 2, w / 2.4, h, 28, 1).scale(1, 1, d / w);
    else if (kind === 'twist') geo = twist(new THREE.BoxGeometry(w, h, d, 1, 24, 1), Math.PI / 2);
    else if (kind === 'taper') geo = new THREE.CylinderGeometry(w * 0.42, w * 0.7, h, 4, 1).rotateY(Math.PI / 4);
    else geo = new THREE.BoxGeometry(w, h, d);
    scaleUV(geo, Math.max(w, d) / 38, h / 192);
    geo.translate(0, h / 2, 0);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, 0, z);
    m.rotation.y = (r() - 0.5) * 0.8;
    city.add(m);
    if (kind === 'stepped') {
      const top = tower(x, z, w * 0.7, d * 0.7, h * 0.25, 'box', mat);
      top.position.y = h;
      top.rotation.y = m.rotation.y;
    }
    if (h > 260 && r() < 0.5) { // crown spire
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.8, h * 0.12, 8), steel);
      s.position.set(x, h + h * 0.06, z);
      city.add(s);
    }
    return m;
  };

  const steel = new THREE.MeshStandardMaterial({ color: 0xc9d1d6, metalness: 0.9, roughness: 0.25 });
  const kinds = ['box', 'box', 'cyl', 'oval', 'taper', 'stepped', 'box'];

  // --- land, haze-blue in the distance ---
  const land = new THREE.Mesh(
    new THREE.PlaneGeometry(40000, 20000).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xb3a487, roughness: 1 }));
  land.position.set(0, 0.6, -2600 - 10000);
  city.add(land);
  const beach = new THREE.Mesh(
    new THREE.PlaneGeometry(40000, 140).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xe0cfa8, roughness: 1 }));
  beach.position.set(0, 0.35, -2560);
  city.add(beach);

  // low-rise city fabric (one draw call)
  const lowGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  scaleUV(lowGeo, 1, 0.2);
  const low = new THREE.InstancedMesh(lowGeo, lowMat, 1100);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < low.count; i++) {
    dummy.position.set((r() - 0.5) * 9000, 0, -2650 - r() * 3200);
    dummy.scale.set(20 + r() * 50, 6 + Math.pow(r(), 3) * 36, 20 + r() * 50);
    dummy.rotation.y = (r() - 0.5) * 0.4;
    dummy.updateMatrix();
    low.setMatrixAt(i, dummy.matrix);
  }
  city.add(low);

  // --- downtown around the Burj ---
  for (let i = 0; i < 55; i++) {
    const x = -950 + r() * 2200, z = -4100 - r() * 800;
    if (Math.hypot(x - 380, z + 4600) < 140) continue;
    const near = Math.max(0, 1 - Math.hypot(x - 380, z + 4600) / 1300);
    tower(x, z, 26 + r() * 28, 24 + r() * 28, 70 + Math.pow(r(), 1.6) * 170 + near * 140, kinds[(r() * kinds.length) | 0]);
  }
  // --- marina cluster, right ---
  for (let i = 0; i < 40; i++) {
    tower(1150 + r() * 950, -3000 - r() * 650, 22 + r() * 20, 22 + r() * 20, 90 + Math.pow(r(), 1.4) * 230, kinds[(r() * kinds.length) | 0]);
  }
  tower(1600, -3150, 34, 34, 306, 'twist', mats[1]); // a twisting marina tower
  // --- mid-rise, left (older Dubai) ---
  for (let i = 0; i < 60; i++) {
    tower(-2600 + r() * 1700, -3700 - r() * 1100, 26 + r() * 30, 22 + r() * 30, 40 + r() * 150, kinds[(r() * 3) | 0]);
  }

  // --- Burj Khalifa: Y-shaped plan, setbacks that spiral round the three wings, spire to 828 m ---
  const burjMat = glass(9, '#8fa3ad', { metal: 0.75, rough: 0.12, density: 0.22, cols: 32, rows: 64 });
  const burj = new THREE.Group();
  burj.position.set(380, 0, -4600);
  burj.rotation.y = 0.35;
  const core = new THREE.Mesh(scaleUV(new THREE.CylinderGeometry(9, 15, 600, 6), 1.5, 3), burjMat);
  core.position.y = 300;
  burj.add(core);
  const trim = []; // mechanical-floor bands and nose fins, merged into one mesh
  const place = (geo, x, y, z, ry = 0) => trim.push(geo.rotateY(ry).translate(x, y, z));
  const MECH = [42, 112, 178, 244, 306, 368, 424, 478, 528, 566]; // the darker service floors that ring the tower
  for (let w = 0; w < 3; w++) {
    const a = (w / 3) * Math.PI * 2;
    for (let k = 0; k < 9; k++) {
      const reach = 38 * (1 - k / 9.6);
      // each wing steps back a third of a step after the one before, so the setbacks spiral upward
      const h = 585 * Math.pow((k + 1 + (2 - w) / 3) / (9 + 2 / 3), 0.92);
      const wid = 17 * (1 - k * 0.045);
      const g = scaleUV(new THREE.BoxGeometry(reach, h, wid), reach / 38, h / 192);
      const m = new THREE.Mesh(g, burjMat);
      m.position.set(Math.cos(a) * reach / 2, h / 2, Math.sin(a) * reach / 2);
      m.rotation.y = -a;
      burj.add(m);
      const cap = new THREE.Mesh(scaleUV(new THREE.CylinderGeometry(wid / 2, wid / 2, h, 16), 0.6, h / 192), burjMat);
      cap.position.set(Math.cos(a) * reach, h / 2, Math.sin(a) * reach);
      burj.add(cap);
      for (const y of MECH) if (y < h - 4) { // a band round the wing's nose at each service floor
        place(new THREE.CylinderGeometry(wid / 2 + 0.45, wid / 2 + 0.45, 2.6, 16, 1, true), Math.cos(a) * reach, y, Math.sin(a) * reach);
      }
      for (const side of [-1, 1]) { // vertical stainless fins down the nose, as on the real cladding
        const fx = Math.cos(a) * reach + Math.cos(a + side * 1.1) * (wid / 2), fz = Math.sin(a) * reach + Math.sin(a + side * 1.1) * (wid / 2);
        place(new THREE.BoxGeometry(0.7, h - 2, 1.4), fx, (h - 2) / 2, fz, -a);
      }
      if (k === 0) place(new THREE.BoxGeometry(reach * 2.1, 6, wid + 4), Math.cos(a) * reach / 2, 3, Math.sin(a) * reach / 2, -a); // podium plinth
    }
  }
  const spireSegs = [[585, 660, 7, 5], [660, 740, 5, 3], [740, 800, 3, 1.6], [800, 828, 1.6, 0.4]];
  for (const [y0, y1, rb, rt] of spireSegs) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, y1 - y0, 12), steel);
    s.position.y = (y0 + y1) / 2;
    burj.add(s);
  }
  for (let y = 596; y < 790; y += 11) { // the spire's lattice rings, tighter as it narrows
    const rr = y < 660 ? 7 - (y - 585) / 75 * 2 : y < 740 ? 5 - (y - 660) / 80 * 2 : 3 - (y - 740) / 60 * 1.4;
    place(new THREE.TorusGeometry(rr + 0.5, 0.35, 4, 16).rotateX(Math.PI / 2), 0, y, 0);
  }
  place(new THREE.CylinderGeometry(9.5, 11, 8, 12), 0, 586, 0); // crown where the spire meets the tower
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xaab4ba, metalness: 0.95, roughness: 0.3 });
  burj.add(new THREE.Mesh(mergeGeometries(trim), trimMat));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(8, 0.2, 0.1) }));
  beacon.position.y = 829;
  burj.add(beacon);
  const aviation = new THREE.Group(); // red obstruction lights at a few heights, blinking with the beacon
  const redMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.15, 0.08) });
  for (const [y, k] of [[244, 3], [424, 5], [585, 9]]) for (let w = 0; w < 3; w++) {
    const a = (w / 3) * Math.PI * 2, reach = 38 * (1 - Math.min(8, k) / 9.6) + 8 * (1 - k * 0.045);
    const l = new THREE.Mesh(new THREE.SphereGeometry(1.4, 6, 4), redMat);
    l.position.set(Math.cos(a) * reach, y, Math.sin(a) * reach);
    aviation.add(l);
  }
  burj.add(aviation);
  city.add(burj);

  // The light show: a gradient of the occasion's colours that rolls up the tower in soft waves,
  // like the real Burj's LED facade, instead of the whole tower flashing one colour after another.
  const SHOW_MAX = 6;
  const showU = {
    uShow: { value: 0 }, uShowTime: { value: 0 }, uShowI: { value: 0 }, uShowN: { value: 2 },
    uShowCols: { value: Array.from({ length: SHOW_MAX }, () => new THREE.Color()) },
  };
  burjMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, showU);
    shader.vertexShader = 'varying float vBurjH;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n  vBurjH = (modelMatrix * vec4(transformed, 1.0)).y;');
    shader.fragmentShader = `varying float vBurjH;
uniform float uShow, uShowTime, uShowI, uShowN;
uniform vec3 uShowCols[${SHOW_MAX}];
` + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  if (uShow > 0.5) {
    float h = clamp(vBurjH / 600.0, 0.0, 1.0);
    // slide slowly along the palette, showing about two neighbouring colours at a time, never the whole rainbow
    float x = abs(fract((h * 0.34 + uShowTime * 0.03) * 0.5) * 2.0 - 1.0) * (uShowN - 1.0);
    int i = int(floor(x));
    vec3 c = mix(uShowCols[i], uShowCols[min(i + 1, int(uShowN) - 1)], smoothstep(0.0, 1.0, fract(x)));
    float wave = 0.5 + 0.5 * sin((h * 3.2 - uShowTime * 0.45) * 6.2831853);
    totalEmissiveRadiance = c * uShowI * (0.35 + 0.65 * wave * wave);
  }`);
  };
  burjMat.customProgramCacheKey = () => 'burj-led-show';

  // --- Emirates Towers: triangular pair ---
  const triMat = mats[3];
  [[-520, -4250, 355], [-440, -4320, 309]].forEach(([x, z, h]) => {
    const m = new THREE.Mesh(scaleUV(new THREE.CylinderGeometry(22, 30, h, 3).translate(0, h / 2, 0), 1.4, h / 192), triMat);
    m.position.set(x, 0, z); m.rotation.y = 0.6;
    city.add(m);
  });

  // --- Museum of the Future: silver torus on a green mound ---
  const museum = new THREE.Mesh(new THREE.TorusGeometry(30, 13, 24, 48), new THREE.MeshStandardMaterial({ color: 0xd8dde0, metalness: 1, roughness: 0.18 }));
  museum.scale.set(1, 1.25, 0.75);
  museum.position.set(-330, 52, -4180);
  museum.rotation.y = 0.5;
  city.add(museum);

  // --- Dubai Frame: two gold towers with a bridge ---
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4a94a, metalness: 1, roughness: 0.28 });
  const frame = new THREE.Group();
  [-48, 48].forEach((x) => { const t = new THREE.Mesh(new THREE.BoxGeometry(24, 150, 22).translate(0, 75, 0), gold); t.position.x = x; frame.add(t); });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(120, 18, 22), gold); bridge.position.y = 141; frame.add(bridge);
  frame.position.set(-1500, 0, -4500); frame.rotation.y = 0.15;
  city.add(frame);

  // --- Burj Al Arab, on its own island ---
  const baa = burjAlArab();
  const sailMat = baa.membrane;
  glowMaterials.push(baa.wings);
  baa.group.position.set(1100, 0, -3900); baa.group.rotation.y = -0.55; // in front of the skyline, in its own gap
  city.add(baa.group);

  // --- promenade lights along the beach (they reflect in the sea at night) ---
  const lightCount = 600;
  const lp = new Float32Array(lightCount * 3), lc = new Float32Array(lightCount * 3);
  for (let i = 0; i < lightCount; i++) {
    lp[i * 3] = -5000 + (i / lightCount) * 10000 + (r() - 0.5) * 8;
    lp[i * 3 + 1] = 6 + r() * 4;
    lp[i * 3 + 2] = -2560 - r() * 50;
    const warm = r() < 0.8;
    lc[i * 3] = warm ? 1 : 0.8; lc[i * 3 + 1] = warm ? 0.62 : 0.85; lc[i * 3 + 2] = warm ? 0.3 : 1;
  }
  const lightGeo = new THREE.BufferGeometry();
  lightGeo.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  lightGeo.setAttribute('color', new THREE.BufferAttribute(lc, 3));
  const lightMat = new THREE.PointsMaterial({ size: 7, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  city.add(new THREE.Points(lightGeo, lightMat));

  const showColor = new THREE.Color();
  const burjWindows = burjMat.emissiveMap;
  let ledFacade = false;
  return {
    burj,
    /** night: 0 day .. 1 night. show: optional colours for a Burj light show. */
    update(t, night, show, beat = 0) {
      const glow = Math.pow(night, 1.5);
      for (const m of glowMaterials) m.emissiveIntensity = glow * 1.15;
      lightMat.opacity = glow;
      beacon.visible = night > 0.2 && (t % 1.6) < 0.25;
      aviation.visible = night > 0.2 && ((t + 0.8) % 1.6) < 0.25;
      const showing = !!(show && show.length && night > 0.3);
      if (showing !== ledFacade) { // the whole facade lights up for a show, like the real Burj's LEDs
        ledFacade = showing;
        burjMat.emissiveMap = showing ? null : burjWindows;
        burjMat.needsUpdate = true;
      }
      showU.uShow.value = showing ? 1 : 0;
      if (showing) {
        const n = Math.min(SHOW_MAX, show.length);
        for (let i = 0; i < n; i++) showU.uShowCols.value[i].set(show[i]);
        if (n === 1) showU.uShowCols.value[1].set(show[0]);
        showU.uShowN.value = Math.max(2, n);
        showU.uShowTime.value = t;
        showU.uShowI.value = glow * (1.1 + beat * 0.9);
        // the Burj Al Arab's sail takes the colour at the middle of the gradient, so the two stay in step
        const x = Math.abs((((0.17 + t * 0.03) * 0.5) % 1) * 2 - 1) * (Math.max(2, n) - 1);
        const i = Math.floor(x), c = showU.uShowCols.value;
        showColor.copy(c[i]).lerp(c[Math.min(i + 1, Math.max(2, n) - 1)], x - i);
        sailMat.emissive.copy(showColor);
        sailMat.emissiveIntensity = glow * 1.6;
      } else {
        burjMat.emissive.set(0xffffff);
        sailMat.emissive.set(0xdfe8ff);
        sailMat.emissiveIntensity = glow * 0.2;
      }
    },
  };
}

// ---------- boats ----------
function dhow(r) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.8 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a2818, roughness: 0.9 });
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-9, 2.2); hullShape.quadraticCurveTo(-8.5, -0.6, -5, -1.2);
  hullShape.lineTo(6, -1.2); hullShape.quadraticCurveTo(9.5, 0, 11, 3.4); hullShape.lineTo(-9, 2.2);
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(hullShape, { depth: 5, bevelEnabled: true, bevelSize: 0.8, bevelThickness: 1.2, bevelSegments: 3 }).translate(0, 0, -2.5), wood);
  hull.rotation.y = Math.PI / 2;
  g.add(hull);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(4, 2.2, 6), dark); cabin.position.set(0, 3.2, 4); g.add(cabin);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 15, 8), dark); mast.position.y = 9; g.add(mast);
  const sailShape = new THREE.Shape();
  sailShape.moveTo(-1, 0); sailShape.lineTo(1, 0); sailShape.lineTo(0.4, 13); sailShape.lineTo(-1, 0);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), new THREE.MeshStandardMaterial({ color: 0xe9dfc8, roughness: 0.9, side: THREE.DoubleSide }));
  sail.scale.set(5.5, 1, 1); sail.position.set(0, 3, 0); sail.rotation.y = Math.PI / 2 + 0.3; sail.rotation.z = 0.18;
  g.add(sail);
  const lanterns = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.2, 0.6) }));
    l.position.set(0, 14 - i * 1.6 - Math.sin(i / 6 * Math.PI) * 1.2, -8 + i * 2.6);
    lanterns.add(l);
  }
  lanterns.visible = false;
  g.add(lanterns);
  g.userData.lanterns = lanterns;
  g.scale.setScalar(0.9 + r() * 0.3);
  return g;
}

function abra(r) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a5534, roughness: 0.8 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1, 10), wood); hull.position.y = 0.3; g.add(hull);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.15, 7), new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.7 }));
  roof.position.y = 2.6; g.add(roof);
  for (const [x, z] of [[-1.2, -3], [1.2, -3], [-1.2, 3], [1.2, 3]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), wood); p.position.set(x, 1.6, z); g.add(p);
  }
  g.scale.setScalar(0.95 + r() * 0.2);
  return g;
}

export function buildBoats(scene) {
  const r = seeded(77);
  const boats = [];
  for (let i = 0; i < 4; i++) {
    const b = dhow(r);
    boats.push({ obj: b, z: -160 - i * 110 - r() * 60, x: (r() - 0.5) * 900, speed: (2 + r() * 2) * (r() < 0.5 ? -1 : 1), phase: r() * 10, range: 650 });
  }
  for (let i = 0; i < 3; i++) {
    const b = abra(r);
    boats.push({ obj: b, z: -70 - i * 40 - r() * 30, x: (r() - 0.5) * 300, speed: (3.5 + r() * 2) * (r() < 0.5 ? -1 : 1), phase: r() * 10, range: 260 });
  }
  boats.forEach((b) => scene.add(b.obj));
  return {
    update(t, dt) {
      for (const b of boats) {
        b.x += b.speed * dt;
        if (b.x > b.range) b.x = -b.range; else if (b.x < -b.range) b.x = b.range;
        b.obj.position.set(b.x, Math.sin(t * 0.8 + b.phase) * 0.25 - 0.4, b.z);
        b.obj.rotation.set(Math.sin(t * 0.6 + b.phase) * 0.03, b.speed > 0 ? Math.PI / 2 : -Math.PI / 2, Math.sin(t * 0.9 + b.phase) * 0.025);
      }
    },
    setLanterns(on) { boats.forEach((b) => { if (b.obj.userData.lanterns) b.obj.userData.lanterns.visible = on; }); },
  };
}
