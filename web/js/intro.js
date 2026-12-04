// The intro: a 45-second tour of the scene that the Mac app plays on first launch (and from the menu).
// It drives the real scene: the clock runs from dawn to night, the camera moves, the wildlife is summoned,
// and title cards are drawn on top. The same timeline, stepped frame by frame, records the trailer
// (scripts/make-trailer.py).
import { WORDMARK } from './wordmark.js';
import { sfx } from './sound.js';

const END = 46;        // the end card is fully up by here
const CARD = 41.5;     // the end card starts
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const glide = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x));

/** Eased interpolation through keyframes [time, ...values]. */
function track(keys, T) {
  if (T <= keys[0][0]) return keys[0].slice(1);
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (T <= b[0]) { const k = glide((T - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k); }
  }
  return keys[keys.length - 1].slice(1);
}

// camera: time, position (x, y, z), look-at point (x, y, z). The resting view is (0, 4.2, 0) looking 4.5° down.
const CAMERA = [
  [0, 0, 46, 60, 0, 40, -4000],     // high over the water at dawn
  [5, 0, 30, 40, 0, 26, -4000],
  [10, 0, 6, 6, 0, -40, -1000],     // settle down towards the surface
  [12.5, 0, 3.6, -1, 0, -2.2, -15], // tip down to where the food lands
  [17, 0.5, 3.4, -2, 0.3, -2, -16],
  [20, -28, 2.0, -58, -40, 1.4, -78], // out to the sandbar: the wading flamingos, and the flock taking off above them
  [22, -31, 2.4, -60, -42, 5, -82],
  [24.4, 0, 4.8, 0, 0, -2, -120],   // back to the middle for the falcon's dive
  [25.4, 0, 4.6, 0, 0, -5, -110],
  [27, 0, 4.0, 0, 0, -9, -60],      // down for the whale shark
  [29.4, 0, 4.0, 0, 0, -8, -60],
  [32, 0, 9, 10, 0, 20, -4000],     // wide for the sunset
  [37, 0, 6, 5, 0, 30, -4000],      // the Burj at night
  [CARD, 0, 4.2, 0, 0, -74, -1000], // home: the wallpaper's own view
];
// time of day, minutes after midnight (late-November Dubai: sunrise about 6:40, sunset about 17:30)
const CLOCK = [[0, 5 * 60 + 50], [8, 6 * 60 + 55], [12, 10 * 60], [24, 13 * 60], [28, 16 * 60 + 20], [32, 17 * 60 + 35], [36, 18 * 60 + 40], [39, 20 * 60 + 30], [END, 21 * 60]];

// title cards: in, out, English title, Arabic title, subtitle
const TITLES = [
  [6.2, 10.4, 'Dubai Creek, live on your desktop', 'خور دبي، مباشرةً على سطح مكتبك', 'The Gulf behind your icons, the skyline across the water'],
  [11.4, 17.6, 'Fish that come when you feed them', 'أسماك تأتي حين تُطعمها', 'Press ⌃⌥F wherever your cursor is'],
  [18.8, 27.6, 'Flamingos, falcons and the odd whale shark', 'فلامنغو وصقور، وقرش حوت بين حين وآخر', 'Gulf species, all of them, at their real sizes'],
  [28.8, 32.8, 'The real sun and moon over Dubai', 'شمس دبي وقمرها كما هما', 'Real Dubai time and today’s Dubai weather'],
  [33.8, 40, 'Lit up for the UAE’s own days', 'تتلألأ في مناسبات الإمارات', 'National Day, Ramadan, the two Eids and more'],
];

