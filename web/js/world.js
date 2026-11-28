// The static world: sky, sea, seabed, skyline, lights, fountain, fireworks, dust.
import * as THREE from './three.module.js';

// Uniforms shared by every underwater material.
export const UW = {
  uShallow: { value: new THREE.Color(0x1d7f9c) },
  uDeep: { value: new THREE.Color(0x05304a) },
  uFogD: { value: 0.03 },
  uTime: { value: 0 },
  uCaustic: { value: 1 },
};

// Patches a standard material so it fades into blue water below y = 0.
export function underwater(mat) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, UW);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 tideW = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          tideW = instanceMatrix * tideW;
        #endif
        vWPos = (modelMatrix * tideW).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWPos;
        uniform vec3 uShallow; uniform vec3 uDeep; uniform float uFogD;
        uniform float uTime; uniform float uCaustic;`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        if (vWPos.y < 0.0) {
          float dist = length(vWPos - cameraPosition);
          float depth = clamp(-vWPos.y / 7.0, 0.0, 1.0);
          vec2 cp = vWPos.xz * 1.3;
          float c = sin(cp.x + uTime * 1.1) * sin(cp.y * 1.2 - uTime * 0.9)
                  + sin((cp.x + cp.y) * 0.7 + uTime * 1.6);
          gl_FragColor.rgb *= 1.0 + 0.18 * uCaustic * max(c, 0.0) * (1.0 - depth);
          gl_FragColor.rgb *= mix(vec3(1.0), vec3(0.6, 0.88, 1.0), 0.35);
          float f = clamp(1.0 - exp(-dist * uFogD) + depth * 0.08, 0.0, 1.0);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uShallow, uDeep, depth), f);
        }`);
  };
  return mat;
}

const lerp = THREE.MathUtils.lerp;
const clamp = THREE.MathUtils.clamp;

// Sky colour keyframes by sun elevation (degrees).
const SKY_KEYS = [
  [-18, 0x01040b, 0x050c18],
  [-10, 0x040b1d, 0x0f1c33],
  [-4, 0x0d1a3c, 0x4a2e52],
  [0, 0x2a477a, 0xf0884a],
  [6, 0x3a6fb8, 0xf5b37a],
  [15, 0x3778cc, 0xcfe0ee],
  [40, 0x2d72d2, 0xa8d2f2],
];
function skyColors(elev, outZ, outH) {
  let a = SKY_KEYS[0], b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (elev >= SKY_KEYS[i][0] && elev <= SKY_KEYS[i + 1][0]) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
  }
  const t = a === b ? 0 : clamp((elev - a[0]) / (b[0] - a[0]), 0, 1);
  if (elev < SKY_KEYS[0][0]) { outZ.setHex(a[1]); outH.setHex(a[2]); return; }
  if (elev > SKY_KEYS[SKY_KEYS.length - 1][0]) { outZ.setHex(b[1]); outH.setHex(b[2]); return; }
  outZ.setHex(a[1]).lerp(new THREE.Color(b[1]), t);
  outH.setHex(a[2]).lerp(new THREE.Color(b[2]), t);
}

