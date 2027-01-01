import test from 'node:test'; import assert from 'node:assert/strict';
import { solve, equivalents, fastest, evOf, DEFAULT_GEAR as G, SENSORS } from '../engine.js';
import { SCENES } from '../scenes.js';
import { CAMERAS, LENSES, fits, pickCamera, pickLens, fitEq, gearFor, widestAt, findKit, lensOf } from '../kit.js';
const cam = id => CAMERAS.find(c => c.id === id), lens = id => LENSES.find(l => l.id === id);

test('camera and lens data is complete and unique', () => {
  assert.equal(new Set(CAMERAS.map(c => c.id)).size, CAMERAS.length); assert.equal(new Set(LENSES.map(l => l.id)).size, LENSES.length);
  for (const c of CAMERAS) { assert.ok(SENSORS[c.sensor], c.id); assert.ok(c.mp > 10 && c.mp < 110 && c.tFast >= 2000 && c.isoMin >= 64, c.id); assert.ok(c.lens || LENSES.filter(l => fits(c, l)).length >= 6, c.id + ' has too few lenses'); }
  for (const l of LENSES) assert.ok(l.min <= l.max && l.wide >= 1 && l.tele >= l.wide && l.tele <= 11, l.id);
  console.log(CAMERAS.length, 'cameras', LENSES.length, 'lenses');
});
test('names are read correctly', () => {
  const z = lens('Canon RF 24-105mm f/4-7.1 IS STM'); assert.deepEqual([z.min, z.max, z.wide, z.tele, z.stab, z.macro], [24, 105, 4, 7.1, true, false]);
  const m = lens('Nikon Z MC 105mm f/2.8 VR S'); assert.deepEqual([m.min, m.max, m.wide, m.stab, m.macro], [105, 105, 2.8, true, true]);
  assert.equal(lens('Sony FE 50mm f/1.8').stab, false); assert.equal(widestAt(z, 24), 4); assert.ok(Math.abs(widestAt(z, 105) - 7.1) < 1e-9); assert.ok(widestAt(z, 50) > 4.5 && widestAt(z, 50) < 6);
});
test('lenses are offered only where they fit', () => {
  const R6 = cam('Canon EOS R6'), R7 = cam('Canon EOS R7'), a7 = cam('Sony a7 IV');
  assert.equal(fits(R6, lens('Canon RF 50mm f/1.8 STM')), 1); assert.equal(fits(R6, lens('Canon EF 50mm f/1.8 STM')), 2); assert.equal(fits(R6, lens('Canon RF-S 18-45mm f/4.5-6.3 IS STM')), 0);
  assert.equal(fits(R7, lens('Canon RF-S 18-45mm f/4.5-6.3 IS STM')), 1); assert.equal(fits(a7, lens('Canon RF 50mm f/1.8 STM')), 0); assert.equal(fits(a7, lens('Sigma 24-70mm f/2.8 DG DN II Art')), 1);
  let g = pickLens(pickCamera(G, 'Sony a7 IV'), 'Sony FE 85mm f/1.8'); assert.equal(g.lens, 'Sony FE 85mm f/1.8'); g = pickCamera(g, 'Canon EOS R6'); assert.equal(g.lens, '');
  g = pickCamera(g, 'Fujifilm X100VI'); assert.equal(lensOf(g).min, 23); assert.equal(g.isoMin, 125);
});
test('every camera with every fitting lens gives a correct exposure inside its limits', () => {
  let n = 0;
  for (const c of CAMERAS) for (const l of c.lens ? [null] : LENSES.filter(l => fits(c, l))) {
    const g0 = pickCamera(G, c.id), g = l ? pickLens(g0, l.id) : g0, L = lensOf(g), crop = SENSORS[g.sensor].crop;
    for (const s of SCENES) {
      const eq = fitEq(g, s.eq), q = gearFor(g, s, eq), ev = s.L?.[s.d][1] ?? 0, r = solve(s, { ev, tripod: !!s.tri, eq, t: s.sp?.[s.sd][1] }, q); n++;
      const at = `${c.id} ${L.id} ${s.id} f${r.n} ${r.t} ISO${r.iso}`;
      assert.ok(eq / crop >= L.min - 1e-6 && eq / crop <= L.max + 1e-6, at); assert.ok(r.n >= L.wide * .93, at + ' opens past the lens'); assert.ok(r.iso >= g.isoMin && r.iso <= g.isoMax, at + ' ISO');
      if (s.k !== 'x') { assert.ok(r.t >= fastest(g, r.n) * .97, at + ' too fast'); for (const e of equivalents(r, g, q[s.l])) assert.ok(e.n >= q[s.l] * .96 && e.t >= fastest(g, e.n) * .9, at + ` swap f${e.n} ${e.t}`); assert.ok(Math.abs(evOf(r.n, r.t, r.iso) + r.nd - ev - r.under) <= .36, at + ' exposure ' + (evOf(r.n, r.t, r.iso) + r.nd - ev - r.under)); }
    }
  }
  console.log('camera, lens and scene combinations', n);
});
test('kit search', () => { for (const [q, id] of [['a7iv', 'Sony a7 IV'], ['α7 iv', 'Sony a7 IV'], ['r6 mark 2', 'Canon EOS R6 Mark II'], ['x-t5', 'Fujifilm X-T5'], ['xt5', 'Fujifilm X-T5'], ['rebel t7', 'Canon EOS 2000D (Rebel T7, 1500D)'], ['nikon z8', 'Nikon Z8']]) assert.ok(findKit(CAMERAS, q).some(c => c.id === id), q); assert.ok(findKit(LENSES, '70-200 2.8').length >= 5); assert.ok(findKit(LENSES, 'sigma 18-50').length === 1); assert.equal(findKit(CAMERAS, 'zzz').length, 0); });
test('limits found in published specifications', () => {
  for (const [id, iso] of [['Nikon Z8', 64], ['Nikon D850', 64], ['Sony a7S III', 80], ['Panasonic Lumix S1R II', 80], ['Sony a9 III', 250], ['Nikon Z6 III', 100]]) assert.equal(cam(id).isoMin, iso, id);
  const g = pickCamera(G, 'Nikon D850'), r = solve({ k: 'd', n: 16, l: 'n' }, { ev: 15, tripod: true, eq: 50 }, g); assert.equal(r.iso, 64);
  const gr = pickCamera(G, 'Ricoh GR III'); assert.equal(fastest(gr, 2.8), 1 / 2500); assert.equal(fastest(gr, 5.6), 1 / 4000);
  for (const ev of [13, 14, 15, 16]) { const x = solve({ k: 'f', n: 2.8, t: 1 / 4000, l: 'n' }, { ev, tripod: false, eq: 28 }, gearFor(gr, { l: 'n' }, 28)); assert.ok(x.t >= fastest(gr, x.n) * .97, `GR f${x.n} ${x.t}`); }
  for (const [id, ms] of [['Tamron 18-300mm f/3.5-6.3 Di III-A VC VXD', 'E,X,RF,Z'], ['Sigma 100-400mm f/5-6.3 DG DN OS Contemporary', 'E,L,X']]) assert.equal(lens(id).mounts.join(), ms);
});
