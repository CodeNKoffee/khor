// Khor: the wallpaper's main loop, input handling and Mac bridge.
import * as THREE from './three.module.js';
import { createWorld } from './world.js';
import { createCreatures } from './creatures.js';
import { SoundManager } from './audio.js';
import { solarPosition, sunTimes, moonPhase, getEvents, zonedParts } from './calendar.js';

const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const params = new URLSearchParams(location.search);
const isMac = !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.tide);
// ?capture freezes real time: the media script steps frames with window.__khorStep(n).
const capture = params.has('capture');
let virtualMs = 0;
const perfNow = () => (capture ? virtualMs : performance.now());
const post = (msg) => { if (isMac) window.webkit.messageHandlers.tide.postMessage(msg); };

// ---------- Config ----------
const cfg = {
  lat: 25.2048, lon: 55.2708, timeZone: 'Asia/Dubai',
  sleepAfter: 120,       // seconds without input before the tank goes to sleep
  fps: 30, maxPixelRatio: 1.5,
  volume: 0.8,
  scatterSpeed: 2.2,     // screen heights per second that count as a flick
  errorStreakStart: 4,   // escalation begins at this many errors in a row
  fountainShows: true,   // evening shows every 30 minutes, 18:00-23:00 (scene time)
  debug: params.has('debug'),
};
try {
  const r = await fetch('config.json', { cache: 'no-store' });
  if (r.ok) Object.assign(cfg, await r.json());
} catch (_) { /* no user config */ }
if (params.has('debug')) cfg.debug = true;
if (cfg.debug) document.body.classList.add('debug');

// Clock with optional override and time-lapse, for testing (?time=ISO&speed=N).
const clock = {
  base: params.has('time') ? new Date(params.get('time')).getTime() : Date.now(),
  start: perfNow(), speed: +(params.get('speed') || 1),
  now() { return new Date(this.base + (perfNow() - this.start) * this.speed); },
  setSpeed(s) { this.base = this.now().getTime(); this.start = perfNow(); this.speed = s; },
};

// ---------- Renderer, scene, camera ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 2000);
camera.position.set(0, 0.25, 14);
const lookTarget = new THREE.Vector3(0, 0.6, -40);

const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
const RIPPLES = 10;
const postU = {
  tScene: { value: rt.texture }, uTime: { value: 0 }, uAspect: { value: 1 },
  uR: { value: Array.from({ length: RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0)) },
  uWaterY: { value: 0.5 }, uFlash: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uTintAmt: { value: 0 },
};
const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: postU,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tScene; uniform vec4 uR[${RIPPLES}];
    uniform float uTime, uAspect, uWaterY, uFlash, uTintAmt; uniform vec3 uTint;
    void main(){
      vec2 uv = vUv; vec2 off = vec2(0.0); float glow = 0.0;
      for (int i = 0; i < ${RIPPLES}; i++) {
        vec4 r = uR[i]; float age = uTime - r.z;
        if (age < 0.0 || age > 2.5 || r.w <= 0.0) continue;
        vec2 d = uv - r.xy; d.x *= uAspect; float dist = length(d);
        float ring = exp(-pow((dist - age * 0.22) * 30.0, 2.0)) * (1.0 - age / 2.5) * r.w;
        vec2 dir = d / max(dist, 1e-4); dir.x /= uAspect;
        off += dir * ring * 0.012; glow += ring;
      }
      float below = smoothstep(uWaterY + 0.004, uWaterY - 0.004, uv.y);
      off.x += sin(uv.y * 70.0 + uTime * 2.0) * 0.0007 * below;
      vec3 col = texture2D(tScene, uv + off).rgb;
      col += glow * 0.06;
      col = mix(col, col * uTint * 1.5, uTintAmt);
      col += uFlash;
      vec2 q = vUv - 0.5; col *= 1.0 - dot(q, q) * 0.5;
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})));
let rippleIdx = 0;
function addRipple(nx, ny, strength = 1) {
  postU.uR.value[rippleIdx].set(nx, 1 - ny, postU.uTime.value, strength);
  rippleIdx = (rippleIdx + 1) % RIPPLES;
}

