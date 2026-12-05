// Gulf wildlife. Bodies are generated meshes with painted skins; fish swim by bending their spine in the
// vertex shader, so the motion reads as real swimming rather than a sliding model.
import * as THREE from '../vendor/three.module.min.js';
import { underwater } from './underwater.js';
import { fishSkin, turtleShell, seeded } from './textures.js';
import { buildFish, buildWhaleShark, setMouth, SPECIES, swimMaterial, finGeometry } from './fish.js';

const V3 = THREE.Vector3;
const _a = new V3(), _b = new V3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
const UP = new V3(0, 1, 0);

/** Seabed depth (positive metres) below a point; the shelf slopes away from the camera. */
export const seabedDepth = (x, z) => 3.6 + Math.max(0, -z - 10) * 0.065 + Math.sin(x * 0.09) * 0.25;

/** Where creatures may swim: a wedge that matches what the camera can see through the surface. */
export function inView(p, margin = 0) {
  const d = -p.z;
  return d > 8 + margin && d < 60 && Math.abs(p.x) < d * 0.55 - margin;
}

function clampToSea(p) {
  p.z = THREE.MathUtils.clamp(p.z, -58, -8.5);
  const half = -p.z * 0.58;
  p.x = THREE.MathUtils.clamp(p.x, -half, half);
  const floor = -seabedDepth(p.x, p.z) + 0.35;
  p.y = THREE.MathUtils.clamp(p.y, floor, -0.35);
  return p;
}

function randomSpot(r, minY = -3, maxY = -0.6) {
  const z = -12 - r() * 36;
  const p = new V3((r() * 2 - 1) * -z * 0.48, minY + r() * (maxY - minY), z);
  return clampToSea(p);
}

