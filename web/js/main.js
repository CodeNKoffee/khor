import * as THREE from '../vendor/three.module.min.js';
import { Sky } from '../vendor/jsm/objects/Sky.js';
import { Sea } from './water.js';
import { buildCity, buildBoats } from './city.js';
import { Life, seabedDepth } from './life.js';
import { Effects } from './fx.js';
import { createPost } from './post.js';
import { UW, underwater } from './underwater.js';
import { waterNormals, sand, moonTexture, drawMoon } from './textures.js';
import { sunPosition, moonPosition, themeFor, THEMES } from './calendar.js';
import { weather, startWeather, stopWeather } from './weather.js';
import { sfx } from './sound.js';

// ---------- renderer ----------
const canvas = document.createElement('canvas');
document.body.prepend(canvas);
const overlay = document.createElement('canvas');
overlay.id = 'dust';
document.body.appendChild(overlay);

// Phones and tablets on the website get a lighter scene: no bloom, 1x pixels, half the frame rate.
const lite = !!window.DD_SITE && matchMedia('(max-width: 720px), (pointer: coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.5;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xbfc9cc, 0.00016);
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.3, 60000);
const CAM = new THREE.Vector3(0, 4.2, 0);
const PITCH = THREE.MathUtils.degToRad(-4.5);
const LOOK = new THREE.Vector3(0, CAM.y + Math.tan(PITCH) * 1000, -1000);
camera.position.copy(CAM);
camera.lookAt(LOOK);

// ---------- sky ----------
const VIEW_AZ = THREE.MathUtils.degToRad(135); // we look south-east, towards downtown
const sky = new Sky();
sky.scale.setScalar(45000);
sky.renderOrder = -2;
scene.add(sky);
const skyU = sky.material.uniforms;
skyU.turbidity.value = 7.5;
skyU.rayleigh.value = 2.2;
skyU.mieCoefficient.value = 0.006;
skyU.mieDirectionalG.value = 0.86;

const nightDome = new THREE.Mesh(
  new THREE.SphereGeometry(30000, 48, 24),
  new THREE.ShaderMaterial({
    uniforms: { night: { value: 0 }, time: { value: 0 }, sand: { value: 0 }, twilight: { value: 0 }, sunDir: { value: new THREE.Vector3(0, 1, 0) } },
    side: THREE.BackSide, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position + cameraPosition, 1.0); }`,
    fragmentShader: `
      uniform float night, time, sand, twilight; uniform vec3 sunDir; varying vec3 vDir;
      float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main(){
        vec3 d = normalize(vDir);
        float up = max(d.y, 0.0);
        vec3 col = mix(vec3(0.010, 0.018, 0.040), vec3(0.002, 0.004, 0.012), pow(up, 0.5)) * night;
        // civil twilight afterglow: amber band under the sun, rose and violet elsewhere, deep blue overhead
        vec3 hs = normalize(vec3(sunDir.x, 0.0, sunDir.z) + 1e-5);
        float facing = dot(normalize(vec3(d.x, 0.0, d.z) + 1e-5), hs) * 0.5 + 0.5;
        float band = exp(-up * 7.0);
        vec3 glow = mix(vec3(0.16, 0.08, 0.16), vec3(1.0, 0.40, 0.10), pow(facing, 3.0)) * band;
        glow += vec3(0.9, 0.55, 0.25) * pow(facing, 24.0) * exp(-up * 3.0) * 0.6;
        vec3 high = mix(vec3(0.10, 0.12, 0.26), vec3(0.03, 0.07, 0.20), pow(up, 0.6)) * (1.0 - band);
        col += (glow + high) * twilight * (1.0 - sand * 0.7);
        // sodium-orange glow of the city on the low haze, strongest towards downtown (-z)
        float toward = smoothstep(-0.2, -1.0, d.z);
        col += vec3(0.16, 0.085, 0.04) * exp(-up * 9.0) * night * (0.35 + 0.65 * toward);
        vec3 q = floor(d * 520.0);
        float s = hash(q);
        float star = step(0.9984, s) * smoothstep(0.04, 0.35, up) * (0.6 + 0.4 * sin(time * 1.7 + s * 300.0));
        col += vec3(star) * night * 0.9 * (1.0 - sand);
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
nightDome.renderOrder = -1;
nightDome.frustumCulled = false;
scene.add(nightDome);

const moonTex = moonTexture();
const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, depthWrite: false, fog: false, transparent: true }));
moon.scale.setScalar(260);
scene.add(moon);
let moonPhaseDrawn = -1;

