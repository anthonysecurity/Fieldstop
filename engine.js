// Exposure engine. Pure functions, no DOM.
// Core equation (ISO 2720): N² / t = 2^EV100 × ISO / 100
const third = (from, to) => { const a = []; for (let i = from; i <= to; i++) a.push(i / 3); return a; };
const log2 = Math.log2;

export const APERTURES = [1, 1.1, 1.2, 1.4, 1.6, 1.8, 2, 2.2, 2.5, 2.8, 3.2, 3.5, 4, 4.5, 5, 5.6, 6.3, 7.1, 8, 9, 10, 11, 13, 14, 16, 18, 20, 22];
const DENOMS = [8000, 6400, 5000, 4000, 3200, 2500, 2000, 1600, 1250, 1000, 800, 640, 500, 400, 320, 250, 200, 160, 125, 100, 80, 60, 50, 40, 30, 25, 20, 15, 13, 10, 8, 6, 5, 4];
export const SHUTTERS = [...DENOMS.map(d => 1 / d), 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.3, 1.6, 2, 2.5, 3.2, 4, 5, 6, 8, 10, 13, 15, 20, 25, 30];
export const ISOS = [64, 80, 100, 125, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000, 6400, 8000, 10000, 12800, 16000, 20000, 25600];

export const SENSORS = {
  ff: { name: 'Full frame', crop: 1, width: 36 },
  apsc: { name: 'APS-C (Sony, Nikon, Fuji)', crop: 1.53, width: 23.5 },
  canon: { name: 'APS-C (Canon)', crop: 1.61, width: 22.3 },
  mft: { name: 'Micro Four Thirds', crop: 2, width: 17.3 },
  one: { name: '1-inch', crop: 2.7, width: 13.2 },
};

export const DEFAULT_GEAR = {
  cam: '', lens: '', sensor: 'ff', mp: 24, stab: 3, isoMin: 100, isoMax: 6400, tFast: 4000,
  w: 2.8, n: 1.8, t: 5.6, m: 2.8, units: 'm', mains: 50,
};

const nearest = (list, v) => list.reduce((a, b) => Math.abs(log2(b / v)) < Math.abs(log2(a / v)) ? b : a);
// Longest standard shutter speed that does not exceed a limit (2% tolerance for nominal values).
const atMost = (list, v) => list.filter(x => x <= v * 1.02).pop() ?? list[0];

export const nearestAperture = v => nearest(APERTURES, v);
export const nearestShutter = v => v > 30 ? v : nearest(SHUTTERS, v);
export const nearestIso = v => nearest(ISOS, v);
export const evOf = (n, t, iso) => log2(n * n / t) - log2(iso / 100);

export function fmtShutter(t) {
  if (t >= 60) { const s = Math.round(t), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
    return h ? `${h} h ${m} min` : r ? `${m} min ${r} s` : `${m} min`; }
  if (t >= 0.29) return `${t >= 10 ? Math.round(t) : +t.toFixed(1)} s`;
  return `1/${Math.round(1 / t)}`;
}
export const fmtAperture = n => `f/${n}`;

export const pixelPitch = g => SENSORS[g.sensor].width * 1000 / Math.sqrt(g.mp * 1e6 * 1.5); // microns, 3:2 frame
export const rule500 = (focal, crop) => 500 / (focal * crop);
export const npf = (focal, n, pitch) => (35 * n + 30 * pitch) / focal; // actual focal length

// Lens shutters, as in the Ricoh GR, are slower when the aperture is wide open.
export const fastest = (g, n) => 1 / (g.tOpen && n < g.openTo - .05 ? g.tOpen : g.tFast);

export function handLimit(eq, stab) { return Math.min(0.5, 2 ** stab / eq); }

export function depthOfField(focal, n, dist, crop) { // mm, f-number, metres
  const c = 0.03 / crop, H = focal * focal / (n * c) + focal, s = dist * 1000;
  const near = s * (H - focal) / (H + s - 2 * focal);
  const far = s >= H ? Infinity : s * (H - focal) / (H - s);
  return { hyper: H / 1000, near: near / 1000, far: far / 1000 };
}

/*
 * solve(scene, state, gear) → a camera setting.
 * scene.k: d = depth first, f = freeze motion, b = blur motion, s = stars, x = the light is a burst or flash
 * state: { ev, tripod, eq, n?, t? }   eq = full-frame equivalent focal length
 */