// ---------- geometry ----------
function bodyGeometry({ height, width, a = 0.8, b = 0.6, headWide = 0, rings = 28, segs = 28 }) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= rings; i++) {
    const u = i / rings;
    let prof = Math.pow(Math.sin(Math.PI * Math.pow(Math.min(u, 0.999), a)), b);
    prof = Math.max(prof, u < 0.08 ? 0.12 : 0) * (u > 0.995 ? 0.2 : 1);
    const hh = (height / 2) * prof, ww = (width / 2) * prof * (1 + headWide * u * u);
    for (let j = 0; j <= segs; j++) {
      const th = (j / segs) * Math.PI * 2;
      pos.push(Math.cos(th) * ww, Math.sin(th) * hh * (Math.sin(th) < 0 ? 0.85 : 1), u - 0.5);
      uv.push(j / segs, u);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const a0 = i * (segs + 1) + j, a1 = a0 + segs + 1;
    idx.push(a0, a1, a0 + 1, a1, a1 + 1, a0 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------- base swimmer ----------
class Swimmer {
  constructor(group, { speed = 1.2, turn = 2.5, length = 1, wag = 7 } = {}) {
    this.obj = group;
    this.pos = group.position;
    this.vel = new V3(0, 0, -0.5);
    this.speed = speed;
    this.turn = turn;
    this.length = length;
    this.wagRate = wag;
    this.swim = { phase: { value: 0 }, amp: { value: 0.06 }, k: { value: 7 } };
    this.target = new V3();
    this.gulp = -9;                       // when the last bite began
    this.biteTime = 0.24;                 // seconds a swallowed pellet takes to reach the mouth
    this.mouthLocal = new V3(0, 0, 0.5);  // the snout, in the body's own space
  }

  /** Opens and closes the mouth around a bite, and shakes the body a little as it swallows. */
  chew(t) {
    const a = t - this.gulp, rise = this.biteTime * 0.33, fall = this.biteTime * 0.9 + 0.2;
    const open = a < 0 || a > rise + fall ? 0 : a < rise ? a / rise : 1 - (a - rise) / fall;
    setMouth(this.obj, open);
    // the shake rides on top of the swim amplitude: take last frame's (decayed) share off before adding this frame's
    this.swim.amp.value += open * 0.05 - (this.shake ?? 0) * 0.9;
    this.shake = open * 0.05;
  }

  mouthWorld(out) { this.obj.updateWorldMatrix(true, false); return this.obj.localToWorld(out.copy(this.mouthLocal)); }

  steer(target, speed, dt, accel = 1.6, extra = null) {
    _a.subVectors(target, this.pos);
    const dist = _a.length();
    if (dist > 0.001) _a.multiplyScalar((speed * Math.min(1, dist / 1.5)) / dist);
    if (extra) _a.add(extra);
    this.vel.lerp(_a, 1 - Math.exp(-accel * dt));
    this.pos.addScaledVector(this.vel, dt);
  }

  face(dt) {
    const v = this.vel.length();
    if (v > 0.03) {
      _b.copy(this.pos).add(this.vel);
      _m.lookAt(_b, this.pos, UP);
      _q.setFromRotationMatrix(_m);
      this.obj.quaternion.slerp(_q, 1 - Math.exp(-this.turn * dt));
    }
    this.swim.phase.value += dt * (2.5 + v * this.wagRate / this.length);
    this.swim.amp.value = THREE.MathUtils.lerp(this.swim.amp.value, 0.035 + Math.min(v / this.length, 2.5) * 0.03, 0.1);
  }
}

// ---------- species ----------
/** One fish of a real Gulf species, at a natural size for its kind. */
function makeFish(kind, r, i) {
  const g = new THREE.Group();
  const sp = SPECIES[kind];
  const swimmer = new Swimmer(g, { speed: sp.speed, length: 1, wag: sp.wag, turn: sp.turn ?? 2.5 });
  buildFish(kind, g, swimmer.swim, i);
  const size = sp.size[0] + r() * (sp.size[1] - sp.size[0]);
  g.scale.setScalar(size);
  swimmer.length = size;
  swimmer.kind = kind;
  return swimmer;
}

function makeWhaleShark() {
  const g = new THREE.Group();
  const s = new Swimmer(g, { speed: 1.6, turn: 0.6, length: 11, wag: 2 });
  s.swim.k.value = 5;
  s.biteTime = 0.8; // a slow, wide filter-feeding gulp
  s.mouthLocal.set(0, -0.005, 0.5);
  buildWhaleShark(g, s.swim);
  g.scale.setScalar(11);
  return s;
}

function makeDugong() {
  const g = new THREE.Group();
  const s = new Swimmer(g, { speed: 0.6, turn: 1.0, length: 2.8, wag: 2 });
  s.swim.k.value = 3;
  // dugongs beat their tail up and down; we rotate the whole body to approximate it
  const body = swimMaterial({ map: fishSkin('dugong', 4), roughness: 0.75 }, { phase: { value: 0 }, amp: { value: 0 }, k: { value: 0 } });
  g.add(new THREE.Mesh(bodyGeometry({ height: 0.27, width: 0.3, a: 0.55, b: 0.45 }), body));
  const fluke = new THREE.Mesh(finGeometry([[-0.45, 0.02], [-0.6, 0.24], [-0.53, 0], [-0.6, -0.24], [-0.45, -0.02]], true), body);
  g.add(fluke);
  const flip = finGeometry([[0.25, 0], [0.12, 0.16], [0.08, 0.12], [0.18, 0]], true);
  [-1, 1].forEach((k) => { const p = new THREE.Mesh(flip, body); p.position.set(k * 0.12, -0.06, 0); p.scale.x = k; g.add(p); });
  g.scale.setScalar(2.8);
  s.fluke = fluke;
  return s;
}

function makeTurtle(r) {
  const g = new THREE.Group();
  const s = new Swimmer(g, { speed: 0.55, turn: 1.0, length: 1, wag: 0 });
  const shellMat = underwater(new THREE.MeshStandardMaterial({ map: turtleShell(), roughness: 0.45 }));
  const skinMat = underwater(new THREE.MeshStandardMaterial({ color: 0x6d6a43, roughness: 0.8 }));
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), shellMat);
  shell.scale.set(0.8, 0.36, 1);
  g.add(shell);
  const belly = new THREE.Mesh(new THREE.CircleGeometry(0.48, 24).rotateX(Math.PI / 2), underwater(new THREE.MeshStandardMaterial({ color: 0xd9cfa3, roughness: 0.8 })));
  belly.scale.set(0.8, 1, 1);
  g.add(belly);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), skinMat);
  head.scale.set(1, 0.85, 1.35); head.position.set(0, 0.03, 0.58);
  g.add(head);
  const flippers = [];
  [[-1, 0.22, 0.5, 0.18], [1, 0.22, 0.5, 0.18], [-1, -0.3, 0.2, 0.09], [1, -0.3, 0.2, 0.09]].forEach(([side, z, len, wid]) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.3, 0, z);
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), skinMat);
    f.scale.set(len, 0.04, wid); f.position.x = side * len * 0.45;
    f.rotation.y = side * 0.35;
    pivot.add(f);
    pivot.userData.side = side; pivot.userData.front = z > 0;
    g.add(pivot);
    flippers.push(pivot);
  });
  s.flippers = flippers;
  g.scale.setScalar(1.1 + r() * 0.25);
  return s;
}

function makeJelly(r) {
  const g = new THREE.Group();
  const bellMat = underwater(new THREE.MeshStandardMaterial({
    color: 0xeadff5, emissive: 0x9fb8ff, emissiveIntensity: 0, transparent: true, opacity: 0.22,
    roughness: 0.15, side: THREE.DoubleSide, depthWrite: false,
  }));
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.46), bellMat);
  g.add(bell);
  const ringMat = underwater(new THREE.MeshStandardMaterial({ color: 0xd98fb5, transparent: true, opacity: 0.55, depthWrite: false }));
  for (let k = 0; k < 4; k++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 16), ringMat);
    const a = (k / 4) * Math.PI * 2;
    t.position.set(Math.cos(a) * 0.09, 0.17, Math.sin(a) * 0.09);
    t.rotation.x = Math.PI / 2;
    g.add(t);
  }
  const lines = [];
  for (let k = 0; k < 40; k++) {
    const a = (k / 40) * Math.PI * 2;
    lines.push(Math.cos(a) * 0.27, 0.04, Math.sin(a) * 0.27, Math.cos(a) * 0.25, -0.35 - r() * 0.25, Math.sin(a) * 0.25);
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  lg.dispose();
  bell.scale.set(1.25, 0.7, 1.25);
  g.traverse((o) => { o.renderOrder = 2; });
  const scale = 0.7 + r() * 0.5;
  g.scale.setScalar(scale);
  return { obj: g, bell, mat: bellMat, phase: r() * 10, vel: new V3(), scale };
}