// environment map from the sky, for reflections on glass and water-lit metal
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
const envSky = new Sky();
envSky.scale.setScalar(4000);
envScene.add(envSky);
const envNight = new THREE.Mesh(new THREE.SphereGeometry(3000, 16, 8), new THREE.MeshBasicMaterial({ color: 0x0d1018, side: THREE.BackSide }));
envScene.add(envNight);
let envRT = null, envAlt = 99, envAt = -999;

// ---------- light ----------
const sun = new THREE.DirectionalLight(0xffffff, 3);
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbcd3e6, 0xb39c7a, 0.5);
scene.add(hemi);
const moonLight = new THREE.DirectionalLight(0x9db4ff, 0);
scene.add(moonLight);

// ---------- world ----------
const sea = new Sea(waterNormals(256));
scene.add(sea);

const bedGeo = new THREE.PlaneGeometry(500, 420, 160, 140).rotateX(-Math.PI / 2);
{
  const p = bedGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i) - 150;
    p.setXYZ(i, x, -seabedDepth(x, z) + Math.sin(x * 0.7) * Math.cos(z * 0.5) * 0.06, z);
  }
  bedGeo.computeVertexNormals();
  const uv = bedGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 70, uv.getY(i) * 60);
}
const seabed = new THREE.Mesh(bedGeo, underwater(new THREE.MeshStandardMaterial({ map: sand(), roughness: 1 })));
scene.add(seabed);

const city = buildCity(scene);
const boats = buildBoats(scene);
const fx = new Effects(scene, sea, overlay);
const life = new Life(scene, fx);
const post = createPost(renderer, scene, camera);

// ---------- state ----------
const state = {
  native: false,
  mouse: { x: 0.5, y: 0.5, inside: false, moved: -99, sx: 0.5, sy: 0.5, speed: 0 },
  appMood: 'default', call: false, idle: 0, battery: false, visible: true, paused: false,
  audio: { bass: 0, level: 0, at: -99, peak: 0.01, norm: 0, prev: 0, beat: false, lastBeat: -9, since: -1, lastLoud: -99, fake: false },
  dev: null, devUntil: 0,
  themeId: 'none', override: null, envOverride: null,
  moodOverride: null, iftarDoneFor: '', previewStreak: 0,
  dim: 1,
  clock: null,   // the intro drives the time of day: minutes after midnight
  cam: null,     // the intro drives the camera: (camera, dt) => void
  manual: false, // the trailer recorder steps frames itself
  onStep: null,  // the intro's timeline, run every frame
};
const introMode = document.body.dataset.intro || '';
let t = 0;

const MOODS = [
  ['calm', /^(com\.microsoft\.VSCode|com\.todesktop\.|com\.exafunction|com\.apple\.dt\.Xcode|com\.apple\.Terminal|com\.googlecode\.iterm2|dev\.warp|com\.mitchellh\.ghostty|com\.anthropic\.|com\.jetbrains\.|dev\.zed\.)/],
  ['busy', /^(com\.tinyspeck\.slackmacgap|net\.whatsapp|desktop\.WhatsApp|ru\.keepcoder\.Telegram|com\.hnc\.Discord|com\.apple\.MobileSMS|com\.microsoft\.teams)/],
  ['music', /^(com\.spotify\.client|com\.apple\.Music)/],
  ['call', /^(us\.zoom\.xos|com\.apple\.FaceTime)/],
  ['hi', /^com\.apple\.finder$/],
];
function moodFor(bundle, name) {
  if (/YouTube Music/i.test(name)) return 'music';
  for (const [m, re] of MOODS) if (re.test(bundle)) return m;
  return 'default';
}