function resize() {
  const w = innerWidth, h = innerHeight;
  let pr = Math.min(devicePixelRatio || 1, cfg.maxPixelRatio);
  const maxPixels = 5.5e6;
  if (w * h * pr * pr > maxPixels) pr = Math.sqrt(maxPixels / (w * h));
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h);
  rt.setSize(Math.floor(w * pr), Math.floor(h * pr));
  camera.aspect = w / h; camera.updateProjectionMatrix();
  postU.uAspect.value = w / h;
  // Narrow screens need a wider view to keep the skyline in frame.
  camera.fov = w / h < 1.2 ? 62 : 50; camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const world = createWorld(scene);
const creatures = createCreatures(scene, world);
const sound = new SoundManager();
sound.setVolume(cfg.volume);
sound.allowCustom = isMac;

// ---------- State ----------
const MOODS = {
  default: { fishSpeed: 1.0, boatSpeed: 1.0, abras: 2, exposure: 1.0, tint: null, music: 0, silent: false, approach: false },
  coding:  { fishSpeed: 0.55, boatSpeed: 0.6, abras: 1, exposure: 0.82, tint: 0x3a6cff, music: 0, silent: false, approach: false },
  chat:    { fishSpeed: 1.7, boatSpeed: 1.8, abras: 6, exposure: 1.05, tint: null, music: 0, silent: false, approach: false },
  music:   { fishSpeed: 1.1, boatSpeed: 0.8, abras: 2, exposure: 0.95, tint: null, music: 1, silent: false, approach: false },
  call:    { fishSpeed: 0.35, boatSpeed: 0.4, abras: 1, exposure: 0.85, tint: null, music: 0, silent: true, approach: false },
  finder:  { fishSpeed: 1.1, boatSpeed: 1.0, abras: 2, exposure: 1.0, tint: null, music: 0, silent: false, approach: true },
};
const S = {
  mood: 'default', moodOverride: null,
  sunAz: 0, sunEl: 30, moonPhase: 0,
  dust: 0, storm: 0, flag: null, ramadan: false,
  audio: { rms: 0, bass: 0, mid: 0, treble: 0, beat: false }, lastAudioAt: -10,
  musicAmt: 0, uwTint: new THREE.Color(0x1f86a3), lightsAmt: 1,
  fountainOn: false, dayAmt: 1, nightAmt: 0,
  idle: 0, sleepAmt: 0, visible: true,
  pointer: { x: 0.5, y: 0.5, lastMove: -99, speed: 0 },
  scatterUntil: 0, scatterPoint: new THREE.Vector3(),
  errorStreak: 0, flash: 0,
  waitingUntil: 0,
  forced: {},            // debug overrides for special days
  events: { labels: [] },
};
const timers = { whale: 300 + Math.random() * 400, falcon: 60 + Math.random() * 120, flamingo: 200 + Math.random() * 300, fw: 0 };
let iftarDoneFor = '';

// ---------- Input ----------
const raycaster = new THREE.Raycaster();
const planeFront = new THREE.Plane(new THREE.Vector3(0, 0, 1), -3);  // z = 3
const hit = new THREE.Vector3();
function pointerWorld(nx, ny, out) {
  raycaster.setFromCamera({ x: nx * 2 - 1, y: -(ny * 2 - 1) }, camera);
  if (!raycaster.ray.intersectPlane(planeFront, out)) return null;
  if (out.y > -0.6) out.y = -0.7;   // pointer in the sky: fish come up underneath it
  out.x = clamp(out.x, -12, 12);
  return out;
}

