// Real Dubai weather from Open-Meteo (https://open-meteo.com, CC BY 4.0).
// Requests carry only Dubai's fixed coordinates: no cursor, app or audio data leaves the device. Like any web request, they expose your IP address to Open-Meteo.
import { DUBAI } from './calendar.js';

const q = `latitude=${DUBAI.lat}&longitude=${DUBAI.lon}&timezone=Asia%2FDubai`;
const NOW_URL = `https://api.open-meteo.com/v1/forecast?${q}&current=temperature_2m,cloud_cover,weather_code,wind_speed_10m,precipitation`;
const AIR_URL = `https://air-quality-api.open-meteo.com/v1/air-quality?${q}&current=pm10,dust`;

/** What the scene reads. Every value runs 0..1 except temp (°C) and code (WMO). */
export const weather = { live: false, cloud: 0, fog: 0, rain: 0, dust: 0, temp: null, code: null };

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ramp = (v, lo, hi) => clamp01((v - lo) / (hi - lo));

/** Maps Open-Meteo's current readings onto the scene's weather. Pure, so it is easy to test. */
export function interpret(now, air) {
  const code = now?.weather_code ?? 0;
  const rainCode = (code >= 51 && code <= 57) ? 0.3 : (code >= 61 && code <= 67) ? 0.7 : (code >= 80 && code <= 82) ? 0.8 : code >= 95 ? 1 : 0;
  // Dubai's ordinary PM10 sits near 50-150 µg/m³; a real dust storm is several hundred.
  const dust = Math.max(ramp(air?.dust ?? 0, 150, 700), ramp(air?.pm10 ?? 0, 250, 900));
  return {
    live: true,
    cloud: clamp01((now?.cloud_cover ?? 0) / 100),
    fog: code === 45 || code === 48 ? 1 : 0,
    rain: Math.max(rainCode, ramp(now?.precipitation ?? 0, 0, 4) * 0.8),
    dust: dust * 0.9,
    temp: now?.temperature_2m ?? null,
    code,
  };
}

let timer = 0, running = false, gen = 0; // gen changes with every start/stop so a late reply from an old session is dropped
async function pull() {
  const mine = gen;
  try {
    const [a, b] = await Promise.all([
      fetch(NOW_URL, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
      fetch(AIR_URL, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    if (running && mine === gen) { Object.assign(weather, interpret(a.current, b?.current)); last = Date.now(); }
  } catch {
    // offline or blocked: keep the last reading for up to 3 hours, then fall back to a clear sky
    if (running && mine === gen && weather.live && Date.now() - last > 3 * 3600000) Object.assign(weather, { live: false, cloud: 0, fog: 0, rain: 0, dust: 0, temp: null, code: null });
  }
}
let last = 0;

export function startWeather() {
  if (running) return;
  running = true;
  gen++;
  pull();
  timer = setInterval(pull, 20 * 60000);
}

export function stopWeather() {
  running = false;
  gen++;
  clearInterval(timer);
  Object.assign(weather, { live: false, cloud: 0, fog: 0, rain: 0, dust: 0, temp: null, code: null });
}