export function startIntro(dd, trailer, record) {
  const { state, handlers, fx } = dd;
  const native = window.webkit?.messageHandlers?.intro;
  const W = () => (record ? dd.canvas.width : innerWidth), H = () => (record ? dd.canvas.height : innerHeight);
  const dpr = record ? 1 : Math.min(devicePixelRatio || 1, 2);

  const layer = document.createElement('canvas');
  layer.id = 'titles';
  document.body.appendChild(layer);
  const g = layer.getContext('2d');
  const size = () => { layer.width = Math.round(W() * dpr); layer.height = Math.round(H() * dpr); };
  size();
  addEventListener('resize', size);

  // sounds: the Mac app plays its own clips; the browser uses the bundled ones; the recorder logs them
  const heard = [];
  const sound = (key) => {
    if (record) heard.push([T, key]);
    else if (native) native.postMessage({ type: 'sound', key });
    else sfx.play(key, 0.7);
  };
  // five bursts, timed on the intro's own clock (not wall-clock timers), so the frame-by-frame recording matches
  const bursts = [];
  const fireworks = () => { for (let i = 0; i < 5; i++) bursts.push(T + i * 0.35); sound('fireworks'); };
  const UAE = ['#00732F', '#FFFFFF', '#FF0000'];
  const EVENTS = [
    [1.2, () => sound('done')],
    [12.2, () => { handlers.summon({ what: 'feed' }); sound('feed'); }],
    [13.4, () => handlers.summon({ what: 'feed' })],
    [19, () => { handlers.summon({ what: 'flamingos' }); sound('flamingos'); }],
    [21.6, () => { handlers.summon({ what: 'falcon' }); sound('falcon'); }],
    [25.8, () => { handlers.summon({ what: 'whale-shark' }); sound('whale-shark'); }],
    [33, () => { state.override = 'uae-national'; dd.refreshTheme(); }],
    [35, fireworks], [37.4, fireworks], [39.6, fireworks],
  ];

  const q = new URLSearchParams(location.search);
  const at = parseFloat(q.get('at')), hold = q.has('hold'); // for checking one moment: ?at=30&hold
  let T = Number.isFinite(at) ? at : record ? -0.4 : -0.9, next = 0, finished = false;
  while (next < EVENTS.length && EVENTS[next][0] < T - 4) next++;
  state.clock = CLOCK[0][1];
  state.cam = (camera) => {
    const [px, py, pz, lx, ly, lz] = track(CAMERA, T);
    const sway = Math.sin(T * 0.7) * 0.12; // a hand-held drift, so holds don't feel frozen
    camera.position.set(px + sway, py + Math.sin(T * 0.53) * 0.06, pz);
    camera.lookAt(lx + sway * 30, ly, lz);
  };
  state.onStep = (dt) => {
    if (!hold) T += dt;
    state.clock = track(CLOCK, T)[0];
    while (next < EVENTS.length && T >= EVENTS[next][0]) EVENTS[next++][1]();
    while (bursts.length && T >= bursts[0]) { bursts.shift(); fx.burst(UAE, true); }
    if (!trailer && !finished && T >= CARD) showCard();
    draw();
  };

  // ---------- drawing ----------
  function wordmark(cx, cy, unit, progress, alpha, glow) {
    const [gw, gh] = WORDMARK.grid;
    const ox = cx - gw * unit / 2, oy = cy - gh * unit / 2;
    const P = ([x, y]) => [ox + (x + WORDMARK.x0) * unit, oy + y * unit];
    // writing order, right to left: the kha's head, its stem into the join, the waw's ring, its tail, the ra
    const [head, stem, waw, ra] = [WORDMARK.paths[1], WORDMARK.paths[0].slice().reverse(), WORDMARK.paths[2], WORDMARK.paths[3]];
    const [rx, ry, rr] = WORDMARK.rings[0];
    const ring = Array.from({ length: 41 }, (_, i) => { const a = -Math.PI / 2 + (i / 40) * Math.PI * 2; return [rx + Math.cos(a) * (rr + WORDMARK.stroke / 2), ry + Math.sin(a) * (rr + WORDMARK.stroke / 2)]; });
    const strokes = [head, stem, ring, waw, ra].map((s) => s.map(P));
    const lens = strokes.map((s) => s.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - s[i][0], p[1] - s[i][1]), 0));
    let budget = progress * lens.reduce((a, b) => a + b, 0);
    g.save();
    g.globalAlpha = alpha;
    g.strokeStyle = '#fff'; g.lineWidth = WORDMARK.stroke * unit; g.lineCap = 'round'; g.lineJoin = 'round';
    if (glow) { g.shadowColor = 'rgba(0, 190, 222, 0.75)'; g.shadowBlur = unit * 2.2; }
    strokes.forEach((s) => {
      if (budget <= 0) return;
      g.beginPath(); g.moveTo(...s[0]);
      for (let i = 1; i < s.length && budget > 0; i++) {
        const d = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
        const k = Math.min(1, budget / d);
        g.lineTo(s[i - 1][0] + (s[i][0] - s[i - 1][0]) * k, s[i - 1][1] + (s[i][1] - s[i - 1][1]) * k);
        budget -= d;
      }
      g.stroke();
    });
    const dot = smooth((progress - 0.97) / 0.03);
    if (dot > 0) {
      const [dx, dy, r] = WORDMARK.dots[0], [x, y] = P([dx, dy]);
      g.fillStyle = '#00bede'; g.shadowColor = 'rgba(0, 190, 222, 0.9)';
      g.beginPath(); g.arc(x, y, r * unit * (0.4 + 0.6 * dot + Math.sin(dot * Math.PI) * 0.25), 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }

  const ARABIC = /[\u0600-\u06FF]/;
  function text(str, x, y, px, weight, alpha, color = '#fff', spacing = 0) {
    g.save();
    if (ARABIC.test(str) && !/[A-Za-z]/.test(str)) g.direction = 'rtl'; // mixed lines stay left to right
    g.globalAlpha = alpha;
    g.font = `${weight} ${px}px -apple-system, "SF Pro Display", "Inter", system-ui, sans-serif`;
    if ('letterSpacing' in g) g.letterSpacing = `${spacing}px`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0, 10, 20, 0.7)'; g.shadowBlur = px * 0.5;
    g.fillStyle = color;
    g.fillText(str, x, y);
    g.restore();
  }

  function draw() {
    const w = layer.width, h = layer.height, s = Math.min(w / 1600, h / 900);
    g.clearRect(0, 0, w, h);
    // fade in from black, and a soft shade behind the titles
    const black = 1 - smooth((T + 0.2) / 1.6);
    const shade = Math.max(0.42 * (1 - smooth((T - 5) / 2)), trailer ? 0.38 * smooth((T - CARD) / 1.5) : 0);
    if (shade > 0) {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, `rgba(4, 12, 20, ${shade * 0.5})`); grad.addColorStop(1, `rgba(4, 12, 20, ${shade})`);
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
    }
    // a soft dark pool under the titles, so white type reads even over bright midday haze
    const titleUp = TITLES.reduce((m, [a, b]) => Math.max(m, smooth((T - a + 0.3) / 0.9) * (1 - smooth((T - b + 0.5) / 0.9))), 0);
    if (titleUp > 0) {
      g.save();
      g.translate(w / 2, h * 0.79); g.scale(1, 0.38);
      const pool = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.48);
      pool.addColorStop(0, `rgba(2, 10, 18, ${0.72 * titleUp})`); pool.addColorStop(1, 'rgba(2, 10, 18, 0)');
      g.fillStyle = pool; g.fillRect(-w / 2, -h * 2, w, h * 4);
      g.restore();
    }

    // the opening: the wordmark writes itself, then gives way
    if (T < 6.2) {
      const out = 1 - smooth((T - 5.2) / 1);
      wordmark(w / 2, h * 0.44 - (1 - out) * 20 * s, 19 * s, smooth((T - 0.4) / 2.6), out, true);
      text('KHOR', w / 2, h * 0.44 + 132 * s, 22 * s, 600, smooth((T - 2.8) / 0.9) * out, 'rgba(255,255,255,0.85)', 9 * s);
      text('Dubai Creek Live Wallpaper', w / 2, h * 0.44 + 172 * s, 19 * s, 400, smooth((T - 3.3) / 0.9) * out, 'rgba(255,255,255,0.7)');
      text('خلفية خور دبي الحيّة', w / 2, h * 0.44 + 206 * s, 21 * s, 500, smooth((T - 3.6) / 0.9) * out, 'rgba(190,240,250,0.8)');
    }
    for (const [a, b, title, ar, sub] of TITLES) {
      if (T < a || T > b) continue;
      const k = smooth((T - a) / 0.9) * (1 - smooth((T - b + 0.8) / 0.8));
      const kAr = smooth((T - a - 0.25) / 0.9) * (1 - smooth((T - b + 0.8) / 0.8));
      const rise = (1 - smooth((T - a) / 1.1)) * 18 * s;
      text(title, w / 2, h * 0.73 + rise, 46 * s, 650, k);
      text(ar, w / 2, h * 0.73 + 56 * s + rise * 1.2, 36 * s, 600, kAr, 'rgba(200,244,252,0.96)');
      text(sub, w / 2, h * 0.73 + 106 * s + rise * 1.4, 22 * s, 450, k * 0.85, 'rgba(225,240,245,0.9)');
    }
    // the trailer's end card
    if (trailer && T > CARD) {
      const k = smooth((T - CARD) / 1.4);
      wordmark(w / 2, h * 0.4, 12 * s, smooth((T - CARD) / 2.2), k, true);
      text('Khor – Dubai Creek Live Wallpaper', w / 2, h * 0.4 + 100 * s, 30 * s, 650, smooth((T - CARD - 1) / 1));
      text('خلفية خور دبي الحيّة', w / 2, h * 0.4 + 146 * s, 26 * s, 600, smooth((T - CARD - 1.3) / 1), 'rgba(255,255,255,0.9)');
      text('Free for Mac  ·  مجانية لأجهزة ماك  ·  khor.hatemsoliman.dev', w / 2, h * 0.4 + 194 * s, 22 * s, 400, smooth((T - CARD - 1.8) / 1), 'rgba(160,230,240,0.95)');
    }
    if (black > 0) { g.fillStyle = `rgba(0,0,0,${black})`; g.fillRect(0, 0, w, h); }
  }

  // ---------- the end card, skipping, and handing back ----------
  const skip = document.createElement('button');
  skip.className = 'skip';
  skip.innerHTML = 'Skip intro <span lang="ar">· تخطَّ</span>';
  if (!trailer) document.body.appendChild(skip);
  skip.addEventListener('click', () => jumpToCard());
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !finished) jumpToCard(); });

  function jumpToCard() {
    T = CARD;
    while (next < EVENTS.length && EVENTS[next][0] < 33) next++; // skip the tour, keep the night show
    showCard();
  }

  function showCard() {
    if (finished) return;
    finished = true;
    skip.remove();
    const card = document.createElement('section');
    card.className = 'card';
    card.innerHTML = native ? `
      <img class="mark" src="./icon.svg" alt="">
      <h1>Welcome to Khor</h1>
      <h2 lang="ar" dir="rtl">أهلاً بك في خور</h2>
      <p>Dubai is behind your desktop icons now. Everything is in the <b lang="ar">خور</b> menu at the top of your screen,
      including Quit. Press <kbd>⌃</kbd><kbd>⌥</kbd><kbd>F</kbd> to feed the fish.</p>
      <p lang="ar" dir="rtl" class="ar">دبي الآن خلف أيقونات سطح المكتب. كل شيء في قائمة <b>خور</b> أعلى الشاشة، ومنها الإنهاء.
      اضغط <kbd dir="ltr">⌃⌥F</kbd> لإطعام الأسماك.</p>
      <label class="login"><input type="checkbox" id="login"> Open Khor when I log in <span lang="ar">· افتح خور عند تسجيل الدخول</span></label>
      <button class="start" id="start">Start <span lang="ar">· ابدأ</span></button>` : `
      <img class="mark" src="./icon.svg" alt="">
      <h1>That’s Khor</h1>
      <h2 lang="ar" dir="rtl">هذه خور</h2>
      <p>On a Mac, this scene sits behind your desktop icons, keeps your own clock and lights up for the UAE’s own days.
      Free and open source.</p>
      <p lang="ar" dir="rtl" class="ar">على جهاز ماك، يستقر هذا المشهد خلف أيقونات سطح المكتب، ويتبع ساعة جهازك، ويتلألأ في مناسبات الإمارات.
      مجانية ومفتوحة المصدر.</p>
      <a class="start" id="start" href="./install.html">Get Khor for Mac <span lang="ar">· احصل على خور</span></a>
      <a class="again" href="./">Open the live demo · <span lang="ar">جرّب العرض المباشر</span></a>`;
    document.body.appendChild(card);
    requestAnimationFrame(() => card.classList.add('on'));
    if (native) card.querySelector('#start').addEventListener('click', () => native.postMessage({ type: 'done', login: card.querySelector('#login').checked }));
    card.querySelector('#start').focus();
  }

  // ---------- recording the trailer, one exact frame at a time ----------
  if (record) {
    state.manual = true;
    const fps = 30;
    const cap = document.createElement('canvas');
    cap.width = dd.canvas.width; cap.height = dd.canvas.height;
    const cx = cap.getContext('2d');
    const status = document.createElement('div');
    status.className = 'rec';
    document.body.appendChild(status);
    (async () => {
      await new Promise((r) => setTimeout(r, 2500)); // textures and shaders
      for (let i = 0; i < 20; i++) { const keep = T; dd.step(1 / fps); T = keep; }
      let n = 0;
      while (T < END + 3) {
        dd.step(1 / fps);
        cx.drawImage(dd.canvas, 0, 0);
        cx.drawImage(layer, 0, 0);
        const blob = await new Promise((r) => cap.toBlob(r, 'image/jpeg', 0.93));
        await fetch(`/frame/${n++}`, { method: 'POST', body: blob });
        status.textContent = `recording ${n} frames, ${T.toFixed(1)} s`;
      }
      await fetch('/done', { method: 'POST', body: JSON.stringify({ fps, frames: n, sounds: heard.map(([t, k]) => [t + 0.4, k]) }) });
      status.textContent = `done: ${n} frames`;
    })();
  }
}