export function solve(s, st, g) {
  const sensor = SENSORS[g.sensor], notes = [];
  const widest = Math.min(g[s.l] ?? 2.8, 22);
  const nMax = sensor.crop >= 2.5 ? 8 : sensor.crop >= 2 ? 11 : 16;
  const locked = st.n != null;
  let n = nearestAperture(locked ? Math.max(st.n, widest) : Math.min(Math.max(s.n, widest), Math.max(nMax, widest)));
  const hand = st.tripod ? Infinity : handLimit(st.eq, g.stab);
  const base = g.isoMin || 100, isoCap = Math.max(base, g.isoMax); // some cameras start at ISO 64, others at 125 to 250

  if (s.k === 'x') { // brightness set by aperture and ISO only
    let iso = 100 * 2 ** (s.isoStop || 0) * (n / s.n) ** 2, nd = 0;
    if (iso < base) { nd = log2(base / iso); iso = base; }
    let under = 0;
    if (iso > isoCap) { under = log2(iso / isoCap); iso = isoCap; }
    return { n, t: s.t, tLabel: s.tl, iso: nearestIso(iso), nd: nd < 0.34 ? 0 : nd, under: under < 0.34 ? 0 : under, limit: 'burst', notes };
  }

  let t, limit;
  const target = st.t ?? s.t;
  if (s.k === 'd') {
    const cap = Math.min(hand, target ?? Infinity, 30);
    limit = cap === hand ? 'hand' : cap === target ? 'subject' : 'camera';
    const ideal = n * n / 2 ** st.ev * 100 / base;
    if (ideal <= cap) { t = nearest(SHUTTERS, ideal); limit = 'light'; } else t = atMost(SHUTTERS, cap);
  } else if (s.k === 's') {
    t = atMost(SHUTTERS, Math.min(npf(st.eq / sensor.crop, n, pixelPitch(g)), 25)); limit = 'stars';
  } else if (s.k === 'f') {
    t = atMost(SHUTTERS, Math.min(target, hand)); limit = hand < target ? 'hand' : 'subject';
  } else {
    t = nearestShutter(target); limit = 'blur';
    if (!s.pan && t > hand) notes.push('tripod');
  }
  let tMin = fastest(g, n);
  if (t < tMin) t = atMost(SHUTTERS, tMin);

  let need = log2(n * n / t) - st.ev - log2(base / 100), isoStops = 0, nd = 0; // + means short of light
  const maxStops = log2(isoCap / base);
  const openTo = lim => { if (locked || need <= 0.17) return;
    const want = Math.max(lim, n / 2 ** (need / 2)); const v = nearestAperture(Math.max(want, widest));
    if (v < n) { need -= 2 * log2(n / v); n = v; } };
  const push = lim => { const add = Math.max(0, Math.min(need, lim - isoStops)); isoStops += add; need -= add; };
  if (need > 0) {
    push(Math.min(3, maxStops));            // ISO 800 costs little quality
    openTo(Math.max(s.nm ?? s.n, widest));  // then give up some depth
    push(maxStops);                         // then the user's ISO ceiling
    openTo(widest);                         // last resort: wide open
  } else if (need < -0.17) {
    if (s.k !== 'b') { const v = Math.max(tMin, t * 2 ** need), r = nearest(SHUTTERS.filter(x => x >= tMin * 0.98), v); need += log2(t / r); t = r; }
    if (need < -0.17 && !locked) { const v = nearestAperture(Math.min(nMax, n * 2 ** (-need / 2))); if (v > n) { need += 2 * log2(v / n); n = v; } }
    if (need < -0.34) { nd = -need; need = 0; }
  }
  tMin = fastest(g, n); if (t < tMin * .98) t = SHUTTERS.find(x => x >= tMin * .98); // opening up can slow a lens shutter
  // Settle ISO against the final rounded values.
  const raw = 100 * 2 ** (log2(n * n / t) - st.ev + nd);
  const iso = nearestIso(Math.min(Math.max(raw, base), isoCap));
  const under = Math.max(0, log2(raw / iso));
  return { n, t, iso, nd, under: under < 0.34 ? 0 : under, limit, notes };
}

// Same exposure, different trade-offs.
export function equivalents(r, g, widest) {
  const out = [];
  for (const d of [-2, -1, 0, 1, 2]) {
    const n = nearestAperture(r.n * 2 ** (d / 2)), t = r.t * (n / r.n) ** 2;
    if (Math.abs(2 * log2(n / r.n) - d) > 0.2 || n < widest * .97 || t < fastest(g, n) * .97 || t > 30) continue;
    out.push({ n, t: nearest(SHUTTERS, t), iso: r.iso, here: d === 0 });
  }
  return out;
}