let lastRippleAt = 0;
function onPointer(nx, ny, t) {
  const p = S.pointer;
  const dx = nx - p.x, dy = ny - p.y;
  const dtp = Math.max(1 / 120, t - (p.t || t - 1 / 60));
  const sp = Math.hypot(dx * (innerWidth / innerHeight), dy) / dtp;
  p.speed = lerp(p.speed, sp, 0.5);
  p.x = nx; p.y = ny; p.t = t; p.lastMove = t;
  noteInput(t);
  if (p.speed > cfg.scatterSpeed && pointerWorld(nx, ny, hit)) {
    S.scatterPoint.copy(hit); S.scatterUntil = t + 1.2;
  }
  // Gentle ripples trail the cursor across the water.
  if (1 - ny < postU.uWaterY.value && t - lastRippleAt > 0.18 && sp > 0.05) {
    addRipple(nx, ny, 0.35); lastRippleAt = t;
  }
}
function onClick(nx, ny, t) {
  noteInput(t);
  addRipple(nx, ny, 1);
  if (pointerWorld(nx, ny, hit)) creatures.feed(hit);
  sound.play('food-plop', 0.8);
}
function noteInput(t) {
  if (S.sleepAmt > 0.7) sound.play('wake', 0.6);
  S.idle = 0; S.lastInputAt = t;
}

const T0 = perfNow();
const nowS = () => (perfNow() - T0) / 1000;
if (!isMac) {
  addEventListener('pointermove', e => onPointer(e.clientX / innerWidth, e.clientY / innerHeight, nowS()));
  addEventListener('pointerdown', e => { sound.ensureCtx(); onClick(e.clientX / innerWidth, e.clientY / innerHeight, nowS()); });
}

// ---------- Events from the Mac app (and the debug keys) ----------
function setMood(m) { if (MOODS[m]) { S.mood = m; sound.silent = MOODS[m].silent; } }

function devEvent(name) {
  const t = nowS();
  switch (name) {
    case 'claude-done':
      sound.play('claude-done');
      world.burst('newyear', world.burjTop.clone().add(new THREE.Vector3(0, 4, 0)));
      creatures.spawnBubbles(new THREE.Vector3(0, -3, 4), 30);
      if (Math.random() < 0.12) creatures.whaleShark();
      break;
    case 'claude-waiting':
      sound.play('claude-waiting');
      S.waitingUntil = t + 8;      // fish come to the glass to get your attention
      break;
    case 'error': {
      S.errorStreak++;
      const n = S.errorStreak, start = cfg.errorStreakStart;
      if (n < start) sound.play('error');
      else sound.play(`streak-${Math.min(start + 3, n) - start + 4}`);
      if (n >= start) { S.scatterPoint.set(0, -2, 3); S.scatterUntil = t + 1.5; }
      break;
    }
    case 'success':
      if (S.errorStreak >= cfg.errorStreakStart) {
        sound.play('streak-broken'); S.flash = 0.35; creatures.falconFlyby();
        world.burst('eid', world.burjTop.clone().add(new THREE.Vector3(0, 4, 0)));
      }
      S.errorStreak = 0;
      break;
    case 'git-commit':
      sound.play('git-commit'); creatures.flamingoFlight();
      break;
    case 'whale-shark': creatures.whaleShark(); break;
    case 'falcon': creatures.falconFlyby(); break;
    case 'flamingos': creatures.flamingoFlight(); break;
    case 'feed': onClick(0.5, 0.75, t); break;
    case 'fireworks': for (let i = 0; i < 4; i++) setTimeout(() => world.burst('newyear'), i * 400); break;
    default:
      sound.play(name);   // any custom event name plays a matching clip
  }
}

window.tide = {
  receive(msg) {
    const t = nowS();
    switch (msg.type) {
      case 'mouse': onPointer(msg.x, msg.y, t); break;
      case 'click': onClick(msg.x, msg.y, t); break;
      case 'idle': S.idle = msg.seconds; break;
      case 'mood': setMood(msg.mood); break;
      case 'audio': Object.assign(S.audio, msg); S.lastAudioAt = t; break;
      case 'event': devEvent(msg.name); break;
      case 'visibility': S.visible = msg.visible; if (S.visible) loop(); break;
      case 'mute': sound.muted = !!msg.muted; break;
      case 'volume': sound.setVolume(msg.value); break;
      case 'sounds-changed': sound.reloadCustom(); break;
      case 'config': Object.assign(cfg, msg.config); resize(); break;
      case 'force': Object.assign(S.forced, msg.forced); break;
    }
  },
};