// ---------- events from the native app (or the browser preview) ----------
const handlers = {
  mouse(d) {
    const m = state.mouse;
    m.inside = d.inside;
    if (!d.inside) return;
    const now = performance.now() / 1000;
    const dx = d.x - m.x, dy = d.y - m.y;
    m.speed = Math.hypot(dx, dy) / Math.max(1 / 60, now - (m.last || now - 1));
    m.last = now;
    m.x = d.x; m.y = d.y; m.moved = t;
  },
  click(d) { state.mouse.x = d.x; state.mouse.y = d.y; pendingClick = true; },
  app(d) { state.appMood = moodFor(d.bundle || '', d.name || ''); },
  call(d) { state.call = !!d.active; },
  idle(d) { state.idle = d.seconds; },
  power(d) { state.battery = !!d.battery; resize(); },
  visible(d) { state.visible = d.visible; },
  pause(d) { state.paused = d.paused; },
  audio(d) { const a = state.audio; a.bass = d.bass; a.level = d.level; a.at = t; if (d.level > 0.002) a.realAt = t; },
  moodOverride(d) { state.moodOverride = d.mood && d.mood !== 'auto' ? d.mood : null; },
  summon(d) { summon(d.what); },
  weather(d) { if (d.on) startWeather(); else { stopWeather(); refreshTheme(); } },
  dev(d) {
    if (d.kind === 'done') { setDev('done', 7); life.celebrate(t); }
    else if (d.kind === 'waiting') setDev('waiting', 9);
    else if (d.kind === 'commit') { life.flamingoFlight(t); life.fish.slice(0, 4).forEach((f) => fx.bubbleFrom(f.pos, 3)); }
    else if (d.kind === 'streakBroken') { life.falconAt = t; fx.burst(['#F5C542', '#FFFFFF', '#00A6C7'], true); }
    else if (d.kind === 'iftar') fireIftar(false);
    else if (d.kind === 'error') {
      if (d.long) { setDev('errorLong', 12); fx.sandstorm(12, t); }
      else { setDev('error', 2.5); life.scatter(t, new THREE.Vector3(0, -1.5, -20), d.streak || 1); }
    }
  },
  previewTheme(d) {
    const id = d.id;
    state.override = null; state.envOverride = null; fx.sandTarget = 0;
    if (id === 'night' || id === 'day') state.envOverride = id;
    else if (id === 'sandstorm') fx.sandTarget = 1;
    else if (id !== 'auto') { state.override = id; state.envOverride = 'night'; }
    refreshTheme();
  },
};
// WebKit stops animation frames while the desktop is covered, so a snapshot renders a frame itself.
handlers.snapshot = (d) => {
  snapshotPending = false;
  const frames = Math.max(1, Math.min(240, (d && d.frames) || 1)); // snapshot-long lets effects develop first
  for (let i = 0; i < frames; i++) step(frames > 1 ? 1 / 30 : 1 / 60);
  window.webkit?.messageHandlers?.desk?.postMessage({ type: 'snapshot', data: canvas.toDataURL('image/jpeg', 0.85) });
};
let pendingClick = false, snapshotPending = false;
function setDev(kind, seconds) { state.dev = kind; state.devUntil = t + seconds; }

function summon(what) {
  if (what === 'whale-shark') life.summonShark(t);
  else if (what === 'falcon') life.falconAt = t;
  else if (what === 'flamingos') life.flamingoFlight(t);
  else if (what === 'feed') fx.dropFood((Math.random() - 0.5) * 5, -9 - Math.random() * 4, t);
  else if (what === 'fireworks') {
    const own = THEMES[state.themeId]?.colors;
    const colors = own && own.length ? own : THEMES.nye.colors;
    for (let i = 0; i < 5; i++) setTimeout(() => fx.burst(colors, true), i * 350);
  }
}