function makeShrimp(r) {
  const g = new THREE.Group();
  const mat = underwater(new THREE.MeshStandardMaterial({ color: 0xff8f6b, roughness: 0.35, transparent: true, opacity: 0.9 }));
  const curve = new THREE.CatmullRomCurve3([new V3(0, 0.02, 0.12), new V3(0, 0.05, 0.03), new V3(0, 0.03, -0.07), new V3(0, -0.03, -0.13)]);
  const body = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.022, 8), mat);
  g.add(body);
  const tail = new THREE.Mesh(finGeometry([[-0.12, 0], [-0.17, 0.04], [-0.17, -0.04]], true), mat);
  tail.position.y = -0.03;
  g.add(tail);
  const ant = new THREE.BufferGeometry();
  ant.setAttribute('position', new THREE.Float32BufferAttribute([0.01, 0.03, 0.12, 0.06, 0.08, 0.32, -0.01, 0.03, 0.12, -0.06, 0.09, 0.3], 3));
  g.add(new THREE.LineSegments(ant, new THREE.LineBasicMaterial({ color: 0xffb59b, transparent: true, opacity: 0.7 })));
  g.scale.setScalar(1.4 + r() * 0.6);
  return g;
}

function makeFlamingo(r, flying = false) {
  const g = new THREE.Group();
  const pink = new THREE.MeshStandardMaterial({ color: 0xf3a6b5, roughness: 0.85 });
  const deep = new THREE.MeshStandardMaterial({ color: 0xe0607e, roughness: 0.8 });
  const black = new THREE.MeshStandardMaterial({ color: 0x151213, roughness: 0.7 });
  const leg = new THREE.MeshStandardMaterial({ color: 0xd9788c, roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), pink);
  body.scale.set(0.34, 0.3, 0.56);
  g.add(body);
  const neckPts = flying
    ? [new V3(0, 0, 0.25), new V3(0, 0.03, 0.6), new V3(0, 0.05, 0.95)]
    : [new V3(0, 0.08, 0.22), new V3(0, 0.45, 0.35), new V3(0, 0.75, 0.15), new V3(0, 1.0, 0.28)];
  const neckCurve = new THREE.CatmullRomCurve3(neckPts);
  const neck = new THREE.Group();
  neck.add(new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 16, 0.035, 6), pink));
  const end = neckPts[neckPts.length - 1];
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), pink); head.position.copy(end); neck.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 6), black);
  beak.position.copy(end).add(new V3(0, -0.03, 0.08)); beak.rotation.x = flying ? Math.PI / 2 : 2.2; neck.add(beak);
  g.add(neck);
  const legs = [];
  [-0.06, 0.06].forEach((x, i) => {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.0, 5), leg);
    if (flying) { l.rotation.x = Math.PI / 2; l.position.set(x, -0.02, -0.75); }
    else { l.position.set(x, -0.6, 0); if (i === 1 && r() < 0.35) { l.scale.y = 0.45; l.position.y = -0.3; l.rotation.x = 0.6; } }
    g.add(l); legs.push(l);
  });
  const wings = [];
  if (flying) {
    [-1, 1].forEach((s) => {
      const pivot = new THREE.Group(); pivot.position.set(s * 0.12, 0.05, 0);
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.02, 0.32), deep); w.position.x = s * 0.4; pivot.add(w);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.26), black); tip.position.x = s * 0.9; pivot.add(tip);
      g.add(pivot); wings.push(pivot);
    });
  } else {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), deep);
    wing.scale.set(0.3, 0.2, 0.45); wing.position.set(0, 0.06, -0.06); g.add(wing);
  }
  g.userData = { neck, wings, phase: r() * 20 };
  return g;
}

function makeFalcon() {
  const g = new THREE.Group();
  const brown = new THREE.MeshStandardMaterial({ color: 0x5b4636, roughness: 0.8 });
  const pale = new THREE.MeshStandardMaterial({ color: 0xcbb89c, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), pale); body.scale.set(0.22, 0.2, 0.62); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), brown); head.position.set(0, 0.05, 0.32); g.add(head);
  const tail = new THREE.Mesh(finGeometry([[-0.25, 0.06], [-0.55, 0.12], [-0.55, -0.12], [-0.25, -0.06]], true), brown); g.add(tail);
  const wings = [];
  [-1, 1].forEach((s) => {
    const pivot = new THREE.Group();
    const w = new THREE.Mesh(finGeometry([[0.12, 0], [0.02, s * 0.55], [-0.15, s * 1.05], [-0.12, s * 0.5], [-0.12, 0]], true), brown);
    pivot.add(w); g.add(pivot); wings.push(pivot);
  });
  g.traverse((o) => { if (o.material) o.material.side = THREE.DoubleSide; });
  g.userData.wings = wings;
  g.scale.setScalar(1.1);
  return g;
}