addEventListener('keydown', (e) => {
  if (!cfg.debug && isMac) return;
  sound.ensureCtx();
  const k = e.key.toLowerCase();
  const moods = { 1: 'default', 2: 'coding', 3: 'chat', 4: 'music', 5: 'call', 6: 'finder' };
  if (moods[k]) setMood(moods[k]);
  const ev = { d: 'claude-done', w: 'claude-waiting', e: 'error', s: 'success', g: 'git-commit' };
  if (ev[k]) devEvent(ev[k]);
  if (k === 'k') creatures.whaleShark();
  if (k === 'f') creatures.falconFlyby();
  if (k === 'l') creatures.flamingoFlight();
  if (k === 'n') S.forced.natDay = !S.forced.natDay;
  if (k === 'y') S.forced.newYear = !S.forced.newYear;
  if (k === 'r') S.forced.ramadan = !S.forced.ramadan;
  if (k === 'z') S.forced.sandstorm = !S.forced.sandstorm;
  if (k === 'i') iftarCannon();
  if (k === 't') clock.setSpeed(clock.speed === 1 ? 600 : 1);
  if (k === 'p') S.forced.sleep = !S.forced.sleep;
  if (k === 'h') document.body.classList.toggle('debug');
});

// ---------- Iftar cannon (Ramadan, at sunset) ----------
const smokeTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(235,235,235,0.9)'); gr.addColorStop(1, 'rgba(235,235,235,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
})();
const smoke = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false }));
smoke.position.set(-28, 2, -62); scene.add(smoke);
let smokeT = -1;
function iftarCannon() { smokeT = 0; S.flash = 0.15; sound.play('iftar-cannon'); }

// ---------- Main loop ----------
let last = perfNow(), acc = 0, running = false, fpsCount = 0, fpsShown = 0, fpsT = 0;
const hud = document.getElementById('hud');
const camTarget = new THREE.Vector3();
const tintC = new THREE.Color();

function loop() {
  if (running) return;
  running = true;
  last = perfNow();
  if (!capture) requestAnimationFrame(frame);
}