/** The iftar cannon. When the scene fires it by itself at sunset, it asks the app for the boom. */
function fireIftar(askForSound) {
  fx.iftarCannon();
  if (askForSound) window.webkit?.messageHandlers?.desk?.postMessage({ type: 'sound', key: 'iftar-cannon' });
}

window.desk = {
  receive(type, data) {
    state.native = true;
    const hud = document.getElementById('hud'); // the browser preview's help line has no place in the app
    if (hud) hud.style.display = 'none';
    handlers[type]?.(data || {});
  },
};

// ---------- theme and sky ----------
const params = new URLSearchParams(location.search);
// Everything follows real Dubai: the sun, moon, special days and prayer-month calendar are computed for
// Dubai at the real moment, whatever this Mac's clock or time zone says. Weather comes from Open-Meteo.
const DUBAI_MS = 4 * 3600000; // UTC+4, no daylight saving
function now() {
  const tp = params.get('time'); // preview: ?time=21:30 is 9:30 pm in Dubai
  if (tp || state.clock !== null) {
    const [h, m] = tp ? tp.split(':').map(Number) : [0, state.clock];
    const day = Math.floor((Date.now() + DUBAI_MS) / 86400000) * 86400000;
    return new Date(day + (h * 60 + (m || 0)) * 60000 - DUBAI_MS);
  }
  return new Date();
}
if (params.get('theme')) state.override = params.get('theme');

function refreshTheme() {
  state.themeId = state.override || themeFor(now());
  boats.setLanterns(!!THEMES[state.themeId]?.lanterns);
  fx.sandTarget = Math.max(fx.sandTarget === 1 ? 1 : 0, weather.dust);
}
refreshTheme();
setInterval(refreshTheme, 30000);

const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3();
const env = { day: 1, golden: 0, night: 0, sunUp: 1, alt: 0.5 };
const toDir = (alt, az, out) => {
  const rel = az - VIEW_AZ;
  return out.set(Math.sin(rel) * Math.cos(alt), Math.sin(alt), -Math.cos(rel) * Math.cos(alt));
};
const hazeDay = new THREE.Color(0xc3ccce), hazeGold = new THREE.Color(0xdcae86), hazeNight = new THREE.Color(0x1d2330), hazeSand = new THREE.Color(0xb98d5c), hazeCloud = new THREE.Color(0x9aa3a8);
const tmpC = new THREE.Color();

