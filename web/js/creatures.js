// Every living (or floating) thing in the scene.
import * as THREE from './three.module.js';
import { underwater } from './world.js';

const V = () => new THREE.Vector3();
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;

function mat(color, extra = {}) {
  return underwater(new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra }));
}
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function spotted(base, spot, n, rMin, rMax) {
  return tex(128, 64, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.fillStyle = spot;
    for (let i = 0; i < n; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, rand(rMin, rMax), 0, 7); g.fill(); }
  });
}

// Steers an object towards a velocity with smooth turning. Models face +z.
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _t = V();
function faceVelocity(obj, vel, dt, rate = 4) {
  if (vel.lengthSq() < 1e-5) return;
  _t.copy(obj.position).add(vel);
  _m.lookAt(_t, obj.position, _up);
  _q.setFromRotationMatrix(_m);
  obj.quaternion.slerp(_q, Math.min(1, dt * rate));
}

export function createCreatures(scene, world) {
  const C = {};
  const bed = world.seabedHeight;
  const ZONE = { x0: -12, x1: 12, y1: -0.45, z0: -10, z1: 8.5 };
  const inZone = (p) => {
    p.x = clamp(p.x, ZONE.x0, ZONE.x1); p.z = clamp(p.z, ZONE.z0, ZONE.z1);
    p.y = clamp(p.y, bed(p.x, p.z) + 0.6, ZONE.y1);
    return p;
  };
  const randomZonePoint = (out = V()) => inZone(out.set(rand(ZONE.x0, ZONE.x1), rand(-4.5, -0.8), rand(ZONE.z0, ZONE.z1)));

  // ---------- Hammour (orange-spotted grouper) ----------
  const hammourTex = spotted('#8a5d36', '#e8823c', 90, 1.5, 3.2);
  const hammourMat = mat(0xffffff, { map: hammourTex, roughness: 0.7 });
  const finMat = mat(0x6a4a32, { side: THREE.DoubleSide });
  const eyeMat = mat(0x111111, { roughness: 0.2 });
  function makeHammour(size) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), hammourMat);
    body.scale.set(0.5, 0.62, 1.35); g.add(body);
    const tail = new THREE.Group(); tail.position.z = -0.6; g.add(tail);
    const tf = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.5, 4), finMat);
    tf.rotation.x = -Math.PI / 2; tf.scale.set(0.25, 1, 1); tf.position.z = -0.2; tail.add(tf);
    const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.7), finMat);
    dorsal.position.set(0, 0.32, -0.05); g.add(dorsal);
    [-1, 1].forEach(s => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), eyeMat); e.position.set(s * 0.2, 0.1, 0.45); g.add(e);
      const pf = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.14), finMat); pf.position.set(s * 0.27, -0.08, 0.15); pf.userData.side = s; g.add(pf);
      g.userData[s < 0 ? 'pl' : 'pr'] = pf;
    });
    g.scale.setScalar(size);
    g.userData.tail = tail;
    return g;
  }
  const fish = [];
  for (let i = 0; i < 9; i++) {
    const m = makeHammour(rand(0.75, 1.35));
    m.position.copy(randomZonePoint());
    scene.add(m);
    fish.push({ m, vel: V().set(rand(-.5, .5), 0, rand(-.5, .5)), wander: randomZonePoint(), wanderT: rand(2, 8),
      phase: rand(0, 6), offset: V().set(rand(-1.6, 1.6), rand(-0.8, 0.8), rand(-1.2, 1.2)), speed: rand(0.8, 1.2) });
  }

  // ---------- Food pellets ----------
  const pelletGeo = new THREE.SphereGeometry(0.07, 6, 4);
  const pelletMat = mat(0xe08a2e, { emissive: 0x331100 });
  const pellets = [];
  C.feed = (point) => {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const p = new THREE.Mesh(pelletGeo, pelletMat);
      p.position.set(clamp(point.x + rand(-.4, .4), ZONE.x0, ZONE.x1), -0.05, clamp(point.z + rand(-.4, .4), ZONE.z0, ZONE.z1));
      scene.add(p);
      pellets.push({ m: p, vy: rand(0.35, 0.55), rest: 0 });
    }
    spawnBubbles(V().set(point.x, -0.2, clamp(point.z, ZONE.z0, ZONE.z1)), 14);
  };

  // ---------- Bubbles ----------
  const BN = 300;
  const bubGeo = new THREE.BufferGeometry();
  const bubPos = new Float32Array(BN * 3), bubLife = new Float32Array(BN);
  for (let i = 0; i < BN; i++) bubPos[i * 3 + 1] = -100;
  bubGeo.setAttribute('position', new THREE.BufferAttribute(bubPos, 3));
  const bubbles = new THREE.Points(bubGeo, new THREE.PointsMaterial({ color: 0xcff6ff, size: 0.09, transparent: true, opacity: 0.7, depthWrite: false }));
  bubbles.frustumCulled = false;
  scene.add(bubbles);
  let bIdx = 0;
  function spawnBubbles(p, n) {
    for (let i = 0; i < n; i++) {
      const j = bIdx; bIdx = (bIdx + 1) % BN;
      bubPos[j * 3] = p.x + rand(-.3, .3); bubPos[j * 3 + 1] = p.y + rand(-.5, 0); bubPos[j * 3 + 2] = p.z + rand(-.3, .3);
      bubLife[j] = rand(1, 3);
    }
  }
  C.spawnBubbles = spawnBubbles;

  // ---------- Sea turtles ----------
  const shellTex = tex(64, 64, (g) => {
    g.fillStyle = '#5c6b35'; g.fillRect(0, 0, 64, 64);
    g.strokeStyle = '#3a4320'; g.lineWidth = 2;
    for (let y = 0; y < 64; y += 14) for (let x = (y / 14) % 2 * 8; x < 64; x += 16) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.stroke(); }
  });
  const shellMat = mat(0xffffff, { map: shellTex });
  const skinMat = mat(0x8a8f6a);
  function makeTurtle() {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 10), shellMat); shell.scale.set(1, 0.38, 1.25); g.add(shell);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), skinMat); head.position.set(0, 0.03, 0.85); head.scale.z = 1.3; g.add(head);
    const flippers = [];
    [[-1, 0.35], [1, 0.35], [-1, -0.5], [1, -0.5]].forEach(([s, z], i) => {
      const pivot = new THREE.Group(); pivot.position.set(s * 0.5, 0, z); g.add(pivot);
      const f = new THREE.Mesh(new THREE.BoxGeometry(i < 2 ? 0.75 : 0.35, 0.04, i < 2 ? 0.25 : 0.2), skinMat);
      f.position.x = s * (i < 2 ? 0.37 : 0.17); pivot.add(f);
      pivot.userData.s = s; pivot.userData.front = i < 2; flippers.push(pivot);
    });
    g.userData.flippers = flippers;
    return g;
  }
  const turtles = [];
  for (let i = 0; i < 2; i++) {
    const m = makeTurtle(); m.position.copy(randomZonePoint()); scene.add(m);
    turtles.push({ m, vel: V(), target: randomZonePoint(), t: rand(4, 10), breathe: rand(30, 70), phase: rand(0, 6) });
  }

  // ---------- Dugong ----------
  const dugongMat = mat(0x8e8a86, { roughness: 0.8 });
  const dugong = new THREE.Group();
  const dBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.9, 6, 12), dugongMat);
  dBody.rotation.x = Math.PI / 2; dugong.add(dBody);
  const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), dugongMat); dHead.position.set(0, -0.08, 1.3); dHead.scale.set(1, 0.85, 1); dugong.add(dHead);
  const fluke = new THREE.Group(); fluke.position.z = -1.35; dugong.add(fluke);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.38), dugongMat); fl.position.z = -0.2; fluke.add(fl);
  [-1, 1].forEach(s => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 0.18), dugongMat); p.position.set(s * 0.45, -0.15, 0.7); p.rotation.z = s * 0.4; dugong.add(p); });
  dugong.position.set(-6, -4, -6);
  scene.add(dugong);
  const dState = { vel: V(), target: V(4, -4, -7), t: 0, graze: 0 };

  // ---------- Jellyfish ----------
  const jellyMat = underwater(new THREE.MeshStandardMaterial({ color: 0xf2b8ff, emissive: 0xb060ff, emissiveIntensity: 0.15,
    transparent: true, opacity: 0.45, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false }));
  const tentMat = new THREE.LineBasicMaterial({ color: 0xe9c7ff, transparent: true, opacity: 0.45 });
  const jellies = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), jellyMat);
    g.add(bell);
    const tGeo = new THREE.BufferGeometry();
    const pts = new Float32Array(6 * 7 * 2 * 3);
    tGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const tent = new THREE.LineSegments(tGeo, tentMat); tent.frustumCulled = false; g.add(tent);
    g.position.set(rand(-11, 11), rand(-4, -1), rand(-9, 6));
    const s = rand(0.6, 1.3); g.scale.setScalar(s);
    scene.add(g);
    jellies.push({ g, bell, tGeo, phase: rand(0, 6), drift: rand(-0.15, 0.15) });
  }

  // ---------- Shrimp ----------
  const shrimpMat = mat(0xf07a4a, { roughness: 0.5 });
  const shrimps = [];
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const seg = new THREE.Mesh(new THREE.SphereGeometry(0.06 - k * 0.008, 8, 6), shrimpMat);
      const a = k * 0.45; seg.position.set(0, Math.sin(a) * 0.08, -Math.cos(a) * k * 0.07 + 0.1); g.add(seg);
    }
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.3), shrimpMat);
    ant.rotation.x = -1.1; ant.position.set(0, 0.06, 0.25); g.add(ant);
    const x = rand(-9, 9), z = rand(1, 8);
    g.position.set(x, bed(x, z) + 0.06, z); g.rotation.y = rand(0, 6);
    g.scale.setScalar(rand(1, 1.6));
    scene.add(g);
    shrimps.push({ g, vy: 0, hopT: rand(1, 6), vel: V() });
  }

  // ---------- Whale shark (cameo) ----------
  const wsTex = spotted('#2f4b63', '#e9f1f7', 260, 0.8, 1.6);
  const wsMat = mat(0xffffff, { map: wsTex, roughness: 0.7 });
  const ws = new THREE.Group();
  const wsBody = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), wsMat); wsBody.scale.set(1.25, 1.0, 4.2); ws.add(wsBody);
  const wsHead = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), wsMat); wsHead.scale.set(1.35, 0.7, 1.2); wsHead.position.set(0, -0.1, 3.3); ws.add(wsHead);
  const wsTail = new THREE.Group(); wsTail.position.z = -4; ws.add(wsTail);
  const tailFin = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.4, 3), wsMat); tailFin.scale.set(0.12, 1, 0.5); tailFin.position.set(0, 0.4, -0.8); tailFin.rotation.x = -0.6; wsTail.add(tailFin);
  const dors = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.3, 3), wsMat); dors.scale.set(0.15, 1, 0.8); dors.position.set(0, 1.1, -0.6); ws.add(dors);
  [-1, 1].forEach(s => { const p = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.8), wsMat); p.position.set(s * 1.4, -0.5, 1.4); p.rotation.z = s * -0.25; ws.add(p); });
  ws.scale.setScalar(0.85);
  ws.visible = false;
  scene.add(ws);
  const wsState = { t: -1, dur: 48, dir: 1 };
  C.whaleShark = () => { if (wsState.t < 0) { wsState.t = 0; wsState.dir = Math.random() < 0.5 ? 1 : -1; ws.visible = true; } };

  // ---------- Flamingos on the sandbar ----------
  const pink = new THREE.MeshStandardMaterial({ color: 0xf4a3b4, roughness: 0.7 });
  const legMat = underwater(new THREE.MeshStandardMaterial({ color: 0xe0788f }));
  const beakMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
  function makeFlamingo() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), pink); body.scale.set(0.8, 0.75, 1.3); g.add(body);
    const neckCurve = new THREE.CatmullRomCurve3([V().set(0, 0.1, 0.3), V().set(0, 0.55, 0.35), V().set(0, 0.85, 0.1), V().set(0, 1.15, 0.25)]);
    const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 12, 0.045, 6), pink); g.add(neck);
    const head = new THREE.Group(); head.position.set(0, 1.15, 0.25); g.add(head);
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), pink));
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.18, 6), beakMat); beak.rotation.x = 2.2; beak.position.set(0, -0.05, 0.1); head.add(beak);
    const wings = [-1, 1].map(s => {
      const piv = new THREE.Group(); piv.position.set(s * 0.18, 0.08, 0); g.add(piv);
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.4), pink); w.position.x = s * 0.45; piv.add(w);
      piv.visible = false; return piv;
    });
    const legs = [-1, 1].map(s => {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 5), legMat);
      l.position.set(s * 0.08, -0.5, 0); g.add(l); return l;
    });
    g.userData = { head, legs, wings };
    return g;
  }
  const flamingos = [];
  for (let i = 0; i < 5; i++) {
    const m = makeFlamingo();
    const x = -15 + rand(-2.5, 2.5), z = -9 + rand(-2, 2);
    const foot = bed(x, z);
    const bodyY = 0.9;
    m.position.set(x, bodyY, z); m.rotation.y = rand(-1, 1);
    const legLen = bodyY - foot;
    m.userData.legs.forEach(l => { l.scale.y = legLen; l.position.y = -legLen / 2; });
    scene.add(m);
    flamingos.push({ m, home: m.position.clone(), homeRot: m.rotation.y, legLen, phase: rand(0, 6), dip: 0, dipT: rand(3, 12) });
  }
  const flight = { t: -1, dur: 26 };
  C.flamingoFlight = () => { if (flight.t < 0) flight.t = 0; };

  // ---------- Falcon flyby ----------
  const falconMat = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 0.8 });
  const falcon = new THREE.Group();
  const fb = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), falconMat); fb.scale.set(0.8, 0.7, 2); falcon.add(fb);
  const fWings = [-1, 1].map(s => {
    const piv = new THREE.Group(); piv.position.set(s * 0.15, 0.05, 0.05); falcon.add(piv);
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.03, 0.45), falconMat); w.position.x = s * 0.7; w.rotation.y = s * -0.2; piv.add(w);
    return piv;
  });
  const ftail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.5), falconMat); ftail.position.z = -0.6; falcon.add(ftail);
  falcon.visible = false;
  scene.add(falcon);
  const falconState = { t: -1, dur: 7, curve: null };
  C.falconFlyby = () => {
    if (falconState.t >= 0) return;
    const s = Math.random() < 0.5 ? 1 : -1;
    falconState.curve = new THREE.CubicBezierCurve3(
      V().set(-30 * s, 14, 6), V().set(-8 * s, 4, -6), V().set(10 * s, 3, -20), V().set(45 * s, 16, -60));
    falconState.t = 0; falcon.visible = true;
  };

  // ---------- Boats: dhows and abras ----------
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a4e2a, roughness: 0.8 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x4a2e18, roughness: 0.9 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xf1e6cf, roughness: 0.9, side: THREE.DoubleSide });
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xffd38a, emissive: 0xffa640, emissiveIntensity: 0 });
  function hullGeo(len, h) {
    const s = new THREE.Shape();
    s.moveTo(-len / 2, h); s.quadraticCurveTo(-len * 0.35, -h * 0.4, 0, -h * 0.5);
    s.quadraticCurveTo(len * 0.38, -h * 0.4, len / 2 + len * 0.08, h * 1.15); s.lineTo(-len / 2, h);
    const g = new THREE.ExtrudeGeometry(s, { depth: len * 0.22, bevelEnabled: true, bevelSize: len * 0.04, bevelThickness: len * 0.03, bevelSegments: 2 });
    g.translate(0, 0, -len * 0.11);
    return g;
  }
  const flagTex = {
    uae: tex(48, 24, (g) => { g.fillStyle = '#ef3340'; g.fillRect(0, 0, 12, 24);
      [['#00843d', 0], ['#ffffff', 8], ['#111111', 16]].forEach(([c, y]) => { g.fillStyle = c; g.fillRect(12, y, 36, 8); }); }),
    egypt: tex(48, 24, (g) => { [['#ce1126', 0], ['#ffffff', 8], ['#111111', 16]].forEach(([c, y]) => { g.fillStyle = c; g.fillRect(0, y, 48, 8); });
      g.fillStyle = '#c09300'; g.fillRect(21, 9, 6, 6); }),
  };
  const flagMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true });
  function makeDhow() {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(hullGeo(6, 0.9), wood); g.add(hull);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.1, 1.3), woodDark); deck.position.y = 0.85; g.add(deck);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 6), woodDark); mast.position.set(0.4, 3.8, 0); mast.rotation.z = -0.08; g.add(mast);
    const sShape = new THREE.Shape(); sShape.moveTo(-3.2, 0); sShape.lineTo(3, 3.9); sShape.quadraticCurveTo(1.4, 1.4, 1.6, -0.2); sShape.lineTo(-3.2, 0);
    const sail = new THREE.Mesh(new THREE.ShapeGeometry(sShape, 12), sailMat); sail.position.set(0.4, 2.4, 0.05); g.add(sail);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), flagMat.clone()); flag.position.set(0.85, 6.6, 0); flag.visible = false; g.add(flag);
    const lanterns = [];
    for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), lanternMat); l.position.set(-2.2 + i * 1.4, 1.25, 0.7); l.visible = false; g.add(l); lanterns.push(l); }
    g.userData = { flag, lanterns };
    return g;
  }
  function makeAbra() {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 1.1), wood); hull.position.y = 0.1; g.add(hull);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 1.2), new THREE.MeshStandardMaterial({ color: 0xd9c7a0 })); roof.position.y = 1.15; g.add(roof);
    [[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]].forEach(([x, z]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8), woodDark); p.position.set(x, 0.75, z); g.add(p);
    });
    const lanterns = [];
    [-1, 1].forEach(s => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), lanternMat); l.position.set(s * 1.25, 1.05, 0.62); g.add(l); lanterns.push(l); });
    g.userData = { lanterns, alwaysLit: true };
    return g;
  }
  const dhows = [], abras = [];
  for (let i = 0; i < 3; i++) {
    const m = makeDhow(); m.scale.setScalar(rand(0.8, 1.1)); scene.add(m);
    const dir = Math.random() < 0.5 ? 1 : -1;
    dhows.push({ m, dir, x: rand(-80, 80), z: rand(-48, -24), speed: rand(1.0, 1.8), phase: rand(0, 6) });
  }
  for (let i = 0; i < 6; i++) {
    const m = makeAbra(); scene.add(m);
    abras.push({ m, dir: i % 2 ? 1 : -1, x: rand(-35, 35), z: -13 - i * 1.8, speed: rand(2.0, 3.0), pause: 0, phase: rand(0, 6) });
  }

  // ---------- Update ----------
  const steer = V(), desired = V(), tmp = V(), tmp2 = V();
  let lastFlag = null;

  C.update = (ctx, dt, t) => {
    const mood = ctx.mood;
    const sleep = ctx.sleepAmt;            // 0 awake .. 1 asleep
    const speedMul = mood.fishSpeed * lerp(1, 0.25, sleep);

    // Pellets sink, rest on the bed, then vanish.
    for (let i = pellets.length - 1; i >= 0; i--) {
      const p = pellets[i];
      const floor = bed(p.m.position.x, p.m.position.z) + 0.07;
      if (p.m.position.y > floor) { p.m.position.y -= p.vy * dt; p.m.position.x += Math.sin(t * 2 + i) * dt * 0.05; }
      else { p.rest += dt; if (p.rest > 10) { scene.remove(p.m); pellets.splice(i, 1); } }
    }

    // Hammour
    for (const f of fish) {
      const p = f.m.position;
      f.wanderT -= dt;
      if (f.wanderT <= 0 || p.distanceTo(f.wander) < 0.8) { randomZonePoint(f.wander); f.wanderT = rand(4, 10); }
      let maxSpeed = 0.9 * f.speed * speedMul, steerRate = 1.2;
      desired.copy(f.wander);

      // Nearest pellet wins over everything else (except a scatter).
      let food = null, fd = 9;
      for (const pl of pellets) { const d = pl.m.position.distanceTo(p); if (d < fd) { fd = d; food = pl; } }
      if (food) {
        desired.copy(food.m.position); maxSpeed = 1.8 * f.speed * Math.max(speedMul, 0.6); steerRate = 2.5;
        if (fd < 0.35 * f.m.scale.x + 0.1) { scene.remove(food.m); pellets.splice(pellets.indexOf(food), 1); spawnBubbles(p, 3); }
      } else if (mood.approach) {
        // Finder: come up to the glass and look at you.
        desired.set(clamp(f.offset.x * 4, -8, 8), -1.6 + f.offset.y, 8.2);
        maxSpeed *= 1.2;
      } else if (sleep > 0.5) {
        desired.set(f.wander.x, bed(f.wander.x, f.wander.z) + 0.7, f.wander.z);
      } else if (ctx.cursor) {
        desired.copy(ctx.cursor).add(f.offset); steerRate = 0.9; maxSpeed *= 0.8;
      }

      // Separation.
      for (const o of fish) {
        if (o === f) continue;
        tmp.subVectors(p, o.m.position); const d = tmp.length();
        if (d < 1.1 && d > 0) desired.addScaledVector(tmp.normalize(), (1.1 - d) * 3);
      }
      // Scatter away from a fast cursor flick.
      if (ctx.scatter) {
        tmp.subVectors(p, ctx.scatter); const d = tmp.length();
        if (d < 6) { desired.copy(p).addScaledVector(tmp.normalize(), 8); maxSpeed = 4.5; steerRate = 6; }
      }
      inZone(desired);
      steer.subVectors(desired, p);
      if (steer.length() > 0.001) steer.setLength(maxSpeed);
      f.vel.lerp(steer, Math.min(1, dt * steerRate));
      if (mood.approach && !food && p.z > 7.6) f.vel.multiplyScalar(0.9);
      p.addScaledVector(f.vel, dt);
      inZone(p);
      if (mood.approach && !food && p.z > 7.5) {
        // Turn to face the viewer.
        tmp2.set(0, 0, 1); faceVelocity(f.m, tmp2, dt, 2);
      } else faceVelocity(f.m, f.vel, dt, 3);
      const sp = f.vel.length();
      f.phase += dt * (3 + sp * 7);
      f.m.userData.tail.rotation.y = Math.sin(f.phase) * (0.25 + sp * 0.25);
      f.m.userData.pl.rotation.z = Math.sin(f.phase * 0.7) * 0.4;
      f.m.userData.pr.rotation.z = -Math.sin(f.phase * 0.7) * 0.4;
    }

    // Turtles
    for (const tu of turtles) {
      const p = tu.m.position;
      tu.t -= dt; tu.breathe -= dt;
      if (tu.breathe < 0) { tu.target.set(p.x + rand(-3, 3), -0.35, clamp(p.z + rand(-2, 2), ZONE.z0, ZONE.z1)); if (tu.breathe < -9) { tu.breathe = rand(40, 90); randomZonePoint(tu.target); } }
      else if (tu.t <= 0 || p.distanceTo(tu.target) < 1) { randomZonePoint(tu.target); tu.t = rand(6, 14); }
      if (ctx.scatter && p.distanceTo(ctx.scatter) < 4) tu.target.copy(p).add(tmp.subVectors(p, ctx.scatter).setLength(5));
      steer.subVectors(tu.target, p); if (steer.length() > 0.01) steer.setLength(0.55 * speedMul);
      tu.vel.lerp(steer, Math.min(1, dt * 0.6));
      p.addScaledVector(tu.vel, dt);
      p.y = Math.min(p.y, -0.3);
      faceVelocity(tu.m, tu.vel, dt, 1.5);
      tu.phase += dt * (1.5 + tu.vel.length() * 2);
      tu.m.userData.flippers.forEach(fl => {
        const a = Math.sin(tu.phase + (fl.userData.front ? 0 : 1.5)) * (fl.userData.front ? 0.6 : 0.3);
        fl.rotation.z = fl.userData.s * a; fl.rotation.y = fl.userData.s * Math.cos(tu.phase) * 0.3;
      });
    }

    // Dugong: slow, grazes on the seagrass.
    {
      const p = dugong.position;
      dState.t -= dt;
      if (dState.graze > 0) dState.graze -= dt;
      else if (dState.t <= 0 || p.distanceTo(dState.target) < 1.2) {
        const x = rand(-10, 10), z = rand(-9, 3);
        dState.target.set(x, bed(x, z) + 0.75, z); dState.t = rand(15, 30);
        if (Math.random() < 0.4) dState.graze = rand(4, 8);
      }
      steer.subVectors(dState.target, p); if (steer.length() > 0.01) steer.setLength(dState.graze > 0 ? 0.05 : 0.35 * speedMul);
      dState.vel.lerp(steer, Math.min(1, dt * 0.4));
      p.addScaledVector(dState.vel, dt);
      p.y = Math.max(p.y, bed(p.x, p.z) + 0.6);
      faceVelocity(dugong, dState.vel, dt, 0.8);
      dugong.rotateX(dState.graze > 0 ? 0.25 * Math.min(1, dt) : 0);
      fluke.rotation.x = Math.sin(t * 1.2) * 0.25;
    }

    // Jellyfish: pulse up, drift down. They glow more at night.
    jellyMat.emissiveIntensity = lerp(0.15, 1.1, ctx.nightAmt) * lerp(1, 1.4, sleep);
    for (const j of jellies) {
      j.phase += dt * 1.4 * Math.max(0.4, speedMul);
      const pulse = Math.max(0, Math.sin(j.phase));
      j.bell.scale.set(1 - pulse * 0.18, 1 + pulse * 0.12 - 0.1, 1 - pulse * 0.18);
      j.g.position.y += (pulse * 0.25 - 0.08) * dt;
      j.g.position.x += j.drift * dt;
      if (j.g.position.y > -0.6) j.g.position.y = -0.6;
      if (j.g.position.y < bed(j.g.position.x, j.g.position.z) + 1) j.g.position.y += dt * 0.3;
      if (j.g.position.x > 13) j.g.position.x = -13; if (j.g.position.x < -13) j.g.position.x = 13;
      const a = j.tGeo.attributes.position.array; let k = 0;
      for (let tt = 0; tt < 6; tt++) {
        const ang = tt / 6 * Math.PI * 2;
        let px = Math.cos(ang) * 0.25, pz = Math.sin(ang) * 0.25, py = 0;
        for (let s = 0; s < 7; s++) {
          const nx = px + Math.sin(t * 1.5 + s * 0.8 + tt) * 0.04, ny = py - 0.16, nz = pz + Math.cos(t * 1.3 + s * 0.7 + tt) * 0.04;
          a[k++] = px; a[k++] = py; a[k++] = pz; a[k++] = nx; a[k++] = ny; a[k++] = nz;
          px = nx; py = ny; pz = nz;
        }
      }
      j.tGeo.attributes.position.needsUpdate = true;
    }

    // Shrimp: twitchy hops; they walk to resting pellets.
    for (const s of shrimps) {
      const p = s.g.position, floor = bed(p.x, p.z) + 0.06;
      s.hopT -= dt;
      let near = null;
      for (const pl of pellets) if (pl.rest > 0 && pl.m.position.distanceTo(p) < 2.5) { near = pl; break; }
      if (near) {
        tmp.subVectors(near.m.position, p); tmp.y = 0;
        if (tmp.length() < 0.12) { scene.remove(near.m); pellets.splice(pellets.indexOf(near), 1); }
        else { tmp.setLength(0.5 * dt); p.add(tmp); s.g.rotation.y = Math.atan2(tmp.x, tmp.z); }
      } else if (s.hopT <= 0 && sleep < 0.5) {
        s.vy = rand(0.6, 1.2); s.vel.set(rand(-.6, .6), 0, rand(-.6, .6)); s.hopT = rand(2, 9);
        if (ctx.scatter && p.distanceTo(ctx.scatter) < 3) s.vy = 2;
      }
      if (s.vy !== 0 || p.y > floor) {
        s.vy -= 3 * dt; p.y += s.vy * dt; p.addScaledVector(s.vel, dt);
        p.x = clamp(p.x, -11, 11); p.z = clamp(p.z, -6, 8.5);
        const fl = bed(p.x, p.z) + 0.06;
        if (p.y <= fl) { p.y = fl; s.vy = 0; s.vel.set(0, 0, 0); }
      }
    }

    // Whale shark cameo.
    if (wsState.t >= 0) {
      wsState.t += dt;
      const u = wsState.t / wsState.dur;
      ws.position.set(lerp(-45, 45, u) * wsState.dir, -2.6 + Math.sin(u * 6) * 0.4, -7.5 + Math.sin(u * 3) * 1.5);
      ws.rotation.y = wsState.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      ws.rotation.y += Math.sin(t * 0.8) * 0.06;
      wsTail.rotation.y = Math.sin(t * 1.6) * 0.35;
      if (u >= 1) { wsState.t = -1; ws.visible = false; }
    }

    // Flamingos: idle head bobs and dips; occasional flight loop.
    if (flight.t >= 0) flight.t += dt;
    const fu = flight.t >= 0 ? flight.t / flight.dur : -1;
    flamingos.forEach((fl, i) => {
      const m = fl.m, ud = m.userData;
      if (fu >= 0 && fu < 1) {
        const k = fu * Math.PI * 2;
        const lift = Math.sin(Math.min(1, fu * 6) * Math.PI / 2) * Math.sin(Math.min(1, (1 - fu) * 6) * Math.PI / 2);
        m.position.set(fl.home.x + Math.sin(k) * 40 + i * 1.4, fl.home.y + lift * (9 + i * 0.6), fl.home.z - (1 - Math.cos(k)) * 25 - i * 0.8);
        m.rotation.set(0, Math.atan2(Math.cos(k) * 40, Math.sin(k) * 25), 0);
        ud.wings.forEach((w, s) => { w.visible = true; w.rotation.z = (s ? -1 : 1) * Math.sin(t * 10 + i) * 0.7 * lift; });
        ud.legs.forEach(l => { l.rotation.x = Math.PI / 2 * lift; });
        ud.head.position.set(0, lerp(1.15, 0.2, lift), lerp(0.25, 1.0, lift));
      } else {
        if (fu >= 1) flight.t = -1;
        m.position.lerp(fl.home, Math.min(1, dt * 2)); m.rotation.set(0, fl.homeRot, 0);
        ud.wings.forEach(w => { w.visible = false; });
        ud.legs.forEach(l => { l.rotation.x = 0; });
        fl.dipT -= dt;
        if (fl.dipT < 0) { fl.dip = Math.min(1, fl.dip + dt * 1.5); if (fl.dipT < -3) fl.dipT = rand(5, 15); }
        else fl.dip = Math.max(0, fl.dip - dt * 1.5);
        ud.head.position.set(0, lerp(1.15, -0.85, fl.dip) + Math.sin(t * 1.3 + fl.phase) * 0.02 * (1 - fl.dip), lerp(0.25, 0.55, fl.dip));
      }
    });

    // Falcon.
    if (falconState.t >= 0) {
      falconState.t += dt;
      const u = falconState.t / falconState.dur;
      if (u >= 1) { falconState.t = -1; falcon.visible = false; }
      else {
        const pos = falconState.curve.getPoint(u), tan = falconState.curve.getTangent(u);
        falcon.position.copy(pos);
        _t.copy(pos).add(tan); falcon.lookAt(_t);
        falcon.rotateZ(-tan.x * 0.5);
        const flap = u < 0.15 || u > 0.8 ? Math.sin(t * 14) * 0.5 : 0.1;
        fWings.forEach((w, s) => { w.rotation.z = (s ? -1 : 1) * flap; });
      }
    }

    // Boats.
    const flagKey = ctx.flag || null;
    if (flagKey !== lastFlag) {
      lastFlag = flagKey;
      dhows.forEach(d => { d.m.userData.flag.visible = !!flagKey; if (flagKey) { d.m.userData.flag.material.map = flagTex[flagKey]; d.m.userData.flag.material.needsUpdate = true; } });
    }
    lanternMat.emissiveIntensity = Math.max(ctx.nightAmt * 2.2, ctx.ramadan ? 1.2 : 0);
    const boatMul = mood.boatSpeed * lerp(1, 0.3, sleep);
    dhows.forEach(d => {
      d.x += d.dir * d.speed * dt * boatMul;
      if (d.x > 95) { d.x = -95; d.z = rand(-48, -24); } if (d.x < -95) { d.x = 95; d.z = rand(-48, -24); }
      d.m.position.set(d.x, -0.25 + Math.sin(t * 1.1 + d.phase) * 0.08, d.z);
      d.m.rotation.set(Math.sin(t * 0.9 + d.phase) * 0.04, d.dir > 0 ? 0 : Math.PI, Math.sin(t * 1.3 + d.phase) * 0.03);
      d.m.userData.lanterns.forEach(l => { l.visible = ctx.ramadan || ctx.nightAmt > 0.4; });
      if (d.m.userData.flag.visible) d.m.userData.flag.rotation.y = Math.sin(t * 3 + d.phase) * 0.3;
    });
    abras.forEach((a, i) => {
      const active = i < mood.abras;
      a.m.visible = active;
      if (!active) return;
      if (a.pause > 0) { a.pause -= dt; }
      else {
        a.x += a.dir * a.speed * dt * boatMul;
        if (a.x > 38 || a.x < -38) { a.x = clamp(a.x, -38, 38); a.dir *= -1; a.pause = rand(2, 6); }
      }
      a.m.position.set(a.x, -0.05 + Math.sin(t * 1.6 + a.phase) * 0.05, a.z);
      a.m.rotation.set(0, a.dir > 0 ? 0 : Math.PI, Math.sin(t * 1.4 + a.phase) * 0.03);
    });

    // Bubbles rise and pop at the surface.
    for (let i = 0; i < BN; i++) {
      if (bubLife[i] <= 0) continue;
      bubPos[i * 3 + 1] += dt * 0.9; bubPos[i * 3] += Math.sin(t * 3 + i) * dt * 0.1;
      bubLife[i] -= dt;
      if (bubPos[i * 3 + 1] > -0.05 || bubLife[i] <= 0) { bubLife[i] = 0; bubPos[i * 3 + 1] = -100; }
    }
    bubGeo.attributes.position.needsUpdate = true;
    if (Math.random() < dt * 0.6) spawnBubbles(V().set(rand(-10, 10), -4.5, rand(-6, 7)), 1);
  };

  C.fish = fish;
  return C;
}