function frame(nowMs, draw = true) {
  if (!S.visible) { running = false; return; }
  if (!capture) requestAnimationFrame(frame);
  const targetFps = S.sleepAmt > 0.9 ? Math.min(cfg.fps, 20) : cfg.fps;
  acc += nowMs - last; last = nowMs;
  if (acc < 1000 / targetFps - 2) return;
  const dt = Math.min(0.1, acc / 1000); acc = 0;
  const t = nowS();
  fpsCount++; if (t - fpsT > 1) { fpsShown = fpsCount; fpsCount = 0; fpsT = t; }

  // Real sun, moon and calendar.
  const date = clock.now();
  const sp = solarPosition(date, cfg.lat, cfg.lon);
  const ev = getEvents(date, cfg);
  const f = S.forced;
  if (f.natDay) { ev.natDay = true; ev.flags.push('uae'); ev.fireworks = 'uae'; ev.labels.push('UAE National Day (forced)'); }
  if (f.newYear) { ev.fireworks = 'newyear'; ev.labels.push('New Year (forced)'); }
  if (f.ramadan) { ev.ramadan = true; ev.labels.push('Ramadan (forced)'); }
  if (f.sandstorm) { ev.sandstorm = true; ev.labels.push('Sandstorm (forced)'); }
  S.events = ev;
  S.flag = ev.flags[0] || null;
  S.ramadan = !!ev.ramadan;
  S.moonPhase = moonPhase(date);

  // Mood blending.
  const mood = { ...MOODS[S.mood] };
  if (t < S.waitingUntil) mood.approach = true;
  S.musicAmt = lerp(S.musicAmt, mood.music, Math.min(1, dt * 0.8));
  S.sunAz = sp.azimuth;
  // Spotify turns the scene to night for the fountain.
  S.sunEl = lerp(sp.elevation, Math.min(sp.elevation, -14), S.musicAmt);

  // Fake beat in the browser if no real audio is arriving.
  if (S.musicAmt > 0.05 && t - S.lastAudioAt > 2) {
    const ph = (t * 2) % 1;
    S.audio.bass = Math.max(0, 1 - ph * 3) * 0.8; S.audio.mid = 0.4 + 0.3 * Math.sin(t); S.audio.beat = ph < 0.05;
  } else if (t - S.lastAudioAt > 2) { S.audio.bass *= 0.9; S.audio.beat = false; }

  // Sleep.
  const idleNow = isMac ? S.idle : t - (S.lastInputAt || 0);
  const sleepTarget = f.sleep || idleNow > cfg.sleepAfter ? 1 : 0;
  S.sleepAmt = lerp(S.sleepAmt, sleepTarget, Math.min(1, dt * (sleepTarget ? 0.25 : 2)));
  S.lightsAmt = lerp(1, 0.45, S.sleepAmt);

  // Weather.
  S.dust = lerp(S.dust, ev.sandstorm ? 0.85 : 0, Math.min(1, dt * 0.3));
  const stormTarget = clamp((S.errorStreak - cfg.errorStreakStart + 1) / 4, 0, 1);
  S.storm = lerp(S.storm, stormTarget, Math.min(1, dt * 0.8));
  if (S.storm > 0.9 && Math.random() < dt * 0.25) S.flash = 0.5;
  S.flash = Math.max(0, S.flash - dt * 1.2);

  // Underwater tint.
  tintC.setHex(mood.tint ?? 0x1f86a3);
  S.uwTint.lerp(tintC, Math.min(1, dt));
  postU.uTint.value.lerp(mood.tint ? new THREE.Color(mood.tint) : new THREE.Color(1, 1, 1), Math.min(1, dt));
  postU.uTintAmt.value = lerp(postU.uTintAmt.value, mood.tint ? 0.18 : 0, Math.min(1, dt));

  // Fountain: always in the music mood, else evening shows on the half hour.
  const z = ev.local;
  const show = cfg.fountainShows && z.h >= 18 && z.h < 23 && (z.min % 30) < 5;
  S.fountainOn = !mood.silent && (S.musicAmt > 0.3 || show);

  // Fireworks.
  if (ev.fireworks && S.nightAmt > 0.3 && !mood.silent) {
    const rate = { newyear: 3.5, uae: 1.2, eid: 0.8 }[ev.fireworks] || 1;
    timers.fw -= dt;
    if (timers.fw <= 0) { world.burst(ev.fireworks); timers.fw = 1 / rate * (0.5 + Math.random()); if (Math.random() < 0.3) sound.play('firework', 0.4); }
  }

  // Iftar cannon at sunset during Ramadan.
  if (ev.ramadan) {
    const st = sunTimes(date, cfg.lat, cfg.lon);
    const key = date.toDateString();
    if (st.sunset && date >= st.sunset && date - st.sunset < 60000 && iftarDoneFor !== key) { iftarDoneFor = key; iftarCannon(); }
  }
  if (smokeT >= 0) {
    smokeT += dt; const u = smokeT / 5;
    smoke.scale.setScalar(2 + u * 10); smoke.material.opacity = (1 - u) * 0.8;
    if (u >= 1) { smokeT = -1; smoke.material.opacity = 0; }
  }

  // Cameo timers (skipped while asleep or on a call).
  const quiet = mood.silent || S.sleepAmt > 0.5;
  timers.whale -= dt; timers.falcon -= dt; timers.flamingo -= dt * (S.mood === 'chat' ? 3 : 1);
  if (timers.whale <= 0) { if (!quiet) creatures.whaleShark(); timers.whale = 480 + Math.random() * 420; }
  if (timers.falcon <= 0) { if (!quiet && S.dayAmt > 0.5 && S.dust < 0.3) creatures.falconFlyby(); timers.falcon = 120 + Math.random() * 180; }
  if (timers.flamingo <= 0) { if (!quiet) creatures.flamingoFlight(); timers.flamingo = 300 + Math.random() * 300; }

  // Camera parallax follows the cursor, with a slow drift.
  const p = S.pointer;
  camTarget.set((p.x - 0.5) * 2.2 + Math.sin(t * 0.05) * 0.3, 0.28 + (0.5 - p.y) * 0.22, 14);
  camTarget.y = Math.max(0.1, camTarget.y);
  camera.position.lerp(camTarget, Math.min(1, dt * 1.2));
  camera.lookAt(lookTarget);
  camera.updateMatrixWorld();

  // Waterline position on screen (for the ripple and shimmer shader).
  const wl = new THREE.Vector3(camera.position.x, 0, 10).project(camera);
  postU.uWaterY.value = (wl.y + 1) / 2;

  // Cursor target for the fish (only while the cursor has moved recently).
  const cursorActive = t - p.lastMove < 8 && S.sleepAmt < 0.5;
  const cursor = cursorActive ? pointerWorld(p.x, p.y, new THREE.Vector3()) : null;

  world.update(S, dt, t);
  creatures.update({
    mood, sleepAmt: S.sleepAmt, nightAmt: S.nightAmt, cursor,
    scatter: t < S.scatterUntil ? S.scatterPoint : null,
    flag: S.flag, ramadan: S.ramadan,
  }, dt, t);

  renderer.toneMappingExposure = mood.exposure * lerp(1, 0.35, S.sleepAmt) * lerp(1, 0.75, S.storm);
  postU.uTime.value = t;
  postU.uFlash.value = S.flash;
  if (draw) {
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
  }

  if (cfg.debug && hud) {
    hud.textContent = [
      `${z.y}-${String(z.m).padStart(2, '0')}-${String(z.d).padStart(2, '0')} ${String(z.h).padStart(2, '0')}:${String(z.min).padStart(2, '0')} ${cfg.timeZone}${clock.speed !== 1 ? ` x${clock.speed}` : ''}`,
      `sun ${sp.elevation.toFixed(1)}° az ${sp.azimuth.toFixed(0)}°  moon ${((1 - Math.cos(S.moonPhase * Math.PI * 2)) * 50).toFixed(0)}% lit`,
      `hijri ${ev.hijri ? `${ev.hijri.d}/${ev.hijri.m}/${ev.hijri.y}` : '?'}  ${ev.labels.join(', ') || 'no special day'}`,
      `mood ${S.mood}  errors ${S.errorStreak}  sleep ${S.sleepAmt.toFixed(2)}  fps ${fpsShown}`,
      `keys: 1-6 mood · d/w claude · e/s error/success · g commit · k/f/l cameos · n/y/r/z days · i iftar · t timelapse · p sleep`,
    ].join('\n');
  }
}

// A short hint for browser visitors (never shown in the Mac app).
const hint = document.getElementById('hint');
if (hint && !isMac && !capture) {
  const touch = matchMedia('(pointer: coarse)').matches;
  hint.textContent = touch ? 'Tap the water to feed the fish' : 'Click the water to feed the fish · press H for controls';
  hint.hidden = false;
  setTimeout(() => hint.classList.add('fade'), 12000);
}

if (params.has('mood')) setMood(params.get('mood'));
loop();
post({ type: 'ready' });
window.__tideReady = true;
if (capture) {
  window.__khorStep = (frames = 1) => {
    for (let i = 0; i < frames; i++) { virtualMs += 1000 / cfg.fps; frame(virtualMs, i === frames - 1); }
  };
  window.__khor = { devEvent, onClick, onPointer, setMood, S, nowS: () => nowS() };
}
if (cfg.debug) window.__tide = { world, creatures, S, scene, camera };