// weather eased towards the live reading so a new forecast never pops
const wx = { cloud: 0, fog: 0, rain: 0 };
let prevSunDeg = null;
function updateSky() {
  const date = now();
  let { altitude, azimuth } = sunPosition(date);
  if (state.envOverride === 'night') { altitude = -0.45; azimuth = THREE.MathUtils.degToRad(300); }
  if (state.envOverride === 'day') { altitude = 0.85; azimuth = THREE.MathUtils.degToRad(190); }
  const fountainNight = fx.fountainLevel * 0.5; // the fountain show leans towards dusk, like the real one
  toDir(altitude, azimuth, sunDir);
  const deg = THREE.MathUtils.radToDeg(altitude);

  // Iftar cannon: during Ramadan, once, as the sun sets over Dubai (centre of the disc at -0.833°).
  const dayKey = date.toISOString().slice(0, 10);
  if (state.themeId === 'ramadan' && prevSunDeg !== null && prevSunDeg > -0.833 && deg <= -0.833 && state.iftarDoneFor !== dayKey) {
    state.iftarDoneFor = dayKey;
    fireIftar(true);
  }
  prevSunDeg = deg;
  env.alt = altitude;
  env.day = THREE.MathUtils.smoothstep(deg, -6, 10) * (1 - fountainNight);
  env.golden = Math.exp(-Math.pow((deg - 3) / 6, 2));
  env.night = 1 - THREE.MathUtils.smoothstep(deg, -12, -2) * (1 - fountainNight * 0.8);
  env.sunUp = THREE.MathUtils.smoothstep(deg, -2, 6);
  env.twilight = Math.exp(-Math.pow((deg + 3) / 4.5, 2));
  env.lights = Math.max(env.night, 1 - THREE.MathUtils.smoothstep(deg, -7, 4), fountainNight);
  nightDome.material.uniforms.twilight.value = env.twilight;
  nightDome.material.uniforms.sunDir.value.copy(sunDir);

  skyU.sunPosition.value.copy(sunDir);
  const ease = 0.02;
  wx.cloud += (weather.cloud - wx.cloud) * ease; wx.fog += (weather.fog - wx.fog) * ease; wx.rain += (weather.rain - wx.rain) * ease;
  fx.rainTarget = wx.rain;
  const grey = Math.max(wx.cloud * 0.55, wx.rain * 0.8, wx.fog);
  skyU.turbidity.value = 7.5 + fx.sand * 10 + wx.cloud * 6 + wx.fog * 8;
  envSky.material.uniforms.sunPosition.value.copy(sunDir);
  envSky.material.uniforms.turbidity.value = skyU.turbidity.value;
  nightDome.material.uniforms.night.value = env.night;
  nightDome.material.uniforms.sand.value = fx.sand;

  sun.position.copy(sunDir).multiplyScalar(1000);
  const warm = THREE.MathUtils.clamp(1 - deg / 25, 0, 1);
  sun.color.setRGB(1, 0.96 - warm * 0.3, 0.9 - warm * 0.55);
  sun.intensity = 3.2 * env.sunUp * (1 - fx.sand * 0.6) * (1 - grey * 0.65);
  hemi.intensity = 0.06 + 0.5 * env.day;
  hemi.color.setRGB(0.72, 0.82, 0.92).lerp(new THREE.Color(0.2, 0.25, 0.4), env.night);

  // moon with its real phase (crescents in Ramadan, full mid-month)
  const mp = moonPosition(date);
  let mAlt = mp.altitude, mAz = mp.azimuth;
  if (state.envOverride === 'night' && mAlt < 0.15) { mAlt = 0.3; mAz = THREE.MathUtils.degToRad(112); }
  toDir(mAlt, mAz, moonDir);
  moon.position.copy(moonDir).multiplyScalar(15000);
  moon.visible = mAlt > -0.02 && env.day < 0.8;
  moon.material.color.setScalar(1.6 + env.night * 2);
  moon.material.opacity = 1 - env.day * 0.9;
  const phaseKey = Math.round(mp.phase * 60);
  if (phaseKey !== moonPhaseDrawn) { drawMoon(moonTex, mp.phase); moonPhaseDrawn = phaseKey; }
  const a = moonDir.clone().project(camera), b = sunDir.clone().multiplyScalar(15000).project(camera);
  moon.material.rotation = Math.atan2(b.y - a.y, (b.x - a.x) * camera.aspect) + (mp.phase > 0.5 ? Math.PI : 0) * 0;
  moonLight.position.copy(moonDir).multiplyScalar(1000);
  moonLight.intensity = mAlt > 0 ? env.night * 0.25 * Math.sin(mp.phase * Math.PI) : 0;

  // coastal haze colour follows the light
  tmpC.copy(hazeDay).lerp(hazeGold, env.golden * 0.8).lerp(hazeNight, env.night).lerp(hazeSand, fx.sand);
  tmpC.lerp(hazeCloud.clone().multiplyScalar(0.35 + 0.65 * env.day), grey * 0.7);
  scene.fog.color.copy(tmpC);
  scene.fog.density = 0.00016 + fx.sand * 0.0011 + wx.fog * 0.0012 + wx.rain * 0.00025;
  renderer.toneMappingExposure = THREE.MathUtils.lerp(1.1, 0.34, env.day) * (1 - fx.sand * 0.15);

  // refresh the reflection environment when the light has meaningfully changed
  if (Math.abs(altitude - envAlt) > 0.012 || t - envAt > 90) {
    envNight.visible = env.night > 0.5;
    envRT?.dispose();
    envRT = pmrem.fromScene(envScene, 0, 1, 10000);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 1;
    envAlt = altitude; envAt = t;
  }

  const u = sea.material.uniforms;
  u.sunDirection.value.copy(sunDir);
  u.sunColor.value.copy(sun.color);
  u.daylight.value = Math.max(env.day, 0.04);
  UW.uSun.value = Math.max(env.sunUp * (1 - fx.sand * 0.5), 0.14);
  UW.uNight.value = env.night * 0.5;
  UW.uDeep.value.setRGB(0.03, 0.27, 0.3).multiplyScalar(0.35 + 0.65 * env.day);
}