// ---------- the ecosystem ----------
export class Life {
  constructor(scene, fx) {
    this.scene = scene;
    this.fx = fx;
    const r = this.r = seeded(99);

    const kinds = ['hammour', 'sheri', 'safi', 'angelfish', 'kingfish'].flatMap((k) => Array(SPECIES[k].count).fill(k));
    this.fish = kinds.map((kind, i) => {
      const f = makeFish(kind, r, i);
      f.pos.copy(randomSpot(r));
      f.target.copy(randomSpot(r));
      f.nextWander = 0;
      f.orbit = r() * Math.PI * 2;
      f.orbitR = (1.6 + r() * 2.2) * (kind === 'kingfish' ? 1.8 : 1);
      f.scaredUntil = -1;
      f.flee = new V3();
      f.idx = i;
      scene.add(f.obj);
      return f;
    });

    // a school of ooma (sardines): many small silver fish that move as one and scatter from the cursor
    this.school = { center: new V3(-6, -1.4, -20), goal: new V3(-6, -1.4, -20), nextGoal: 0, scaredUntil: -1, from: new V3() };
    const groups = [0, 1, 2].map(() => ({ phase: { value: 0 }, amp: { value: 0.09 }, k: { value: 9 } }));
    this.schoolGroups = groups;
    this.sardines = Array.from({ length: 36 }, (_, i) => {
      const g = new THREE.Group();
      buildFish('sardine', g, groups[i % 3], 50);
      const s = 0.14 + r() * 0.04;
      g.scale.setScalar(s);
      const off = new V3(r() - 0.5, (r() - 0.5) * 0.5, r() - 0.5).normalize().multiplyScalar(0.5 + r() * 1.1);
      g.position.copy(this.school.center).add(off);
      scene.add(g);
      return { obj: g, pos: g.position, vel: new V3(), off, quat: g.quaternion };
    });

    this.shark = makeWhaleShark();
    this.shark.obj.visible = false;
    this.shark.nextAt = 50;
    this.shark.active = false;
    scene.add(this.shark.obj);

    this.dugong = makeDugong();
    this.dugong.home = new V3(16, -3.6, -34);
    this.dugong.pos.copy(this.dugong.home);
    this.dugong.fleeUntil = -1;
    this.dugong.target.copy(this.dugong.home);
    scene.add(this.dugong.obj);

    this.turtles = Array.from({ length: 3 }, () => {
      const t = makeTurtle(r);
      t.pos.copy(randomSpot(r, -2.6, -1));
      t.target.copy(randomSpot(r, -2.6, -1));
      t.surfaceAt = 20 + r() * 60;
      t.surfaceUntil = -1;
      scene.add(t.obj);
      return t;
    });

    this.jellies = Array.from({ length: 4 }, () => {
      const j = makeJelly(r);
      j.obj.position.copy(randomSpot(r, -3, -1.4));
      scene.add(j.obj);
      return j;
    });

    this.shrimp = Array.from({ length: 14 }, (_, i) => {
      const g = makeShrimp(r);
      const cx = -3 + (i % 2) * 6, cz = -12 - (i % 3) * 2.5;
      const p = new V3(cx + (r() - 0.5) * 3, 0, cz + (r() - 0.5) * 3);
      p.y = -seabedDepth(p.x, p.z) + 0.05;
      g.position.copy(p);
      g.rotation.y = r() * Math.PI * 2;
      scene.add(g);
      return { obj: g, vel: new V3(), hopUntil: -1, home: p.clone(), phase: r() * 10 };
    });

    // seagrass meadow (the dugong's food), one instanced draw
    const blade = new THREE.PlaneGeometry(0.06, 0.5, 1, 3).translate(0, 0.25, 0);
    const grassMat = underwater(new THREE.MeshStandardMaterial({ color: 0x3e5f2c, roughness: 0.85, side: THREE.DoubleSide }));
    this.grass = new THREE.InstancedMesh(blade, grassMat, 700);
    this.grassData = [];
    for (let i = 0; i < this.grass.count; i++) {
      // patchy clumps rather than an even carpet
      const clump = (r() * 7) | 0, ca = clump * 2.3, cd = 2 + (clump % 4) * 2.2;
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 2.2;
      const x = this.dugong.home.x + Math.cos(ca) * cd + Math.cos(a) * d;
      const z = this.dugong.home.z + Math.sin(ca) * cd * 0.7 + Math.sin(a) * d;
      this.grassData.push({ x, z, y: -seabedDepth(x, z), rot: r() * Math.PI, ph: r() * 6, s: 0.5 + r() * 1.1, lean: (r() - 0.5) * 0.5 });
    }
    scene.add(this.grass);

    // flamingos wading on a sandbar to the left
    const bar = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12), new THREE.MeshStandardMaterial({ color: 0xd9c49b, roughness: 1 }));
    bar.scale.set(26, 0.7, 9); bar.position.set(-44, -0.45, -78);
    scene.add(bar);
    this.flamingos = Array.from({ length: 9 }, (_, i) => {
      const f = makeFlamingo(r);
      f.position.set(-50 + i * 3.2 + r() * 2, 0.62, -76 + (r() - 0.5) * 9);
      f.rotation.y = (r() - 0.5) * 2.5;
      f.scale.setScalar(1.25);
      scene.add(f);
      return f;
    });

    this.flock = Array.from({ length: 7 }, () => { const f = makeFlamingo(r, true); f.visible = false; f.scale.setScalar(1.3); scene.add(f); return f; });
    this.flockAt = 80; this.flockStart = -1; this.flockFrom = -420;
    this.falcon = makeFalcon(); this.falcon.visible = false; scene.add(this.falcon);
    this.falconAt = 35; this.falconStart = -1;
    this.leaper = null;
    this.danceCenter = new V3(0, -1.4, -20);
  }

  /** Flamingos take off (git commits, or the Summon menu). */
  flamingoFlight(t) { if (this.flockStart < 0) { this.flockAt = t; this.flockFrom = -140; } } // the view's left edge at that distance is about x = -150

  /** Bring the whale shark in now, unless it is already crossing. */
  summonShark(t) { if (!this.shark.active) { this.shark.nextAt = t; this.shark.summoned = true; } }

  /** Big Claude-Code "done" moment: a fish leaps and the falcon swoops. */
  celebrate(t) {
    const f = this.fish[(Math.random() * this.fish.length) | 0];
    this.leaper = { f, start: t, y0: Math.min(f.pos.y, -0.5), vy: 6.2, splashed: false };
    this.falconAt = t + 0.5;
  }

  scatter(t, origin, strength = 1) {
    for (const f of this.fish) {
      f.flee.subVectors(f.pos, origin).setY(0).normalize();
      if (!Number.isFinite(f.flee.x)) f.flee.set(Math.random() - 0.5, 0, Math.random() - 0.5).normalize();
      f.scaredUntil = t + 1.2 + strength * 0.8;
    }
  }

  /** A creature lunges at a pellet: its mouth opens and the pellet is drawn in before it disappears. */
  startBite(f, pellet, t) {
    f.gulp = t;
    pellet.eating = { by: f, t0: t, dur: f.biteTime, from: pellet.pos.clone() };
    f.vel.multiplyScalar(0.55);
  }

  update(ctx) {
    const { t, dt, mood, cursor, audio, dev, night } = ctx;
    const r = this.r;
    const food = this.fx.food;

    // pellets being swallowed are pulled to the mouth and shrink as they go
    for (let i = food.length - 1; i >= 0; i--) {
      const p = food[i], e = p.eating;
      if (!e) continue;
      const k = (t - e.t0) / e.dur;
      e.by.mouthWorld(_a);
      if (k >= 1) { this.fx.eat(p); this.fx.bubbleFrom(_a, 3); continue; }
      const s = k * k * (3 - 2 * k);
      p.pos.lerpVectors(e.from, _a, s);
      p.mesh.scale.setScalar(1 - 0.65 * s);
    }

    // mood speed
    const moodSpeed = { calm: 0.6, busy: 1.7, quiet: 0.45, sleep: 0.25, hi: 1.1 }[mood] ?? 1;
    const dancing = audio.active && !cursor.recent;

    // cursor flick scares nearby fish
    if (cursor.flick && cursor.deep) {
      for (const f of this.fish) if (f.pos.distanceTo(cursor.deep) < 7) {
        f.flee.subVectors(f.pos, cursor.deep).normalize();
        f.scaredUntil = t + 1.1;
      }
    }

    // ----- hammour -----
    const n = this.fish.length;
    this.fish.forEach((f, i) => {
      if (this.leaper && this.leaper.f === f) return;
      let speed = f.speed * moodSpeed, accel = 1.4;
      const tgt = _b;
      let pellet = null, best = 1e9;
      for (const p of food) { if (p.eating) continue; const d = p.pos.distanceToSquared(f.pos); if (d < best && d < 400) { best = d; pellet = p; } }

      if (t < f.scaredUntil) {
        tgt.copy(f.pos).addScaledVector(f.flee, 8); speed = 7; accel = 4;
      } else if (dev === 'errorLong') {
        tgt.set(f.pos.x * 1.4, -seabedDepth(f.pos.x, -52) + 0.5, -55); speed = 6; accel = 3;
      } else if (mood === 'sleep') {
        tgt.set(f.target.x, -seabedDepth(f.target.x, f.target.z) + 0.45, f.target.z); speed = 0.25;
      } else if (pellet) {
        tgt.copy(pellet.pos); speed = 4.2; accel = 3;
        if (Math.sqrt(best) < 0.7 * f.length && t - f.gulp > 0.6) this.startBite(f, pellet, t);
      } else if (dev === 'waiting') {
        tgt.set((i - (n - 1) / 2) * 1.5, -0.7, -12); speed = 3;
      } else if (dev === 'done') {
        const s = t * 0.7 - i * 0.42;
        tgt.set(Math.sin(s) * 9, -1.2 + Math.sin(s * 2) * 0.4, -22 + Math.sin(s * 2) * 7); speed = 5; accel = 3;
      } else if (mood === 'hi') {
        tgt.set((i - (n - 1) / 2) * 1.3, -0.9 - (i % 3) * 0.4, -11 - (i % 2)); speed = 2.4;
      } else if (cursor.deep && cursor.recent) {
        const a = f.orbit + t * 0.35;
        tgt.set(cursor.deep.x + Math.cos(a) * f.orbitR, cursor.deep.y + Math.sin(a * 1.3) * 0.5, cursor.deep.z + Math.sin(a) * f.orbitR);
        speed = 1.9 * moodSpeed;
      } else if (dancing) {
        const a = (i / n) * Math.PI * 2 + t * (0.5 + audio.bass * 0.8);
        const rad = 5 + audio.bass * 2;
        tgt.set(this.danceCenter.x + Math.cos(a) * rad, this.danceCenter.y + Math.sin(t * 3 + i) * 0.6 * audio.bass, this.danceCenter.z + Math.sin(a) * rad * 0.6);
        speed = 2.5 + audio.bass * 3;
      } else {
        if (t > f.nextWander || f.pos.distanceTo(f.target) < 1.5) { f.target.copy(randomSpot(r)); f.nextWander = t + 8 + r() * 14; }
        tgt.copy(f.target);
        if (mood === 'busy') tgt.x += Math.sin(t * 3 + i) * 2;
      }
      clampToSea(tgt);
      // separation
      _a.set(0, 0, 0);
      for (const o of this.fish) if (o !== f) {
        const d = f.pos.distanceTo(o.pos);
        if (d < 1.4 * f.length && d > 0.001) _a.addScaledVector(_b.clone().subVectors(f.pos, o.pos), (1.4 * f.length - d) * 2 / d);
      }
      if (this.shark.active) {
        const d = f.pos.distanceTo(this.shark.pos);
        if (d < 8) _a.add(_b.clone().subVectors(f.pos, this.shark.pos).multiplyScalar(4 / d));
      }
      const sep = _a.clone();
      f.steer(tgt, speed, dt, accel, sep);
      clampToSea(f.pos);
      f.face(dt);
      f.chew(t);
      if (audio.active) f.obj.position.y += Math.sin(t * 9 + i) * audio.bass * 0.004;
    });

    // ----- leaping fish -----
    if (this.leaper) {
      const L = this.leaper, f = L.f, tau = t - L.start;
      const y = L.y0 + L.vy * tau - 0.5 * 9.8 * tau * tau;
      f.pos.y = y;
      f.pos.addScaledVector(f.vel.setY(0).normalize(), dt * 2.5);
      f.obj.rotation.x = -Math.atan2(L.vy - 9.8 * tau, 2.5);
      f.swim.phase.value += dt * 18;
      f.chew(t);
      if (!L.splashed && y > 0) { L.splashed = true; this.fx.splash(f.pos.x, f.pos.z, 1); }
      if (L.splashed && y < -0.3) { this.fx.splash(f.pos.x, f.pos.z, 1.3); this.leaper = null; f.vel.set(0, -1, -1); }
    }

    // ----- sardine school -----
    const sc = this.school;
    if (t > sc.nextGoal) { sc.goal.copy(randomSpot(r, -2.4, -0.8)); sc.nextGoal = t + 10 + r() * 12; }
    let threat = null;
    if (cursor.deep && cursor.recent && cursor.deep.distanceTo(sc.center) < 5) threat = cursor.deep;
    if (this.shark.active && this.shark.pos.distanceTo(sc.center) < 9) threat = this.shark.pos;
    if (threat) { sc.from.copy(threat); sc.scaredUntil = t + 1.5; }
    const fleeing = t < sc.scaredUntil;
    if (fleeing) { _a.subVectors(sc.center, sc.from).setY(0).normalize(); sc.goal.copy(sc.center).addScaledVector(_a, 6); clampToSea(sc.goal); }
    sc.center.lerp(sc.goal, 1 - Math.exp(-(fleeing ? 1.4 : 0.18) * dt));
    clampToSea(sc.center);
    const spread = fleeing ? 1.9 : 1;
    for (const g of this.schoolGroups) g.phase.value += dt * (fleeing ? 26 : 13);
    for (const f of this.sardines) {
      const a = t * 0.6;
      _b.set(f.off.x * Math.cos(a) - f.off.z * Math.sin(a), f.off.y, f.off.x * Math.sin(a) + f.off.z * Math.cos(a)).multiplyScalar(spread).add(sc.center);
      _a.subVectors(_b, f.pos).multiplyScalar(fleeing ? 4 : 1.6);
      f.vel.lerp(_a, 1 - Math.exp(-3 * dt));
      f.pos.addScaledVector(f.vel, dt);
      if (f.vel.lengthSq() > 0.0004) {
        _b.copy(f.pos).add(f.vel); _m.lookAt(_b, f.pos, UP); _q.setFromRotationMatrix(_m);
        f.quat.slerp(_q, 1 - Math.exp(-6 * dt));
      }
    }

    // ----- whale shark cameo -----
    const sh = this.shark;
    if (!sh.active && t > sh.nextAt) {
      sh.active = true; sh.obj.visible = true;
      sh.dir = Math.random() < 0.5 ? 1 : -1;
      // a summoned shark starts just inside the edge of the view (half-width about 14 m there), so it shows up at once
      sh.pos.set((sh.summoned ? -14 : -40) * sh.dir, sh.summoned ? -3 : -4.2, sh.summoned ? -24 : -34);
      sh.lane = sh.pos.z; sh.depth = sh.pos.y; sh.summoned = false;
      sh.vel.set(sh.dir, 0, 0);
    }
    if (sh.active) {
      _b.set(sh.pos.x + sh.dir * 10, sh.depth + Math.sin(t * 0.2) * 0.4, sh.lane + Math.sin(t * 0.07) * 4);
      let speed = sh.speed;
      // a hungry shark drifts over to any food nearby and swallows it with its mouth wide open
      let meal = null, mealD = 18;
      for (const p of food) { if (p.eating) continue; const d = p.pos.distanceTo(sh.pos); if (d < mealD) { mealD = d; meal = p; } }
      if (meal) {
        // aim so that the mouth, not the middle of the body, arrives at the food (the snout is half a body ahead)
        _a.subVectors(meal.pos, sh.pos).setY(0).normalize();
        _b.set(meal.pos.x - _a.x * 5.2, Math.max(meal.pos.y - 0.4, -3.4), meal.pos.z - _a.z * 5.2);
        speed = 2.2;
        sh.mouthWorld(_a);
        if (_a.distanceTo(meal.pos) < 2.2 && t - sh.gulp > 1.2) this.startBite(sh, meal, t);
      }
      sh.steer(_b, speed, dt, 0.5);
      sh.face(dt);
      sh.chew(t);
      if (Math.abs(sh.pos.x) > 46) { sh.active = false; sh.obj.visible = false; sh.nextAt = t + 240 + Math.random() * 300; }
    }

    // ----- shy dugong -----
    const dg = this.dugong;
    const near = cursor.deep && cursor.recent && cursor.deep.distanceTo(dg.pos) < 9;
    if (near && t > dg.fleeUntil) { dg.fleeUntil = t + 7; dg.target.copy(dg.pos).add(_a.subVectors(dg.pos, cursor.deep).setY(0).normalize().multiplyScalar(14)); clampToSea(dg.target); }
    if (t > dg.fleeUntil && (dg.pos.distanceTo(dg.target) < 1 || r() < 0.002)) {
      dg.target.set(dg.home.x + (r() - 0.5) * 10, -seabedDepth(dg.home.x, dg.home.z) + 0.9, dg.home.z + (r() - 0.5) * 6);
    }
    dg.steer(dg.target, t < dg.fleeUntil ? 3.2 : 0.5 * moodSpeed, dt, 1);
    clampToSea(dg.pos);
    dg.face(dt);
    dg.obj.rotateX(Math.sin(t * (t < dg.fleeUntil ? 3 : 1.2)) * 0.05);
    dg.fluke.rotation.x = Math.sin(t * (t < dg.fleeUntil ? 4 : 1.5)) * 0.4;

    // ----- turtles -----
    for (const tu of this.turtles) {
      if (t > tu.surfaceAt && tu.surfaceUntil < t) { tu.surfaceUntil = t + 7; tu.surfaceAt = t + 50 + r() * 60; }
      if (tu.surfaceUntil > t) tu.target.y = -0.25;
      else if (tu.pos.distanceTo(tu.target) < 1.2) tu.target.copy(randomSpot(r, -2.8, -1));
      tu.steer(tu.target, tu.speed * (mood === 'busy' ? 1.4 : 1), dt, 0.8);
      clampToSea(tu.pos);
      tu.face(dt);
      const flap = Math.sin(t * 2.2 + tu.pos.x);
      for (const p of tu.flippers) {
        const s = p.userData.side;
        p.rotation.z = s * (p.userData.front ? flap * 0.55 : flap * 0.2);
        p.rotation.y = s * (p.userData.front ? Math.cos(t * 2.2 + tu.pos.x) * 0.3 : 0.4);
      }
    }

    // ----- jellyfish -----
    for (const j of this.jellies) {
      const cyc = ((t + j.phase) % 2.6) / 2.6;
      const pulse = cyc < 0.3 ? Math.sin((cyc / 0.3) * Math.PI) : 0;
      j.bell.scale.set(1.25 * (1 - pulse * 0.12), 0.7 * (1 + pulse * 0.2), 1.25 * (1 - pulse * 0.12));
      j.vel.y = pulse * 0.35 - 0.05;
      j.vel.x = Math.sin(t * 0.05 + j.phase) * 0.12;
      j.vel.z = Math.cos(t * 0.04 + j.phase) * 0.08;
      j.obj.position.addScaledVector(j.vel, dt);
      if (j.obj.position.y > -0.6) j.obj.position.y = -0.6;
      if (!inView(j.obj.position, -2)) j.obj.position.copy(randomSpot(r, -2.8, -1.2));
      clampToSea(j.obj.position);
      j.mat.emissiveIntensity = night * 0.1;
    }

    // ----- shrimp -----
    for (const s of this.shrimp) {
      const p = s.obj.position;
      const floor = -seabedDepth(p.x, p.z) + 0.05;
      if (cursor.deep && cursor.recent && t > s.hopUntil) {
        const dx = p.x - cursor.deep.x, dz = p.z - cursor.deep.z;
        if (dx * dx + dz * dz < 6) { s.vel.set(dx, 2.2, dz).normalize().multiplyScalar(2.4); s.vel.y = 1.6; s.hopUntil = t + 1.2; }
      }
      let pel = null;
      for (const f of food) if (!f.eating && f.pos.y < -2.2 && f.pos.distanceToSquared(p) < 9) { pel = f; break; }
      if (pel) { _a.subVectors(pel.pos, p).setY(0); if (_a.length() < 0.15) this.fx.eat(pel); else s.vel.addScaledVector(_a.normalize(), dt * 3); }
      s.vel.y -= 3 * dt;
      s.vel.multiplyScalar(1 - dt * 2.2);
      p.addScaledVector(s.vel, dt);
      if (p.y < floor) { p.y = floor; s.vel.y = 0; }
      if (p.distanceTo(s.home) > 5 && !pel) s.vel.addScaledVector(_a.subVectors(s.home, p).normalize(), dt);
      s.obj.rotation.z = Math.sin(t * 6 + s.phase) * 0.06;
      if (s.vel.lengthSq() > 0.05) s.obj.rotation.y = Math.atan2(s.vel.x, s.vel.z);
    }

    // ----- seagrass sway -----
    const d = new THREE.Object3D();
    this.grassData.forEach((g, i) => {
      d.position.set(g.x, g.y, g.z);
      d.rotation.set(g.lean + Math.sin(t * 0.9 + g.ph) * 0.18, g.rot, Math.cos(t * 0.7 + g.ph) * 0.12);
      d.scale.setScalar(g.s);
      d.updateMatrix();
      this.grass.setMatrixAt(i, d.matrix);
    });
    this.grass.instanceMatrix.needsUpdate = true;

    // ----- wading flamingos -----
    for (const f of this.flamingos) {
      const u = f.userData;
      const dip = Math.max(0, Math.sin(t * 0.15 + u.phase) - 0.8) * 5;
      u.neck.rotation.x = dip * 1.1;
    }

    // ----- flamingo flock flyby -----
    if (this.flockStart < 0 && t > this.flockAt) this.flockStart = t;
    if (this.flockStart >= 0) {
      const span = 420 - this.flockFrom, k = (t - this.flockStart) / (span / 21); // about 21 m/s
      this.flock.forEach((f, i) => {
        f.visible = k < 1;
        const row = Math.floor((i + 1) / 2), side = i % 2 ? 1 : -1;
        f.position.set(this.flockFrom + k * span - row * 7, 46 + row * 1.5 + Math.sin(t + i) * 0.4, -260 - side * row * 6);
        f.rotation.y = Math.PI / 2;
        f.userData.wings.forEach((w, s) => { w.rotation.z = (s ? -1 : 1) * Math.sin(t * 6 + i * 0.5) * 0.55; });
      });
      if (k >= 1) { this.flockStart = -1; this.flockFrom = -420; this.flockAt = t + 200 + Math.random() * 220; }
    }

    // ----- falcon swoop -----
    if (this.falconStart < 0 && t > this.falconAt) {
      this.falconStart = t;
      const aim = cursor.surface && cursor.recent ? cursor.surface.clone() : new V3((Math.random() - 0.5) * 16, 0, -24);
      this.falconPath = new THREE.QuadraticBezierCurve3(new V3(-70, 34, -60), new V3(aim.x, -6, aim.z), new V3(80, 38, -70));
      this.falconDipped = false;
    }
    if (this.falconStart >= 0) {
      const k = (t - this.falconStart) / 7;
      const fa = this.falcon;
      fa.visible = k < 1;
      if (k < 1) {
        const p = this.falconPath.getPoint(k), ahead = this.falconPath.getPoint(Math.min(1, k + 0.01));
        fa.position.copy(p);
        fa.lookAt(ahead);
        const gliding = k > 0.3 && k < 0.7;
        fa.userData.wings.forEach((w, s) => { w.rotation.z = gliding ? (s ? -0.12 : 0.12) : (s ? -1 : 1) * Math.sin(t * 14) * 0.6; });
        if (!this.falconDipped && p.y < 0.8) { this.falconDipped = true; this.fx.splash(p.x, p.z, 0.6); }
      } else { this.falconStart = -1; this.falconAt = t + 150 + Math.random() * 180; }
    }
  }
}