// The camera looks out from the sea towards the south-east.
const VIEW_AZIMUTH = 135;
export function dirFromAzEl(az, el, out = new THREE.Vector3()) {
  const r = (az - VIEW_AZIMUTH) * Math.PI / 180, e = el * Math.PI / 180;
  return out.set(Math.sin(r) * Math.cos(e), Math.sin(e), -Math.cos(r) * Math.cos(e));
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createWorld(scene) {
  const W = {};
  const tmpV = new THREE.Vector3();

  // ---------- Sky ----------
  const skyU = {
    uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, .9, .7) },
    uDust: { value: 0 }, uDustCol: { value: new THREE.Color(0xc8924f) },
    uStorm: { value: 0 },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(950, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: skyU, side: THREE.BackSide, depthWrite: false,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec3 vDir; uniform vec3 uZenith, uHorizon, uSunDir, uSunCol, uDustCol;
        uniform float uDust, uStorm;
        void main(){
          float h = clamp(vDir.y, -0.1, 1.0);
          vec3 col = mix(uHorizon, uZenith, pow(max(h, 0.0), 0.55));
          float sd = max(dot(normalize(vDir), uSunDir), 0.0);
          col += uSunCol * (pow(sd, 900.0) * 6.0 + pow(sd, 12.0) * 0.35) * (1.0 - uDust * 0.8);
          col = mix(col, uDustCol * (0.35 + 0.65 * max(uSunDir.y + 0.2, 0.0)), uDust * (1.0 - h * 0.4));
          col = mix(col, vec3(0.12, 0.13, 0.17) * (0.6 + 0.4 * h), uStorm);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );
  sky.renderOrder = -10;
  scene.add(sky);

  // Stars
  const starGeo = new THREE.BufferGeometry();
  const sp = [], ss = [];
  for (let i = 0; i < 900; i++) {
    const u = Math.random(), v = Math.random() * 0.9 + 0.08;
    const th = u * Math.PI * 2, ph = Math.asin(v);
    sp.push(Math.cos(th) * Math.cos(ph) * 900, Math.sin(ph) * 900, Math.sin(th) * Math.cos(ph) * 900);
    ss.push(Math.random());
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  starGeo.setAttribute('seed', new THREE.Float32BufferAttribute(ss, 1));
  const starU = { uNight: { value: 0 }, uTime: { value: 0 } };
  const stars = new THREE.Points(starGeo, new THREE.ShaderMaterial({
    uniforms: starU, transparent: true, depthWrite: false,
    vertexShader: `attribute float seed; varying float vS; uniform float uTime;
      void main(){ vS = seed; gl_PointSize = 1.0 + seed * 1.8;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying float vS; uniform float uNight; uniform float uTime;
      void main(){ float tw = 0.6 + 0.4 * sin(uTime * (1.0 + vS * 3.0) + vS * 40.0);
      gl_FragColor = vec4(vec3(1.0), uNight * tw * (0.4 + vS * 0.6)); }`,
  }));
  scene.add(stars);

  // Moon (sprite redrawn when the phase changes)
  const moonCanvas = document.createElement('canvas'); moonCanvas.width = moonCanvas.height = 128;
  const moonTex = new THREE.CanvasTexture(moonCanvas); moonTex.colorSpace = THREE.SRGBColorSpace;
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false, fog: false }));
  moon.scale.set(34, 34, 1);
  moon.position.set(-260, 300, -700);
  scene.add(moon);
  let lastPhase = -1;
  function drawMoon(phase) {
    const g = moonCanvas.getContext('2d'), r = 40, c = 64;
    g.clearRect(0, 0, 128, 128);
    const glow = g.createRadialGradient(c, c, r * 0.8, c, c, 62);
    glow.addColorStop(0, 'rgba(220,230,255,0.25)'); glow.addColorStop(1, 'rgba(220,230,255,0)');
    g.fillStyle = glow; g.fillRect(0, 0, 128, 128);
    // Light each pixel of a sphere from the phase angle (waxing = lit on the right).
    const img = g.getImageData(0, 0, 128, 128), d = img.data;
    const a = phase * Math.PI * 2, lx = Math.sin(a), lz = -Math.cos(a);
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const q = 1 - (x * x + y * y) / (r * r);
      if (q < 0) continue;
      const nz = Math.sqrt(q), lit = (x / r) * lx + nz * lz;
      const v = lit > 0 ? 0.75 + 0.25 * Math.min(1, lit * 4) : 0.1;
      const i = ((c + y) * 128 + (c + x)) * 4;
      d[i] = 242 * v; d[i + 1] = 240 * v; d[i + 2] = 230 * v; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    moonTex.needsUpdate = true;
  }

  // ---------- Lights ----------
  const hemi = new THREE.HemisphereLight(0xbfdfff, 0x3a3020, 0.6);
  const sun = new THREE.DirectionalLight(0xfff1dd, 2.2);
  const moonLight = new THREE.DirectionalLight(0x8fa8ff, 0.0);
  moonLight.position.set(-0.4, 0.5, -0.8);
  scene.add(hemi, sun, sun.target, moonLight);

  scene.fog = new THREE.FogExp2(0xa8d2f2, 0.0022);

  // ---------- Sea surface ----------
  const seaU = {
    uTime: { value: 0 }, uSunDir: skyU.uSunDir, uSunCol: skyU.uSunCol,
    uZenith: skyU.uZenith, uHorizon: skyU.uHorizon,
    uDeep: { value: new THREE.Color(0x0b3a4f) },
    uMoon: { value: 0 }, uFogCol: { value: new THREE.Color() }, uFogD: { value: 0.0022 },
    uCity: { value: 0 }, uBeat: { value: 0 },
  };
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(1600, 1000, 1, 1),
    new THREE.ShaderMaterial({
      uniforms: seaU,
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vW; uniform float uTime, uMoon, uFogD, uCity, uBeat;
        uniform vec3 uSunDir, uSunCol, uZenith, uHorizon, uDeep, uFogCol;
        vec2 wave(vec2 p, vec2 d, float k, float s, float a){ return d * cos(dot(p, d) * k + uTime * s) * a; }
        void main(){
          vec2 p = vW.xz; vec2 g = vec2(0.0);
          g += wave(p, vec2(0.8, 0.6), 0.9, 1.1, 0.6);
          g += wave(p, vec2(-0.5, 0.86), 1.7, 1.7, 0.35);
          g += wave(p, vec2(0.2, -0.98), 3.1, 2.3, 0.2 + uBeat * 0.3);
          g += wave(p, vec2(0.95, 0.31), 5.3, 3.1, 0.1);
          vec3 n = normalize(vec3(-g.x * 0.12, 1.0, -g.y * 0.12));
          vec3 v = normalize(cameraPosition - vW);
          float fres = pow(1.0 - max(dot(n, v), 0.0), 4.0);
          vec3 r = reflect(-v, n);
          vec3 refl = mix(uHorizon, uZenith, clamp(r.y * 2.0, 0.0, 1.0));
          vec3 col = mix(uDeep, refl, 0.25 + 0.7 * fres);
          float spec = pow(max(dot(r, uSunDir), 0.0), 260.0) * smoothstep(-0.05, 0.05, uSunDir.y);
          col += uSunCol * spec * 4.0;
          // Warm city-light shimmer on the water at night.
          float streak = pow(max(sin(p.x * 0.35 + g.x * 2.0) * 0.5 + 0.5, 0.0), 8.0);
          col += vec3(1.0, 0.75, 0.4) * streak * uCity * 0.25 * smoothstep(-200.0, -60.0, vW.z) * smoothstep(5.0, -40.0, vW.z);
          col += vec3(0.6, 0.7, 1.0) * pow(max(dot(r, normalize(vec3(-0.3, 0.35, -0.85))), 0.0), 180.0) * uMoon;
          float d = length(cameraPosition - vW);
          col = mix(col, uFogCol, 1.0 - exp(-d * uFogD));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, 0, 10 - 500); // front edge sits at z = 10 (the glass)
  scene.add(sea);

  // ---------- Glass front and waterline ----------
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 12),
    new THREE.MeshBasicMaterial({ color: 0x9fe6ff, transparent: true, opacity: 0.05, depthWrite: false })
  );
  glass.position.set(0, -6, 10);
  scene.add(glass);
  const lineU = { uTime: { value: 0 }, uBright: { value: 1 } };
  const waterline = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 0.09, 200, 1),
    new THREE.ShaderMaterial({
      uniforms: lineU, transparent: true, depthWrite: false,
      vertexShader: `uniform float uTime; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position;
        p.y += sin(p.x * 1.3 + uTime * 1.6) * 0.025 + sin(p.x * 3.1 - uTime * 2.3) * 0.012;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`,
      fragmentShader: `varying vec2 vUv; uniform float uBright; void main(){
        float a = smoothstep(0.0, 0.5, vUv.y) * smoothstep(1.0, 0.5, vUv.y);
        gl_FragColor = vec4(vec3(0.85, 0.97, 1.0) * uBright, a * 0.75); }`,
    })
  );
  waterline.position.set(0, 0, 10);
  scene.add(waterline);

  // ---------- Seabed with a sandbar on the left for the flamingos ----------
  const bedGeo = new THREE.PlaneGeometry(260, 220, 130, 110);
  bedGeo.rotateX(-Math.PI / 2);
  const bp = bedGeo.attributes.position;
  const sandbar = (x, z) => {
    const dx = (x + 15) / 6, dz = (z + 9) / 5;
    return Math.exp(-(dx * dx + dz * dz)) * 4.6;
  };
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), z = bp.getZ(i) - 100 + 10;
    let y = -5.2 + Math.sin(x * 0.21) * 0.25 + Math.cos(z * 0.17 + x * 0.05) * 0.3 + sandbar(x, z);
    bp.setXYZ(i, x, y, z);
  }
  bedGeo.computeVertexNormals();
  W.seabedHeight = (x, z) => -5.2 + Math.sin(x * 0.21) * 0.25 + Math.cos(z * 0.17 + x * 0.05) * 0.3 + sandbar(x, z);
  const sandTex = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#c8b48a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${90 + Math.random() * 80},${80 + Math.random() * 60},50,${Math.random() * 0.25})`;
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  });
  sandTex.repeat.set(30, 25);
  const seabed = new THREE.Mesh(bedGeo, underwater(new THREE.MeshStandardMaterial({ map: sandTex, roughness: 1 })));
  scene.add(seabed);

  // Seagrass and rocks near the glass
  const grassMat = underwater(new THREE.MeshStandardMaterial({ color: 0x5a9a3c, roughness: 0.9, side: THREE.DoubleSide }));
  const grassGeo = new THREE.PlaneGeometry(0.14, 1, 1, 5); grassGeo.translate(0, 0.5, 0);
  { const gp = grassGeo.attributes.position;
    for (let i = 0; i < gp.count; i++) { const yy = gp.getY(i); gp.setX(i, gp.getX(i) * (1 - yy * 0.9)); gp.setZ(i, yy * yy * 0.15); } }
  const grass = new THREE.InstancedMesh(grassGeo, grassMat, 240);
  const gm = new THREE.Matrix4(), gq = new THREE.Quaternion(), gs = new THREE.Vector3();
  W.grassBase = [];
  for (let i = 0; i < grass.count; i++) {
    const x = (Math.random() - 0.5) * 50, z = 8 - Math.random() * 26;
    const y = W.seabedHeight(x, z);
    const h = 0.3 + Math.random() * 0.7;
    W.grassBase.push([x, y, z, h, Math.random() * 6.28]);
    gq.setFromEuler(new THREE.Euler(0, Math.random() * 3.14, 0));
    gm.compose(tmpV.set(x, y, z), gq, gs.set(1, h, 1));
    grass.setMatrixAt(i, gm);
  }
  scene.add(grass);
  W.grass = grass;
  const rockMat = underwater(new THREE.MeshStandardMaterial({ color: 0x6b6256, roughness: 1, flatShading: true }));
  for (let i = 0; i < 18; i++) {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25 + Math.random() * 0.45, 0), rockMat);
    const x = (Math.random() - 0.5) * 40, z = 7 - Math.random() * 24;
    r.position.set(x, W.seabedHeight(x, z) + 0.1, z);
    r.scale.y = 0.5 + Math.random() * 0.4;
    r.rotation.set(Math.random(), Math.random(), Math.random());
    scene.add(r);
  }

  // ---------- Land strip behind the beach ----------
  const land = new THREE.Mesh(new THREE.PlaneGeometry(1600, 600),
    new THREE.MeshStandardMaterial({ color: 0x8a7a63, roughness: 1 }));
  land.rotation.x = -Math.PI / 2; land.position.set(0, 0.05, -58 - 300);
  scene.add(land);

  // ---------- Skyline ----------
  const facade = canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = '#8796a6'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {
      const v = 150 + Math.random() * 70;
      g.fillStyle = `rgb(${v * 0.75},${v * 0.9},${v})`; g.fillRect(x + 1, y + 2, 6, 5);
    }
  });
  const windows = canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {
      if (Math.random() < 0.28) {
        const warm = Math.random() < 0.8;
        g.fillStyle = warm ? `rgb(255,${190 + Math.random() * 50},${110 + Math.random() * 60})` : 'rgb(190,220,255)';
        g.fillRect(x + 1, y + 2, 6, 5);
      }
    }
  });
  const towerMat = new THREE.MeshStandardMaterial({
    map: facade, emissiveMap: windows, emissive: 0xffffff, emissiveIntensity: 0,
    metalness: 0.4, roughness: 0.45,
  });
  W.towerMat = towerMat;

  function scaleUV(geo, su, sv) {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  const skyline = new THREE.Group();
  scene.add(skyline);
  function tower(x, z, w, d, h, round = false) {
    const geo = round ? new THREE.CylinderGeometry(w / 2, w / 2, h, 12) : new THREE.BoxGeometry(w, h, d);
    scaleUV(geo, Math.max(1, (round ? w * 3 : w) / 4), Math.max(1, h / 6));
    const m = new THREE.Mesh(geo, towerMat);
    m.position.set(x, h / 2, z);
    skyline.add(m);
    return m;
  }
  const keepOut = [[10, -120, 9], [-36, -72, 8], [55, -140, 8], [30, -125, 6], [22, -112, 6]];
  const free = (x, z) => keepOut.every(([kx, kz, r]) => Math.hypot(x - kx, z - kz) > r);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Downtown
  for (let i = 0; i < 70; i++) {
    const x = -30 + rnd() * 90, z = -100 - rnd() * 60;
    if (!free(x, z)) continue;
    tower(x, z, 2 + rnd() * 3, 2 + rnd() * 3, 6 + rnd() * 22, rnd() < 0.2);
  }
  // Marina: tall and slim, far left
  for (let i = 0; i < 40; i++) {
    const x = -120 + rnd() * 50, z = -70 - rnd() * 40;
    if (!free(x, z)) continue;
    tower(x, z, 1.6 + rnd() * 2, 1.6 + rnd() * 2, 12 + rnd() * 26, rnd() < 0.35);
  }
  // Low-rise filler along the coast
  for (let i = 0; i < 90; i++) {
    const x = -160 + rnd() * 330, z = -62 - rnd() * 110;
    if (!free(x, z)) continue;
    tower(x, z, 2 + rnd() * 4, 2 + rnd() * 4, 2 + rnd() * 7);
  }

  // Burj Khalifa: stacked Y-plan tiers with a spire. Each tier has its own
  // material so the LED facade can show bands (flags, beat pulses).
  const burj = new THREE.Group();
  burj.position.set(10, 0, -120);
  const burjTiers = [];
  let y = 0;
  const TIERS = 14;
  for (let i = 0; i < TIERS; i++) {
    const s = 1 - i / (TIERS + 1);
    const th = 4.2 * (0.75 + s * 0.4);
    const mat = new THREE.MeshStandardMaterial({ color: 0xb9c6d2, metalness: 0.75, roughness: 0.25, emissive: 0x000000 });
    const tier = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.3 * s + 0.25, th, 3.4 * s + 0.3), mat);
      const a = k * Math.PI * 2 / 3 + i * 0.06;
      wing.position.set(Math.sin(a) * 1.2 * s, th / 2, Math.cos(a) * 1.2 * s);
      wing.rotation.y = a;
      tier.add(wing);
    }
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * s + 0.2, 0.95 * s + 0.2, th, 10), mat);
    core.position.y = th / 2; tier.add(core);
    tier.position.y = y; y += th;
    burj.add(tier); burjTiers.push(mat);
  }
  const spireMat = new THREE.MeshStandardMaterial({ color: 0xd8e2ea, metalness: 0.9, roughness: 0.2, emissive: 0x000000 });
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.35, 11, 8), spireMat);
  spire.position.y = y + 5.5;
  burj.add(spire);
  burjTiers.push(spireMat);
  skyline.add(burj);
  W.burj = burj; W.burjTiers = burjTiers; W.burjTop = new THREE.Vector3(10, y + 11, -120);

  // Burj Al Arab: a sail on its own island.
  const sail = new THREE.Shape();
  sail.moveTo(0, 0); sail.quadraticCurveTo(7.5, 6, 0.6, 21); sail.lineTo(0, 21); sail.lineTo(0, 0);
  const sailGeo = new THREE.ExtrudeGeometry(sail, { depth: 3, bevelEnabled: false, curveSegments: 16 });
  sailGeo.translate(0, 0, -1.5);
  const alArabMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.4, emissive: 0x000000 });
  const alArab = new THREE.Group();
  const sailMesh = new THREE.Mesh(sailGeo, alArabMat); sailMesh.rotation.y = -0.9; alArab.add(sailMesh);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 25, 6), alArabMat); mast.position.set(0, 12.5, 0); alArab.add(mast);
  const island = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 5, 0.6, 20), new THREE.MeshStandardMaterial({ color: 0xc9b58b }));
  island.position.y = 0.3; alArab.add(island);
  alArab.position.set(-36, 0, -72);
  scene.add(alArab);
  W.alArabMat = alArabMat;

  // Emirates Towers: two triangular towers.
  const etMat = new THREE.MeshStandardMaterial({ color: 0x8796a3, metalness: 0.8, roughness: 0.3, emissive: 0x000000 });
  [[28, -124, 24], [32.5, -127, 20]].forEach(([x, z, h]) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 2.2, h, 3), etMat);
    t.position.set(x, h / 2, z); t.rotation.y = 0.5; skyline.add(t);
  });

  // Dubai Frame
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xd4a647, metalness: 0.9, roughness: 0.3, emissive: 0x000000 });
  const frame = new THREE.Group();
  [[-3.2, 7.5, 1.4, 15], [3.2, 7.5, 1.4, 15], [0, 15.6, 7.8, 1.4]].forEach(([x, yy, w, h]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.4), frameMat); b.position.set(x, yy, 0); frame.add(b);
  });
  frame.position.set(55, 0, -140); frame.rotation.y = 0.35;
  skyline.add(frame);
  W.frameMat = frameMat;

  // Museum of the Future: a silver torus on a green mound.
  const motf = new THREE.Mesh(new THREE.TorusGeometry(2.6, 1.3, 16, 40),
    new THREE.MeshStandardMaterial({ color: 0xcfd6dc, metalness: 0.95, roughness: 0.15, emissive: 0x000000 }));
  motf.scale.set(1, 1.3, 0.75); motf.position.set(22, 5.4, -112); motf.rotation.y = 0.4;
  const mound = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x4f7a3b }));
  mound.scale.y = 0.35; mound.position.set(22, 0, -112);
  skyline.add(motf, mound);
  W.motfMat = motf.material;

  // ---------- Dubai Fountain (particles) ----------
  const FN = 2400, JETS = 24;
  const fGeo = new THREE.BufferGeometry();
  const fPos = new Float32Array(FN * 3), fVel = new Float32Array(FN * 3), fLife = new Float32Array(FN);
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  fGeo.setAttribute('life', new THREE.BufferAttribute(fLife, 1));
  const fountainU = { uCol: { value: new THREE.Color(1, 0.95, 0.85) }, uAlpha: { value: 0 } };
  const fountain = new THREE.Points(fGeo, new THREE.ShaderMaterial({
    uniforms: fountainU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float life; varying float vL; void main(){ vL = life;
      vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = 90.0 / -mv.z * (0.5 + life);
      gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vL; uniform vec3 uCol; uniform float uAlpha; void main(){
      vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(c));
      gl_FragColor = vec4(uCol, a * vL * uAlpha * 0.5); }`,
  }));
  fountain.frustumCulled = false;
  scene.add(fountain);
  for (let i = 0; i < FN; i++) fPos[i * 3 + 1] = -100;
  const fountainBase = new THREE.Vector3(10, 0.2, -104);
  let fIdx = 0;
  W.fountain = { active: 0, level: 0.3, beat: 0 };

  // ---------- Fireworks ----------
  const KN = 3000;
  const kGeo = new THREE.BufferGeometry();
  const kPos = new Float32Array(KN * 3), kVel = new Float32Array(KN * 3), kCol = new Float32Array(KN * 3), kLife = new Float32Array(KN);
  for (let i = 0; i < KN; i++) kPos[i * 3 + 1] = -100;
  kGeo.setAttribute('position', new THREE.BufferAttribute(kPos, 3));
  kGeo.setAttribute('color', new THREE.BufferAttribute(kCol, 3));
  kGeo.setAttribute('life', new THREE.BufferAttribute(kLife, 1));
  const fireworks = new THREE.Points(kGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    vertexShader: `attribute float life; varying float vL; varying vec3 vC; void main(){ vL = life; vC = color;
      vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = 1100.0 / -mv.z * (0.6 + 0.4 * clamp(life, 0.0, 1.0));
      gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vL; varying vec3 vC; void main(){
      float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
      gl_FragColor = vec4(vC * 2.0, a * clamp(vL, 0.0, 1.0)); }`,
  }));
  fireworks.frustumCulled = false;
  scene.add(fireworks);
  let kIdx = 0;
  const PALETTES = {
    uae: [0x00843d, 0xffffff, 0xef3340, 0x222222],
    egypt: [0xce1126, 0xffffff, 0xc09300],
    newyear: [0xffd166, 0xff6b6b, 0x4cc9f0, 0xf72585, 0xffffff, 0x80ffdb],
    eid: [0xffd166, 0x9b5de5, 0x00bbf9, 0xffffff],
  };
  const tmpC = new THREE.Color();
  W.burst = (kind = 'newyear', pos = null) => {
    const pal = PALETTES[kind] || PALETTES.newyear;
    const c = pos || new THREE.Vector3(10 + (Math.random() - 0.5) * 50, 25 + Math.random() * 35, -115 + (Math.random() - 0.5) * 20);
    tmpC.setHex(pal[Math.floor(Math.random() * pal.length)]);
    const n = 220, sp = 9 + Math.random() * 7;
    for (let i = 0; i < n; i++) {
      const j = kIdx; kIdx = (kIdx + 1) % KN;
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      kPos[j * 3] = c.x; kPos[j * 3 + 1] = c.y; kPos[j * 3 + 2] = c.z;
      kVel[j * 3] = s * Math.cos(th) * sp; kVel[j * 3 + 1] = u * sp; kVel[j * 3 + 2] = s * Math.sin(th) * sp;
      kCol[j * 3] = tmpC.r; kCol[j * 3 + 1] = tmpC.g; kCol[j * 3 + 2] = tmpC.b;
      kLife[j] = 1.6 + Math.random() * 0.6;
    }
    kGeo.attributes.color.needsUpdate = true;
  };

  // ---------- Dust (sandstorm) ----------
  const DN = 1500;
  const dGeo = new THREE.BufferGeometry();
  const dPos = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) {
    dPos[i * 3] = (Math.random() - 0.5) * 120; dPos[i * 3 + 1] = Math.random() * 30; dPos[i * 3 + 2] = 8 - Math.random() * 120;
  }
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dustU = { uAlpha: { value: 0 } };
  const dust = new THREE.Points(dGeo, new THREE.ShaderMaterial({
    uniforms: dustU, transparent: true, depthWrite: false,
    vertexShader: `void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = 40.0 / -mv.z;
      gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uAlpha; void main(){ float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
      gl_FragColor = vec4(0.85, 0.62, 0.35, a * uAlpha * 0.5); }`,
  }));
  dust.frustumCulled = false;
  scene.add(dust);

  // ---------- Per-frame update ----------
  const zen = new THREE.Color(), hor = new THREE.Color(), fogC = new THREE.Color();
  const FLAGS = {
    uae: [0x00843d, 0xffffff, 0x111111, 0xef3340],
    egypt: [0xce1126, 0xffffff, 0x111111],
  };
  const bandC = new THREE.Color();

  W.update = (s, dt, t) => {
    UW.uTime.value = t; seaU.uTime.value = t; starU.uTime.value = t; lineU.uTime.value = t;

    // Sun & sky. s.sunEl may be pulled towards night by the music mood.
    const el = s.sunEl;
    dirFromAzEl(s.sunAz, el, skyU.uSunDir.value);
    skyColors(el, zen, hor);
    skyU.uZenith.value.copy(zen); skyU.uHorizon.value.copy(hor);
    const day = clamp((el + 4) / 14, 0, 1);
    const night = 1 - clamp((el + 10) / 10, 0, 1);
    s.dayAmt = day; s.nightAmt = night;
    const low = clamp(1 - el / 20, 0, 1);
    skyU.uSunCol.value.setRGB(1, lerp(0.95, 0.6, low), lerp(0.85, 0.35, low)).multiplyScalar(day);
    skyU.uDust.value = s.dust; skyU.uStorm.value = s.storm;
    starU.uNight.value = night * (1 - s.dust) * (1 - s.storm);

    sun.position.copy(skyU.uSunDir.value).multiplyScalar(100);
    sun.color.copy(skyU.uSunCol.value);
    sun.intensity = 2.4 * day * (1 - s.dust * 0.6) * (1 - s.storm * 0.7);
    hemi.intensity = lerp(0.12, 1.25, day) * (1 - s.storm * 0.4);
    hemi.color.copy(zen).lerp(new THREE.Color(1, 1, 1), 0.4);
    moonLight.intensity = night * 0.5;

    // Moon phase redraw (rarely).
    const ph = Math.round(s.moonPhase * 60) / 60;
    if (ph !== lastPhase) { drawMoon(ph); lastPhase = ph; }
    moon.material.opacity = clamp(night * 1.2, 0, 1) * (1 - s.dust);
    seaU.uMoon.value = night * moon.material.opacity;

    // Fog: haze in the day, orange dust in a sandstorm, dark during an error storm.
    fogC.copy(hor).lerp(new THREE.Color(0xc8924f), s.dust).lerp(new THREE.Color(0x1d2026), s.storm * 0.8);
    scene.fog.color.copy(fogC);
    scene.fog.density = 0.0022 + s.dust * 0.012 + s.storm * 0.002;
    seaU.uFogCol.value.copy(fogC); seaU.uFogD.value = scene.fog.density;
    seaU.uDeep.value.setHex(0x0b3a4f).multiplyScalar(lerp(0.25, 1, day));
    seaU.uCity.value = night; seaU.uBeat.value = s.audio.bass * s.musicAmt;

    // Underwater colours follow daylight and mood tint.
    UW.uShallow.value.setHex(0x1f86a3).lerp(s.uwTint, 0.5).multiplyScalar(lerp(0.22, 1, day) + s.dust * 0.1);
    UW.uDeep.value.setHex(0x04283f).multiplyScalar(lerp(0.2, 1, day));
    UW.uCaustic.value = day * (1 - s.dust);
    lineU.uBright.value = lerp(0.25, 1, day);

    // City lights.
    towerMat.emissiveIntensity = night * 0.85 * s.lightsAmt;
    const glowA = night * s.lightsAmt;
    W.frameMat.emissive.setRGB(0.5, 0.35, 0.1).multiplyScalar(glowA * 0.6);
    W.motfMat.emissive.setRGB(0.6, 0.7, 0.8).multiplyScalar(glowA * 0.3);
    W.alArabMat.emissive.setHSL((t * 0.02) % 1, 0.7, 0.35).multiplyScalar(glowA);

    // Burj LED facade: flags on flag days, beat pulses with music, soft white otherwise.
    const flag = s.flag && FLAGS[s.flag];
    for (let i = 0; i < burjTiers.length; i++) {
      const m = burjTiers[i];
      if (flag && night > 0.2) {
        const band = flag[Math.min(flag.length - 1, Math.floor((1 - i / burjTiers.length) * flag.length))];
        m.emissive.setHex(band).multiplyScalar(0.9 * glowA);
      } else if (s.musicAmt > 0.01) {
        const wave = Math.max(0, Math.sin(t * 4 - i * 0.6)) * 0.3 + s.audio.bass * (i / burjTiers.length) * 1.2;
        bandC.setHSL((0.55 + s.audio.mid * 0.3 + i * 0.01) % 1, 0.6, 0.5);
        m.emissive.copy(bandC).multiplyScalar(wave * s.musicAmt * Math.max(glowA, 0.3));
      } else {
        const tw = 0.15 + 0.05 * Math.sin(t * 2 + i);
        m.emissive.setRGB(0.9, 0.9, 1).multiplyScalar(tw * glowA);
      }
    }

    // Fountain.
    const F = W.fountain;
    const target = s.fountainOn ? 1 : 0;
    F.active += (target - F.active) * Math.min(1, dt * 1.5);
    fountainU.uAlpha.value = F.active * lerp(0.35, 1.0, night);
    fountainU.uCol.value.setRGB(1, 0.95, 0.85).lerp(new THREE.Color().setHSL((t * 0.05) % 1, 0.5, 0.75), s.musicAmt * 0.5);
    if (F.active > 0.02) {
      const level = 0.35 + s.audio.bass * 1.2 + (s.audio.beat ? 0.6 : 0) * s.musicAmt;
      const spawn = Math.floor(FN * dt * 1.4 * F.active);
      for (let k = 0; k < spawn; k++) {
        const j = fIdx; fIdx = (fIdx + 1) % FN;
        const jet = Math.floor(Math.random() * JETS);
        const a = (jet / (JETS - 1) - 0.5) * 2.4;
        const sway = Math.sin(t * 1.3 + jet * 0.5) * 0.25;
        fPos[j * 3] = fountainBase.x + Math.sin(a) * 9; fPos[j * 3 + 1] = fountainBase.y; fPos[j * 3 + 2] = fountainBase.z + Math.cos(a) * 3 - 3;
        const up = (7 + Math.random() * 2) * Math.sqrt(level) * (0.7 + 0.3 * Math.sin(t * 2 + jet));
        fVel[j * 3] = sway + (Math.random() - 0.5) * 0.4; fVel[j * 3 + 1] = up; fVel[j * 3 + 2] = (Math.random() - 0.5) * 0.4;
        fLife[j] = 1;
      }
    }
    for (let i = 0; i < FN; i++) {
      if (fLife[i] <= 0) continue;
      fVel[i * 3 + 1] -= 9.8 * dt * 0.8;
      fPos[i * 3] += fVel[i * 3] * dt; fPos[i * 3 + 1] += fVel[i * 3 + 1] * dt; fPos[i * 3 + 2] += fVel[i * 3 + 2] * dt;
      fLife[i] -= dt * 0.5;
      if (fPos[i * 3 + 1] < 0) fLife[i] = 0;
      if (fLife[i] <= 0) fPos[i * 3 + 1] = -100;
    }
    fGeo.attributes.position.needsUpdate = true; fGeo.attributes.life.needsUpdate = true;

    // Fireworks physics.
    for (let i = 0; i < KN; i++) {
      if (kLife[i] <= 0) continue;
      kVel[i * 3] *= 0.985; kVel[i * 3 + 1] = kVel[i * 3 + 1] * 0.985 - 3 * dt; kVel[i * 3 + 2] *= 0.985;
      kPos[i * 3] += kVel[i * 3] * dt; kPos[i * 3 + 1] += kVel[i * 3 + 1] * dt; kPos[i * 3 + 2] += kVel[i * 3 + 2] * dt;
      kLife[i] -= dt * 0.8;
      if (kLife[i] <= 0) kPos[i * 3 + 1] = -100;
    }
    kGeo.attributes.position.needsUpdate = true; kGeo.attributes.life.needsUpdate = true;

    // Dust drift.
    dustU.uAlpha.value = s.dust;
    if (s.dust > 0.01) {
      for (let i = 0; i < DN; i++) {
        dPos[i * 3] += dt * (6 + (i % 7));
        dPos[i * 3 + 1] += Math.sin(t + i) * dt * 0.3;
        if (dPos[i * 3] > 60) dPos[i * 3] = -60;
      }
      dGeo.attributes.position.needsUpdate = true;
    }

    // Seagrass sway (cheap: only a slice per frame).
    const n = W.grassBase.length, slice = 70, start = Math.floor(t * 60) % Math.ceil(n / slice) * slice;
    for (let i = start; i < Math.min(n, start + slice); i++) {
      const [x, yy, z, h, ph2] = W.grassBase[i];
      gq.setFromEuler(new THREE.Euler(Math.sin(t * 0.8 + ph2) * 0.25, ph2, Math.cos(t * 0.6 + ph2) * 0.15));
      gm.compose(tmpV.set(x, yy, z), gq, gs.set(1, h, 1));
      grass.setMatrixAt(i, gm);
    }
    grass.instanceMatrix.needsUpdate = true;
  };

  return W;
}