// ---------- cursor in the world ----------
const ray = new THREE.Raycaster();
const surfPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const deepPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1.3);
const cursor = { surface: null, deep: null, recent: false, flick: false };
const _s = new THREE.Vector3(), _d = new THREE.Vector3();
let lastRipple = 0;

function updateCursor() {
  const m = state.mouse;
  cursor.recent = m.inside && t - m.moved < 4;
  ray.setFromCamera({ x: m.x * 2 - 1, y: -(m.y * 2 - 1) }, camera);
  const hitS = ray.ray.intersectPlane(surfPlane, _s);
  const hitD = ray.ray.intersectPlane(deepPlane, _d);
  cursor.surface = hitS && -hitS.z < 120 ? hitS : null;
  cursor.deep = hitD && -hitD.z < 60 ? hitD : null;
  cursor.flick = cursor.recent && m.speed > 2.2 && t - m.moved < 0.1;
  if (cursor.surface && t - m.moved < 0.05 && t - lastRipple > 0.14 && m.speed > 0.05) {
    sea.addRipple(cursor.surface.x, cursor.surface.z, THREE.MathUtils.clamp(m.speed * 0.6, 0.25, 1), t);
    lastRipple = t;
  }
  if (pendingClick) {
    pendingClick = false;
    if (cursor.surface) fx.dropFood(cursor.surface.x, cursor.surface.z, t);
  }
}

// ---------- audio ----------
function updateAudio(dt) {
  const a = state.audio;
  const forcedMusic = state.moodOverride === 'music' && !(t - (a.realAt ?? -99) < 1.5);
  if (a.fake || forcedMusic) { a.bass = 0.05 * Math.pow(0.5 + 0.5 * Math.sin(t * Math.PI * 4), 6) + 0.01; a.level = 0.05; a.at = t; }
  const fresh = t - a.at < 0.4;
  const bass = fresh ? a.bass : 0, level = fresh ? a.level : 0;
  a.peak = Math.max(a.peak * Math.exp(-dt * 0.25), bass, 0.004);
  const norm = THREE.MathUtils.clamp(bass / a.peak, 0, 1);
  a.beat = norm > 0.78 && norm - a.prev > 0.1 && t - a.lastBeat > 0.25;
  if (a.beat) a.lastBeat = t;
  a.prev = norm;
  a.norm = THREE.MathUtils.lerp(a.norm, norm, 0.35);
  if (level > 0.002) { a.lastLoud = t; if (a.since < 0) a.since = t; }
  else if (t - a.lastLoud > 3) a.since = -1;
  const playing = a.since >= 0 ? t - a.since : 0;
  return {
    active: playing > 1.2,
    bass: playing > 1.2 ? a.norm : 0,
    beat: a.beat,
    fountainOn: playing > 8 || ((state.appMood === 'music' || state.moodOverride === 'music') && playing > 1.2),
  };
}

// ---------- mood ----------
const OVERRIDE_MOODS = { default: 'default', coding: 'calm', chat: 'busy', music: 'default', call: 'quiet', finder: 'hi' };
function currentMood() {
  if (state.moodOverride) return OVERRIDE_MOODS[state.moodOverride] || 'default';
  if (state.call || state.appMood === 'call') return 'quiet';
  if (state.idle > 300) return 'sleep';
  if (state.appMood === 'music') return 'default';
  return state.appMood;
}

