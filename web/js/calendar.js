// Real Dubai sun and moon, plus UAE, Egyptian and Islamic special days.
// Sun maths follows the well-known SunCalc approach (Vladimir Agafonkin, BSD-2).

const rad = Math.PI / 180;
const dayMs = 86400000, J1970 = 2440588, J2000 = 2451545;
const obliquity = rad * 23.4397;

export const DUBAI = { lat: 25.2048, lon: 55.2708 };

const toDays = (date) => date.valueOf() / dayMs - 0.5 + J1970 - J2000;
const rightAscension = (l, b) => Math.atan2(Math.sin(l) * Math.cos(obliquity) - Math.tan(b) * Math.sin(obliquity), Math.cos(l));
const declination = (l, b) => Math.asin(Math.sin(b) * Math.cos(obliquity) + Math.cos(b) * Math.sin(obliquity) * Math.sin(l));
const siderealTime = (d, lw) => rad * (280.16 + 360.9856235 * d) - lw;

function sunCoords(d) {
  const M = rad * (357.5291 + 0.98560028 * d);
  const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + rad * 102.9372 + Math.PI;
  return { dec: declination(L, 0), ra: rightAscension(L, 0) };
}

/** Sun altitude and azimuth in radians. Azimuth is measured from north, clockwise. */
export function sunPosition(date, lat = DUBAI.lat, lon = DUBAI.lon) {
  const lw = rad * -lon, phi = rad * lat, d = toDays(date);
  const c = sunCoords(d);
  const H = siderealTime(d, lw) - c.ra;
  const altitude = Math.asin(Math.sin(phi) * Math.sin(c.dec) + Math.cos(phi) * Math.cos(c.dec) * Math.cos(H));
  const azSouth = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(c.dec) * Math.cos(phi));
  return { altitude, azimuth: azSouth + Math.PI };
}

// ---------- Dubai calendar parts ----------
const gregFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Dubai', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23',
});
let hijriFmt = null;
try {
  hijriFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
    timeZone: 'Asia/Dubai', year: 'numeric', month: 'numeric', day: 'numeric',
  });
} catch { hijriFmt = null; }

function parts(fmt, date) {
  const out = {};
  for (const p of fmt.formatToParts(date)) if (p.type !== 'literal') out[p.type] = parseInt(p.value, 10);
  return out;
}

export function dubaiDate(date) {
  const p = parts(gregFmt, date);
  return { y: p.year, m: p.month, d: p.day, h: p.hour };
}

export function hijriDate(date) {
  if (!hijriFmt) return null;
  const p = parts(hijriFmt, date);
  return Number.isFinite(p.month) ? { y: p.year, m: p.month, d: p.day } : null;
}

/** Moon phase from the Hijri day: 0 = new, 0.5 = full. Good to about a day. */
export function moonPhase(date) {
  const h = hijriDate(date);
  if (h) return ((h.d - 1 + 0.6) / 29.53) % 1;
  const known = Date.UTC(2000, 0, 6, 18, 14);
  return (((date - known) / dayMs) / 29.530588 % 1 + 1) % 1;
}

/** Approximate moon position: it trails the sun by its phase angle (ignores its orbital tilt). */
export function moonPosition(date) {
  const phase = moonPhase(date);
  const lagHours = phase * 24.84;
  return { ...sunPosition(new Date(date.getTime() - lagHours * 3600000)), phase };
}

function orthodoxEaster(y) {
  const a = y % 4, b = y % 7, c = y % 19;
  const d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1;
  const date = new Date(Date.UTC(y, month - 1, day));
  date.setUTCDate(date.getUTCDate() + 13); // Julian to Gregorian (1900-2099)
  return { m: date.getUTCMonth() + 1, d: date.getUTCDate() };
}

const UAE = ['#00732F', '#FFFFFF', '#FF0000'];
const EGYPT = ['#CE1126', '#FFFFFF', '#C09300'];
const GOLD = ['#F5C542', '#FFB347', '#FFF1C1'];

