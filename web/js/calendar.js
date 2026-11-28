// Sun position, Hijri dates and special-day detection.
// Everything is computed locally. Nothing is fetched from the network.

const RAD = Math.PI / 180;

// Low-precision solar position (accurate to well under a degree, which is
// plenty for lighting). Returns elevation and azimuth in degrees.
// Azimuth is measured clockwise from north.
export function solarPosition(date, lat, lon) {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const n = jd - 2451545.0;
  const L = mod(280.460 + 0.9856474 * n, 360);
  const g = mod(357.528 + 0.9856003 * n, 360) * RAD;
  const lambda = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD;
  const eps = (23.439 - 0.0000004 * n) * RAD;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda));
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const gmstHours = mod(18.697374558 + 24.06570982441908 * n, 24);
  const H = (gmstHours * 15 + lon) * RAD - ra;
  const phi = lat * RAD;
  const el = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(H));
  return { elevation: el / RAD, azimuth: mod(az / RAD, 360) };
}

// Today's sunrise and sunset, found by scanning the day minute by minute.
// The result is cached per calendar day.
const sunCache = new Map();
export function sunTimes(date, lat, lon) {
  const key = `${date.toDateString()}|${lat}|${lon}`;
  if (sunCache.has(key)) return sunCache.get(key);
  const start = new Date(date); start.setHours(0, 0, 0, 0);
  let sunrise = null, sunset = null;
  let prev = solarPosition(start, lat, lon).elevation;
  for (let m = 1; m <= 1440; m++) {
    const t = new Date(start.getTime() + m * 60000);
    const e = solarPosition(t, lat, lon).elevation;
    if (prev < -0.833 && e >= -0.833 && !sunrise) sunrise = t;
    if (prev >= -0.833 && e < -0.833 && !sunset) sunset = t;
    prev = e;
  }
  const out = { sunrise, sunset };
  sunCache.set(key, out);
  return out;
}

// Fraction of the lunar cycle (0 = new moon, 0.5 = full moon).
export function moonPhase(date) {
  const synodic = 29.530588853;
  const ref = Date.UTC(2000, 0, 6, 18, 14);
  return mod((date.getTime() - ref) / 86400000, synodic) / synodic;
}

// Wall-clock parts in a given IANA time zone.
export function zonedParts(date, timeZone) {
  const f = new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  });
  const p = Object.fromEntries(f.formatToParts(date).map(x => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, min: +p.minute };
}

// Hijri (Umm al-Qura) date. Real dates can shift by a day after moon sighting.
export function hijriParts(date, timeZone) {
  for (const cal of ['islamic-umalqura', 'islamic']) {
    try {
      const f = new Intl.DateTimeFormat(`en-u-ca-${cal}`, {
        timeZone, year: 'numeric', month: 'numeric', day: 'numeric',
      });
      const p = Object.fromEntries(f.formatToParts(date).map(x => [x.type, x.value]));
      const y = parseInt(p.year, 10), m = parseInt(p.month, 10), d = parseInt(p.day, 10);
      if (m >= 1 && m <= 12) return { y, m, d };
    } catch (_) { /* try next calendar */ }
  }
  return null;
}

// Orthodox Easter (Meeus Julian algorithm, converted to Gregorian; valid 1900-2099).
function orthodoxEaster(y) {
  const a = y % 4, b = y % 7, c = y % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  const dt = new Date(Date.UTC(y, month - 1, day));
  dt.setUTCDate(dt.getUTCDate() + 13);
  return dt;
}

const EGYPT_FIXED = {
  '1-7': 'Coptic Christmas',
  '1-25': '25 January Revolution & Police Day',
  '4-25': 'Sinai Liberation Day',
  '5-1': 'Labour Day',
  '6-30': '30 June Revolution',
  '7-23': '23 July Revolution Day',
  '10-6': 'Armed Forces Day',
};

function hash(n) {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

// Works out which special effects should be active right now.
export function getEvents(date, cfg) {
  const tz = cfg.timeZone;
  const z = zonedParts(date, tz);
  const h = hijriParts(date, tz);
  const md = `${z.m}-${z.d}`;
  const ev = { labels: [], flags: [] };

  // UAE National Day (Eid Al Etihad): 2 December, celebrated 1-3 December.
  if (z.m === 12 && z.d >= 1 && z.d <= 3) {
    ev.natDay = true; ev.flags.push('uae'); ev.labels.push('UAE National Day');
    if (z.h >= 20 && z.h < 23) ev.fireworks = 'uae';
  }
  // Commemoration Day (30 November): quiet flag lighting, no fireworks.
  if (md === '11-30') { ev.flags.push('uae'); ev.labels.push('Commemoration Day'); }

  // New Year: fireworks from 23:50 on 31 December to 00:20 on 1 January.
  if ((z.m === 12 && z.d === 31 && (z.h * 60 + z.min) >= 23 * 60 + 50) ||
      (z.m === 1 && z.d === 1 && (z.h * 60 + z.min) < 20)) {
    ev.newYear = true; ev.fireworks = 'newyear'; ev.labels.push('New Year');
  }

  if (h) {
    if (h.m === 9) { ev.ramadan = true; ev.labels.push(`Ramadan ${h.d}`); }
    if (h.m === 10 && h.d <= 3) { ev.eid = 'fitr'; ev.labels.push('Eid al-Fitr'); }
    if (h.m === 12 && h.d === 9) { ev.labels.push('Day of Arafah'); }
    if (h.m === 12 && h.d >= 10 && h.d <= 13) { ev.eid = 'adha'; ev.labels.push('Eid al-Adha'); }
    if (h.m === 1 && h.d === 1) { ev.labels.push('Islamic New Year'); ev.flags.push('egypt'); }
    if (h.m === 3 && h.d === 12) { ev.labels.push('Mawlid al-Nabi'); ev.flags.push('egypt'); }
    if (ev.eid && z.h >= 20 && z.h < 23 && !ev.fireworks) ev.fireworks = 'eid';
  }

  // Egypt fixed holidays, plus Sham el-Nessim (Monday after Orthodox Easter).
  if (EGYPT_FIXED[md]) { ev.flags.push('egypt'); ev.labels.push(EGYPT_FIXED[md]); }
  const east = orthodoxEaster(z.y);
  const sham = new Date(east); sham.setUTCDate(sham.getUTCDate() + 1);
  if (sham.getUTCMonth() + 1 === z.m && sham.getUTCDate() === z.d) {
    ev.flags.push('egypt'); ev.labels.push('Sham el-Nessim'); ev.spring = true;
  }

  // Summer sandstorms: about one day in six, June to August, 11:00-18:00.
  if (z.m >= 6 && z.m <= 8 && z.h >= 11 && z.h < 18) {
    const doy = Math.floor((Date.UTC(z.y, z.m - 1, z.d) - Date.UTC(z.y, 0, 0)) / 86400000);
    if (hash(z.y * 1000 + doy) < 1 / 6) { ev.sandstorm = true; ev.labels.push('Sandstorm'); }
  }

  ev.hijri = h;
  ev.local = z;
  return ev;
}

function mod(a, n) { return ((a % n) + n) % n; }