// ---------- loop ----------
let last = performance.now();
let waitingBubbles = 0;
function frame(ms) {
  requestAnimationFrame(frame);
  if (state.paused || !state.visible || state.manual) { last = ms; return; }
  const behindText = document.body.classList.contains('info-open'); // the story page covers the water: ease off
  const minDt = 1000 / (lite ? (behindText ? 15 : 30) : state.battery ? 30 : 60);
  if (ms - last < minDt - 2) return;
  const dt = Math.min((ms - last) / 1000, 0.1);
  last = ms;
  step(dt);
}

function step(dt) {
  t += dt;

  // gentle parallax: the camera drifts with the cursor; the skyline moves less than the foreground
  const m = state.mouse;
  m.sx += (m.x - m.sx) * Math.min(1, dt * 1.5);
  m.sy += (m.y - m.sy) * Math.min(1, dt * 1.5);
  if (state.cam) state.cam(camera, dt);
  else {
    camera.position.set(CAM.x + (m.sx - 0.5) * 1.6, CAM.y - (m.sy - 0.5) * 0.5, CAM.z);
    camera.lookAt(LOOK);
  }
  state.onStep?.(dt);

  updateSky();
  updateCursor();
  const audio = updateAudio(dt);
  const mood = currentMood();
  const dev = t < state.devUntil ? state.dev : null;
  const theme = THEMES[state.themeId] || THEMES.none;

  if (dev === 'waiting' && t > waitingBubbles) { life.fish.forEach((f) => fx.bubbleFrom(f.pos, 1)); waitingBubbles = t + 0.6; }

  life.update({ t, dt, mood, cursor, audio, dev, night: env.night });
  fx.update({ t, dt, theme, night: env.night, audio, fountainOn: audio.fountainOn });
  city.update(t, env.lights, theme.burjShow ? theme.colors : (fx.fountainLevel > 0.3 ? ['#ffffff', '#9ad7ff', '#ffe2a8'] : null), audio.bass);
  boats.update(t, dt);

  UW.uTime.value = t;
  const su = sea.material.uniforms;
  su.time.value = t;
  su.choppiness.value = THREE.MathUtils.lerp(su.choppiness.value, ({ calm: 0.6, busy: 1.5 }[mood] ?? 0.85) + fx.sand * 1.2, dt * 0.5);
  nightDome.material.uniforms.time.value = t;

  const targetDim = mood === 'sleep' ? 0.55 : mood === 'quiet' ? 0.85 : 1;
  state.dim += (targetDim - state.dim) * Math.min(1, dt * 0.7);
  post.render(t, state.dim);
}

// ---------- sizing ----------
const fixedSize = (params.get('size') || '').match(/^(\d+)x(\d+)$/); // the trailer renders at an exact size
function resize() {
  const w = fixedSize ? +fixedSize[1] : innerWidth, h = fixedSize ? +fixedSize[2] : innerHeight;
  const pr = fixedSize || lite ? 1 : Math.min(devicePixelRatio, state.battery ? 1 : 1.5);
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h, false);
  post.setSize(w, h, pr);
  sea.setSize(w * pr * (lite ? 0.35 : 0.5), h * pr * (lite ? 0.35 : 0.5));
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  overlay.width = w; overlay.height = h;
}
addEventListener('resize', resize);
if (lite) post.bloom.enabled = false;
addEventListener('visibilitychange', () => { if (window.DD_SITE) state.visible = !document.hidden; });
resize();
requestAnimationFrame(frame);