export const THEMES = {
  none: { label: '', colors: [] },
  'uae-national': { label: 'UAE National Day', colors: UAE, fireworks: true, burjShow: true },
  commemoration: { label: 'Commemoration Day', colors: UAE, burjShow: true },
  nye: { label: "New Year's Eve", colors: ['#FFD166', '#EF476F', '#06D6A0', '#4CC9F0', '#FFFFFF'], fireworks: true, burjShow: true, intense: true },
  ramadan: { label: 'Ramadan Kareem', colors: GOLD, lanterns: true },
  'eid-fitr': { label: 'Eid al-Fitr', colors: [...GOLD, '#2ECC71'], fireworks: true, lanterns: true, burjShow: true },
  'eid-adha': { label: 'Eid al-Adha', colors: [...GOLD, '#2ECC71'], fireworks: true, lanterns: true, burjShow: true },
  'hijri-new-year': { label: 'Islamic New Year', colors: GOLD, burjShow: true },
  mawlid: { label: 'Mawlid al-Nabi', colors: ['#2ECC71', '#F5C542'], lanterns: true, burjShow: true },
  'egypt-jan7': { label: 'Coptic Christmas', colors: EGYPT, burjShow: true },
  'egypt-jan25': { label: 'January 25 Revolution Day', colors: EGYPT, burjShow: true },
  'egypt-sinai': { label: 'Sinai Liberation Day', colors: EGYPT, burjShow: true },
  'egypt-jun30': { label: 'June 30 Revolution', colors: EGYPT, burjShow: true },
  'egypt-jul23': { label: 'July 23 Revolution Day', colors: EGYPT, fireworks: true, burjShow: true },
  'egypt-oct6': { label: 'October 6 Armed Forces Day', colors: EGYPT, fireworks: true, burjShow: true },
  'sham-elnessim': { label: 'Sham El-Nessim', colors: ['#7BD389', '#FFD166', '#F78FB3', '#8FD3FE'], burjShow: true },
};

const FIXED = {
  '12-2': 'uae-national', '12-3': 'uae-national', '11-30': 'commemoration',
  '1-7': 'egypt-jan7', '1-25': 'egypt-jan25', '4-25': 'egypt-sinai',
  '6-30': 'egypt-jun30', '7-23': 'egypt-jul23', '10-6': 'egypt-oct6',
};

/** The special day (if any) for a moment, judged on the Dubai calendar. */
export function themeFor(date) {
  const g = dubaiDate(date);
  const h = hijriDate(date);
  if (h) {
    if (h.m === 10 && h.d <= 3) return 'eid-fitr';
    if (h.m === 12 && h.d >= 10 && h.d <= 13) return 'eid-adha';
  }
  if ((g.m === 12 && g.d === 31 && g.h >= 17) || (g.m === 1 && g.d === 1 && g.h < 3)) return 'nye';
  const fixed = FIXED[`${g.m}-${g.d}`];
  if (fixed) return fixed;
  const easter = orthodoxEaster(g.y);
  const sham = new Date(Date.UTC(g.y, easter.m - 1, easter.d + 1));
  if (g.m === sham.getUTCMonth() + 1 && g.d === sham.getUTCDate()) return 'sham-elnessim';
  if (h) {
    if (h.m === 9) return 'ramadan';
    if (h.m === 1 && h.d === 1) return 'hijri-new-year';
    if (h.m === 3 && h.d === 12) return 'mawlid';
  }
  return 'none';
}

/** Summer shamal: some hours in June-August get a dusty sandstorm. Deterministic per hour. */
export function sandstormAmount(date) {
  const g = dubaiDate(date);
  if (g.m < 6 || g.m > 8) return 0;
  let s = ((g.y * 400 + g.m * 32 + g.d) * 24 + g.h) >>> 0;
  s = Math.imul(s ^ (s >>> 15), 2246822507) >>> 0;
  s = Math.imul(s ^ (s >>> 13), 3266489909) >>> 0;
  const r = ((s ^ (s >>> 16)) >>> 0) / 4294967296;
  return r < 0.1 ? 0.55 + r * 4 : 0;
}
