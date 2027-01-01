import test from 'node:test'; import assert from 'node:assert/strict';
import { solve, evOf, DEFAULT_GEAR as G, SENSORS, npf, rule500, depthOfField, fmtShutter, pixelPitch } from '../engine.js';
import { SCENES, CATS, byId, search } from '../scenes.js';
const st = (s, o = {}) => ({ ev: s.L?.[s.d][1] ?? 0, tripod: !!s.tri, eq: s.eq, t: s.sp?.[s.sd][1], ...o });

test('120 unique, complete scenes, 10 per category', () => {
  assert.equal(SCENES.length, 120); assert.equal(new Set(SCENES.map(s => s.id)).size, 120);
  for (const [c] of CATS) assert.equal(SCENES.filter(s => s.cat === c).length, 10, c);
  for (const s of SCENES) { assert.equal(s.st.length, 3, s.id); for (const f of ['tip', 'no', 'mode', 'wb', 'af', 'kw']) assert.ok(s[f], s.id + f); if (s.k !== 'x') assert.ok(s.L[s.d], s.id); if (s.sp) assert.ok(s.sp[s.sd], s.id); }
});
test('every result balances the exposure equation, across all light, speed, gear and support', () => {
  let n = 0;
  for (const s of SCENES.filter(s => s.k !== 'x')) for (const [, ev] of s.L) for (const d of [-3, 0, 3]) for (const sp of s.sp || [[0, undefined]]) for (const sensor of Object.keys(SENSORS)) for (const tripod of [true, false]) for (const t of [2.8, 6.3]) for (const isoMax of [1600, 12800]) {
    const g = { ...G, sensor, t, isoMax }, r = solve(s, { ev: ev + d, tripod, eq: s.eq, t: sp[1] }, g); n++;
    const err = evOf(r.n, r.t, r.iso) + r.nd - (ev + d) - r.under; // 0 = correct
    assert.ok(Math.abs(err) <= 0.36, `${s.id} ev${ev + d} ${sensor} f${r.n} ${r.t} ${r.iso} nd${r.nd} under${r.under} err${err}`);
    assert.ok(r.n >= g[s.l] - 0.01, s.id + ' opens past the lens'); assert.ok(r.iso <= isoMax && r.iso >= 100);
    if (s.k === 'f') assert.ok(r.t <= sp[1] * 1.03, s.id + ' too slow to freeze');
  }
  console.log('combinations checked', n);
});
test('published reference points', () => {
  const sunny = solve({ k: 'd', n: 16, l: 'n' }, { ev: 15, tripod: true, eq: 50 }, G); assert.equal(fmtShutter(sunny.t), '1/125'); assert.equal(sunny.iso, 100);
  assert.ok(Math.abs(npf(24, 2.8, 5.97) - 11.5) < 0.1); assert.ok(Math.abs(rule500(24, 1) - 20.8) < 0.1); assert.ok(Math.abs(pixelPitch(G) - 6) < 0.05);
  // NASA table 23, ISO 100, f/8: prominences 1/1000, corona 0.5 Rs 1/15, corona 2 Rs 1/2
  const e = byId['solar-eclipse'], at = i => solve(e, { ev: e.L[i][1], tripod: true, eq: 500 }, G);
  for (const [i, want] of [[0, 1 / 500], [1, 1 / 1000], [2, 1 / 60], [3, 1 / 15], [4, 1 / 2]]) assert.ok(Math.abs(Math.log2(at(i).t / want)) < 0.7, `${i} ${at(i).t}`);
  const d = depthOfField(50, 8, 5, 1); assert.ok(Math.abs(d.hyper - 10.47) < 0.05); assert.ok(d.near > 3.3 && d.near < 3.5 && d.far > 9 && d.far < 10);
});
test('search', () => { for (const [q, id] of [['sunset', 'sunset'], ['kids running', 'kids-running'], ['stars', 'milky-way'], ['concrt', 'concert'], ['gig', 'concert'], ['aurora', 'aurora'], ['soccer', 'football'], ['blood moon', 'lunar-eclipse'], ['photo of my dog', 'dog-running']]) assert.ok(search(q).slice(0, 3).some(s => s.id === id), q + ' → ' + search(q).slice(0, 4).map(s => s.id)); assert.equal(search('zzzz').length, 0); assert.equal(search('b zzz').length, 0); });