// ---------- browser preview (no native app) ----------
setTimeout(() => {
  if (state.native || window.DD_NATIVE || introMode) return;
  const hud = document.getElementById('hud') || document.createElement('div');
  if (!window.DD_SITE) hud.style.display = 'block';
  hud.innerHTML = 'Preview &middot; click = food &middot; 1 done &middot; 2 waiting &middot; 3 error &middot; 4 long error &middot; o success &middot; g commit &middot; i iftar cannon &middot; m music &middot; c call &middot; s sleep &middot; f Finder &middot; v code &middot; b chat &middot; k whale shark &middot; j falcon &middot; y flamingos &middot; w fireworks &middot; n night &middot; d day &middot; t special days &middot; x sound on/off';
  addEventListener('mousemove', (e) => handlers.mouse({ x: e.clientX / innerWidth, y: e.clientY / innerHeight, inside: true }));
  // Sounds in the browser demo (the Mac app plays its own). Silent in the call mood, like the app.
  const play = (name, ...args) => { if (!state.call) sfx[name](...args); };
  addEventListener('click', (e) => {
    sfx.unlock();
    if (e.target.closest && e.target.closest('[data-no-food]')) return;
    handlers.click({ x: e.clientX / innerWidth, y: e.clientY / innerHeight });
    play('feed');
  });
  const ids = ['auto', 'uae-national', 'nye', 'ramadan', 'eid-fitr', 'eid-adha', 'flag-day', 'sandstorm'];
  let ti = 0, streak = 0;
  addEventListener('keydown', (e) => {
    if (document.body.classList.contains('info-open') || document.body.classList.contains('tv-open')) return;
    // feeding is a key combination, the same as the Mac app's, so it never collides with typing
    if (e.ctrlKey && e.altKey && !e.metaKey && e.code === 'KeyF') { e.preventDefault(); sfx.unlock(); handlers.click({ x: state.mouse.x, y: state.mouse.y }); play('feed'); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    sfx.unlock();
    const k = e.key.toLowerCase();
    if (k === '1') { streak = 0; handlers.dev({ kind: 'done' }); play('done'); }
    if (k === '2') { handlers.dev({ kind: 'waiting' }); play('waiting'); }
    if (k === '3') {
      streak++;
      handlers.dev({ kind: 'error', streak, long: streak >= 4 });
      if (streak >= 4) { fx.sandstorm(12, t); play('long'); } else play('error', streak);
    }
    if (k === '4') { streak = Math.max(streak, 4); handlers.dev({ kind: 'error', streak, long: true }); fx.sandstorm(12, t); play('long'); }
    if (k === 'o') { if (streak >= 4) { handlers.dev({ kind: 'streakBroken' }); play('streakBroken'); } streak = 0; }
    if (k === 'g') { handlers.dev({ kind: 'commit' }); play('commit'); }
    if (k === 'i') { handlers.dev({ kind: 'iftar' }); play('iftar'); }
    if (k === 'k') { summon('whale-shark'); play('play', 'whale-shark'); }
    if (k === 'j') { summon('falcon'); play('play', 'falcon'); }
    if (k === 'y') { summon('flamingos'); play('play', 'flamingos'); }
    if (k === 'w') { summon('fireworks'); play('play', 'fireworks'); }
    if (k === 'x') sfx.toggleMute();
    if (k === 'm') state.audio.fake = !state.audio.fake;
    if (k === 'c') state.call = !state.call;
    if (k === 's') state.idle = state.idle > 300 ? 0 : 400;
    if (k === 'f') state.appMood = state.appMood === 'hi' ? 'default' : 'hi';
    if (k === 'v') state.appMood = 'calm';
    if (k === 'b') state.appMood = 'busy';
    if (k === 'n') handlers.previewTheme({ id: state.envOverride === 'night' ? 'auto' : 'night' });
    if (k === 'd') handlers.previewTheme({ id: state.envOverride === 'day' ? 'auto' : 'day' });
    if (k === 't') { ti = (ti + 1) % ids.length; handlers.previewTheme({ id: ids[ti] }); hud.dataset.theme = ids[ti]; }
  });
}, 1200);

// test hooks
window.__dd = { state, life, fx, env, camera, scene, handlers, canvas, step, refreshTheme, CAM, LOOK, get t() { return t; } };
if (introMode) import('./intro.js').then((m) => m.startIntro(window.__dd, introMode === 'trailer' || params.has('trailer'), params.has('record')));
