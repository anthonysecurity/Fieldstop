import { solve, equivalents, SENSORS, DEFAULT_GEAR, APERTURES, SHUTTERS, ISOS, fmtShutter, fmtAperture, npf, rule500, pixelPitch, depthOfField, nearestAperture, nearestShutter, evOf } from './engine.js';
import { CAMERAS, LENSES, cameraOf, lensOf, fits, pickCamera, pickLens, fitEq, gearFor, findKit } from './kit.js';
import { SCENES, CATS, byId, search } from './scenes.js';
import { LOOKS, SHAPES } from './looks.js';

const $ = s => document.querySelector(s), root = document.documentElement;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem('fs.' + k)); return v ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('fs.' + k, JSON.stringify(v)); } catch { /* private mode */ } };

const icon = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I = {
  find: icon('<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/>'), star: icon('<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.500 9.700l5.900-.8z"/>'),
  next: icon('<path d="m9.500 5.500 6.500 6.500-6.500 6.500"/>'),
  tick: icon('<path d="m5 12.500 5 5L19 7"/>'),
  tools: icon('<circle cx="12" cy="13" r="8"/><path d="M12 13V8.500M9.500 2h5M12 2v3"/>'), gear: icon('<rect x="3" y="7" width="18" height="13" rx="3"/><circle cx="12" cy="13.500" r="3.700"/><path d="M8 7l1.500-3h5L16 7"/>'),
  back: icon('<path d="m14.500 5-7 7 7 7"/>'), share: icon('<path d="M12 15V3.500m-4 4 4-4 4 4M6 12H5v8.500h14V12h-1"/>'), x: icon('<path d="m6 6 12 12M18 6 6 18"/>'),
  plus: icon('<path d="M12 5v14M5 12h14"/>'), minus: icon('<path d="M5 12h14"/>'), lamp: icon('<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>'),
};

// ---------- state ----------
let gear = { ...DEFAULT_GEAR, ...load('gear', {}) };
let saved = load('saved', []).filter(id => byId[id]), red = load('red', false);
let look = LOOKS.find(l => l.id === load('look', 'big')) || LOOKS[0];
let query = '', dial = null, cur = null, st = null;
let tool = load('tool', 'stars');
const T = { eq: 0, focal: 20, n: 2.8, base: 1 / 60, stops: 6, df: 50, dn: 8, dist: 5, en: 8, et: 1 / 125, ei: 100, tn: 2.8, ti: 100, ...load('tools', {}) };
let timer = null;
const installed = matchMedia('(display-mode: standalone)').matches || !!navigator.standalone, framed = window.self !== window.top;
const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
let tipGone = load('tipGone', false);

// ---------- light as colour ----------
const RAMP = [[-6, '0b0f2c'], [-2, '19204f'], [2, '33337a'], [5, '6c3f8f'], [8, 'b5487f'], [10, 'e2685c'], [12, 'f7a765'], [13, 'f8d9a0'], [14, 'a6daf1'], [16, 'dff3fb']];
const rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
function tone(ev, k = 1) {
  ev = Math.max(-6, Math.min(16, ev)); let i = 1; while (i < RAMP.length - 1 && RAMP[i][0] < ev) i++;
  const [a, ca] = RAMP[i - 1], [b, cb] = RAMP[i], f = (ev - a) / (b - a), A = rgb(ca), B = rgb(cb);
  const c = A.map((v, j) => (v + (B[j] - v) * f) * k);
  if (red) { const l = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255; return `rgb(${Math.round(30 + l * 120)},0,0)`; }
  return `rgb(${c.map(Math.round)})`;
}
const inkOn = ev => red ? '#ff8078' : ev > 9.5 ? '#1b1620' : '#fff';
const skyTop = ev => ev >= 13 ? tone(Math.max(14, ev - .5)) : tone(ev - 1.5), skyLow = ev => ev >= 13 ? tone(16) : tone(ev + 1.2);
const swatch = ev => `background:linear-gradient(${skyTop(ev)},${skyLow(ev)})`;
const STARS = [[30, 40], [80, 95], [122, 30], [170, 70], [215, 38], [262, 110], [300, 52], [345, 84], [372, 28], [55, 130], [150, 125], [238, 78], [325, 130], [190, 18], [98, 60]];
function sky(ev, id, card, cat, plain) { // card headers get darker hills so a white title reads on them
  const k = card ? [.42, .32, .22] : [.84, .6, .3];
  const sunY = 235 - Math.max(0, Math.min(1, (ev - 9) / 6)) * 165, day = ev >= 9, orb = red ? '#a00' : day ? (ev > 13 ? '#fffbe6' : '#ffe9b0') : '#eef0ff';
  return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${skyTop(ev)}"/><stop offset=".8" stop-color="${skyLow(ev)}"/></linearGradient></defs>
<path fill="url(#${id})" d="M0 0h400v284H0z"/>${ev < 4 ? `<g fill="${orb}" opacity="${Math.min(1, (4 - ev) / 6)}">${STARS.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.1 : 1.8}"/>`).join('')}</g>` : ''}
${day ? `<circle cx="292" cy="${sunY}" r="25" fill="${orb}"/>` : ev > -5 && ev < 6 ? `<circle cx="306" cy="78" r="15" fill="${orb}"/>` : ''}
<path fill="${tone(ev, k[0])}" d="M0 212c40-26 66-44 92-40 30 5 44 34 78 26 40-10 58-52 96-46 40 6 60 48 134 40v108H0z"/>
<path fill="${tone(ev - 1, k[1])}" d="M0 244c60-24 118-16 168 0 62 20 142 2 232-28v84H0z"/>
<path fill="${tone(ev - 2, k[2])}" d="M0 268c90-22 190-26 400 6v66H0z"/>
${cat ? `<g fill="${tone(ev - 2, .16)}" color="${tone(ev - 2, .16)}">${red ? SHAPES[cat].replace(/#fff|#ffd98a/g, '#a00') : SHAPES[cat]}</g>${plain ? '' : frame()}` : card ? '' : `<g transform="translate(150 6)"><g fill="none" stroke="${tone(ev - 2, .22)}" stroke-width="3" stroke-linecap="round"><path d="m92 226-13 33m13-33v32m0-32 13 33"/></g>
<g fill="${tone(ev - 2, .22)}"><rect x="82" y="212" width="20" height="14" rx="3"/><rect x="101" y="215" width="9" height="8" rx="1"/><circle cx="66" cy="208" r="6.500"/><path d="M57 219q9-7 17 0l2 22-3 19h-5l-2-15-2 15h-5l-3-19z"/></g></g>`}</svg>`;
}
// Viewfinder thirds and focus brackets
const frame = () => `<g stroke="${red ? '#ff3b30' : '#fff'}" stroke-width="1" opacity=".35"><path d="M133 0v300M267 0v300M0 100h400M0 200h400"/></g><path fill="none" stroke="${red ? '#ff3b30' : '#8dff9a'}" stroke-width="2.5" d="M226 138v-14h14M300 124h14v14M314 198v14h-14M240 212h-14v-14"/>`;
function map(ev) { // the pin climbs as the light gets brighter
  const k = Math.max(0, Math.min(1, (ev + 6) / 22)), x = 60 + k * 200, y = 226 - k * 146;
  return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 0h400v300H0z" fill="var(--land)"/><path d="M0 262q110-50 220-6t180-26v70H0z" fill="var(--lake)"/><g fill="none" stroke="var(--iso)" stroke-width="2">${[[16, 9], [38, 23], [64, 40], [94, 60], [128, 82], [168, 108], [214, 138]].map(([a, b], i) => `<ellipse cx="${264 - i * 7}" cy="${84 + i * 5}" rx="${a}" ry="${b}" transform="rotate(-9 264 84)"/>`).join('')}</g><path d="M60 226Q92 150 158 156T260 80" fill="none" stroke="var(--pin)" stroke-width="3.5" stroke-dasharray="8 6"/><path transform="translate(${x} ${y})" d="M0 0c-16-20-15-34 0-34s16 14 0 34z" fill="var(--pin)"/><circle cx="${x}" cy="${y - 22}" r="5" fill="var(--bg)"/></svg>`;
}
const art = (ev, id, card, cat) => look.art === 'map' ? map(ev) : look.art ? sky(ev, id, card, look.id === 'finder' ? cat : null) : '';
const DIAL = [[15.5, 'Snow or beach in sun'], [14.5, 'Bright sun'], [13.5, 'Hazy sun'], [12.5, 'Bright cloud'], [11.5, 'Overcast, or sunset'], [9.5, 'Just after sunset'], [8.5, 'Bright signs or stage'], [6.5, 'Lit street or office'], [4.5, 'Living room at night'], [2.5, 'Floodlit building'], [0, 'Distant city lights'], [-3.5, 'Full moonlight'], [-5.5, 'Partial moonlight'], [-9, 'Dark sky and stars']];
const dialName = ev => DIAL.find(d => ev >= d[0])[1];

// ---------- helpers ----------
const baseEv = s => s.L ? s.L[s.d][1] : s.id === 'fireworks' || s.id === 'lightning-night' ? 0 : s.l === 'w' ? -3 : 7;
const fresh = s => ({ li: s.d, off: 0, sp: s.sd, tripod: !!s.tri, eq: fitEq(gear, s.eq), n: null });
const run = (s, x) => solve(s, { ev: (s.L ? s.L[x.li][1] : 0) + x.off, tripod: x.tripod, eq: x.eq, t: s.sp?.[x.sp][1], n: x.n }, gearFor(gear, s, x.eq));
// With a lens chosen, show the number printed on it. Otherwise use full-frame equivalents.
const mm = eq => `${+(lensOf(gear) ? eq / SENSORS[gear.sensor].crop : eq).toFixed(lensOf(gear) && eq / SENSORS[gear.sensor].crop < 30 ? 1 : 0)} mm`;
const line = s => { const r = run(s, fresh(s)); return `${fmtAperture(r.n)}  ·  ${r.tLabel || fmtShutter(r.t)}  ·  ISO ${r.iso}`; };
const starBtn = (s, cls = 'star') => `<button class="${cls}" id="fav-${s.id}" data-a="fav" data-v="${s.id}" aria-pressed="${saved.includes(s.id)}" aria-label="Save ${esc(s.name)}">${I.star}</button>`;
const rows = l => `<ul class="rows">${l.map(s => `<li><a href="#${s.id}"><i class="sw" style="${swatch(baseEv(s))}"></i><span><b>${esc(s.name)}</b><span>${line(s)}</span></span></a>${starBtn(s)}</li>`).join('')}</ul>`;
const chips = (a, list, on) => `<div class="chips ${list.length < 4 && list.join('').length < 32 ? 'seg' : 'lst'}">${list.map((l, i) => `<button class="pill" id="${a}-${i}" data-a="${a}" data-v="${i}" aria-pressed="${i === on}">${esc(l)}</button>`).join('')}</div>`;
// A round dial. Tap a mark to choose it, or the middle to move on one.
const dialAngle = (i, n) => n > 1 ? -125 + 250 * i / (n - 1) : 0;
const dialCtl = (label, a, list, on) => `<div><p>${label}</p><button id="dial-${a}" data-a="dial" data-v="${a}" aria-label="${label}: ${esc(list[on])}. ${on + 1} of ${list.length}. Activate for next."><svg viewBox="-60 -60 120 120" aria-hidden="true"><circle r="56" fill="var(--edge)" stroke="var(--line)" stroke-width="2"/><circle r="33" fill="var(--panel)"/>${list.map((_, i) => `<g transform="rotate(${dialAngle(i, list.length)})"><path d="M0-51v10" stroke="${i === on ? 'var(--accent)' : 'var(--ink)'}" stroke-width="${i === on ? 6 : 3}" stroke-linecap="round"/></g>`).join('')}<path transform="rotate(${dialAngle(on, list.length)})" d="M0-10v-19" stroke="var(--accent)" stroke-width="5" stroke-linecap="round"/></svg></button><span aria-hidden="true">${esc(list[on])}</span></div>`;
const meter = off => { const x = 150 + Math.max(-3, Math.min(3, off)) * 44; return `<svg viewBox="0 0 300 40" role="img" aria-label="${off ? `${stopsTxt(-off)} underexposed` : 'Exposure meter at zero'}"><g stroke="currentColor" stroke-width="2">${[...Array(19)].map((_, i) => `<path d="M${18 + i * 44 / 3} ${i % 3 ? 20 : 14}v${i % 3 ? 5 : 11}"/>`).join('')}</g><g fill="currentColor" font-size="11" text-anchor="middle">${[-3, -2, -1, 0, 1, 2, 3].map(v => `<text x="${150 + v * 44}" y="10">${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}</text>`).join('')}</g><path d="M${x} 28l6 10h-12z" fill="currentColor"/></svg>`; };
const stepper = (label, a, val) => `<div class="step"><span>${label}</span><span><button id="${a}-dn" data-a="${a}" data-v="-1" aria-label="Lower ${label}">${I.minus}</button><output>${val}</output><button id="${a}-up" data-a="${a}" data-v="1" aria-label="Raise ${label}">${I.plus}</button></span></div>`;
const redBtn = () => `<button class="pill" id="red" data-a="red" aria-pressed="${red}">${I.lamp}Red light</button>`;
const topbar = t => `<div class="top pad"><h1>${t}</h1>${redBtn()}</div>`;
const stopsTxt = v => { const r = Math.round(v * 3) / 3, w = Math.floor(r + .01), f = Math.round((r - w) * 3); return `${w || !f ? w : ''}${f ? (w ? ' ' : '') + ['', '⅓', '⅔'][f] : ''} stop${r > 1 ? 's' : ''}`; };
let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1800); }

// ---------- find ----------
function byLight(ev) { return SCENES.filter(s => s.L).map(s => ({ s, d: Math.abs(baseEv(s) - ev) })).sort((a, b) => a.d - b.d || a.s.num - b.s.num).slice(0, 6).map(x => x.s); }
function findBody() {
  if (query.trim()) { const l = search(query); return `<div class="pad">${l.length ? `<p class="small">${l.length} match${l.length > 1 ? 'es' : ''}</p>${rows(l)}` : `<div class="note"><b>Nothing matches “${esc(query)}”</b>Try a simpler word such as night, sport or water, or clear the search and pick a type of photo.</div>`}</div>`; }
  return `<div class="pad"><div class="cats">${TYPES.map(tile).join('')}</div>
<a class="lightlink" href="#light"><span><b>Start from the light instead</b><small>Say how bright it is and see what suits</small></span>${I.next}</a>
${installed || framed || tipGone ? '' : `<div class="note row sp"><span style="flex:1 1 200px"><b>Keep it on your Home Screen</b>It works without a signal there.</span><span class="row"><a class="go" href="#install">Show me how</a><button class="ib" data-a="tipGone" aria-label="Hide this tip">${I.x}</button></span></div>`}</div>`;
}
// The types of photo, most common first: category, typical light for its picture, examples.
const TYPES = [
  ['people', 12.5, 'Faces, groups, flash'], ['land', 13, 'Sunsets, forests, snow'], ['family', 11, 'Kids, babies, dogs'], ['sport', 14.7, 'Football, cycling, surf'],
  ['event', 7, 'Concerts, weddings'], ['wild', 12, 'Birds, safari, zoo'], ['city', 5, 'Streets, neon, skylines'], ['sky', -5, 'Milky Way, Moon, aurora'],
  ['close', 13, 'Flowers, insects'], ['travel', 15.5, 'Streets, landmarks'], ['water', 10, 'Waterfalls, waves'], ['studio', 9, 'Meals, items, homes'],
];
function tile([id, ev, eg]) {
  const name = CATS.find(c => c[0] === id)[1], pic = look.art === 'sky';
  const art = pic ? sky(ev, 't-' + id, true, id, true) : `<svg class="fig" viewBox="176 96 180 180" aria-hidden="true">${red ? SHAPES[id].replace(/#fff|#ffd98a/g, '#a00') : SHAPES[id]}</svg>`;
  return `<a href="#cat-${id}"${pic ? ` class="pic" style="background-color:${tone(ev - 2, .22)};color:${red ? '#ff8078' : '#fff'}"` : ''}>${art}<span><b>${name}</b><small>${eg}</small></span></a>`;
}
// A second way in, for when the light is the starting point.
const viewLight = () => `<div class="top pad"><span class="row" style="flex-wrap:nowrap"><button class="ib" style="background:var(--panel)" data-a="back" aria-label="Back">${I.back}</button><h1 style="font-size:28px">Start from the light</h1></span></div><section class="sky hero" id="hero"></section><div class="pad"><h2>Suits this light</h2><div id="suits"></div></div>`;
function paintHero() {
  const h = $('#hero'); if (!h) return;
  if (dial == null) { const t = new Date().getHours(); dial = t >= 9 && t < 16 ? 14 : t >= 7 && t < 18 ? 12 : t >= 6 && t < 20 ? 9 : 6; }
  if (!$('#dial')) h.innerHTML = `<span id="art" style="display:contents"></span><div class="hd pad"><h2>How bright is it?</h2><span class="ev" id="ev"></span></div><div class="ft pad"><p id="dn"></p><input type="range" id="dial" min="-6" max="16" step="0.5" value="${dial}" aria-label="Light level"><div class="ends"><span>Starlight</span><span>Snow in sun</span></div></div>`;
  const isSky = look.art === 'sky', evTxt = String(dial).replace('-', '−');
  if (isSky) { h.style.setProperty('--si', inkOn(dial - 1)); h.style.background = tone(dial - 2, .3); h.style.setProperty('--gi', red ? '#ff8078' : '#fff'); h.style.setProperty('--trk', red ? '#700' : '#ffffff8c'); }
  $('#ev').textContent = `EV ${evTxt}`;
  $('#art').innerHTML = art(dial, 'g1'); $('#dn').textContent = look.id === 'plate' || look.id === 'poster' ? dialName(dial) : `${dialName(dial)} (EV ${evTxt})`; $('#dial').setAttribute('aria-valuetext', dialName(dial));
  $('#suits').innerHTML = rows(byLight(dial));
}
// ---------- look, camera and lens choosers ----------
const CUT = { ff: 'Full frame', apsc: 'APS-C', canon: 'APS-C', mft: 'Micro Four Thirds', one: '1-inch' };
const camName = () => cameraOf(gear)?.id;
const camShort = c => c && c.name.replace(/^EOS |^Lumix |^OM-D /, '').replace(/,.*| \(.*/, '').replace('Mark ', ''), lensShort = l => l && `${l.min}${l.max > l.min ? '-' + l.max : 'mm'} f/${l.wide}`;
const setup = () => `<nav class="setup" aria-label="Look, camera and lens">${[['look', 'Look', look.name], ['cam', 'Camera', camShort(cameraOf(gear)) || 'Choose'], ['lens', 'Lens', lensShort(lensOf(gear)) || 'Choose']].map(([k, n, v]) => `<button id="set-${k}" data-a="open" data-v="${k}" aria-haspopup="dialog"><small>${n}</small><b>${esc(v)}</b></button>`).join('')}</nav>`;
let picking = null, pickQ = '';
const lensSub = l => `${l.min === l.max ? 'Prime' : 'Zoom'}${l.macro ? ', macro' : ''}${l.stab ? ', stabilised' : ''}${l.small && !cameraOf(gear) ? ', smaller sensors' : ''}`;
function pickList() {
  const cam = cameraOf(gear); if (picking === 'lens' && cam?.lens) return `<p class="none"><b>${esc(cam.lens.name)}</b><br>The ${esc(cam.id)} has a fixed lens, and settings already use it.</p>`;
  const isCam = picking === 'cam', on = isCam ? gear.cam : gear.lens, groups = new Map();
  const put = (g, x) => groups.has(g) ? groups.get(g).push(x) : groups.set(g, [x]);
  if (isCam) findKit(CAMERAS, pickQ).forEach(c => put(c.maker, c));
  else for (const want of [1, 2]) findKit(LENSES, pickQ).filter(l => fits(cam, l) === want).forEach(l => put(l.maker + (want === 2 ? ', with an adapter' : ''), l));
  const item = (id, name, sub) => `<li><button data-a="pick" data-v="${esc(id)}" aria-pressed="${id === (on || '')}"><span><b>${esc(name)}</b><small>${sub}</small></span>${id === (on || '') ? I.tick : ''}</button></li>`;
  const none = `<ul>${isCam ? item('', 'Not listed', 'Enter the sensor and limits yourself in Gear') : item('', 'No particular lens', 'Use the widest apertures set in Gear')}</ul>`;
  const found = [...groups].map(([g, l]) => `<h3>${esc(g)}</h3><ul>${l.map(x => item(x.id, x.name, isCam ? `${CUT[x.sensor]}, ${x.mp} MP${x.lens ? ', built-in lens' : ''}` : lensSub(x))).join('')}</ul>`).join('');
  return found ? (pickQ ? '' : none) + found : `<p class="none">No ${isCam ? 'camera' : 'lens'} here matches that.</p>${none}`;
}
function paintPick() {
  const cam = cameraOf(gear), t = { look: 'Look', cam: 'Camera', lens: 'Lens' }[picking];
  $('#pick').innerHTML = `<div class="ph"><h2 id="pickT" tabindex="-1" autofocus>${t}</h2><button class="ib" data-a="shut" aria-label="Close">${I.x}</button></div>${picking === 'look' || (picking === 'lens' && cam?.lens) ? '' : `<div class="find">${I.find}<input id="pq" type="search" placeholder="${picking === 'cam' ? 'a7 IV, R6, X-T5' : '24-70, 50 1.8, macro'}" aria-label="Search ${t.toLowerCase()}s" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search"></div>${picking === 'lens' && cam ? `<p class="small">Lenses that fit the ${esc(cam.id)}</p>` : ''}`}<div class="pl" id="pl">${picking === 'look' ? picker('p') : pickList()}</div>`;
}

function viewFind() {
  return `${topbar('Fieldstop')}<div class="pad">${setup()}<h2 class="ask">What are you photographing?</h2><div class="find">${I.find}<input id="q" type="search" placeholder="Sunset, concert, kids running" aria-label="Search situations" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" value="${esc(query)}"><button data-a="clear" id="clear" aria-label="Clear search" ${query ? '' : 'hidden'}>${I.x}</button></div></div><div id="body">${findBody()}</div>`;
}

// ---------- scene card ----------
const MODE = r => ({
  A: ['A', 'Av on Canon', `Set the aperture and ISO. The camera should land near ${fmtShutter(r.t)}.`],
  S: ['S', 'Tv on Canon', 'Set the shutter and ISO. The camera picks the aperture.'],
  M: ['M', '', 'Set all three yourself, take a test shot, then adjust ISO.'],
});
function modeText(s, r) {
  if (/flash/i.test(s.mode)) return `<b>Mode ${s.mode}.</b> Flash power sets the exposure of your subject.`;
  if (/Auto ISO/.test(s.mode)) { const m = s.mode[0]; const what = m === 'S' ? 'Set the shutter speed' : m === 'A' ? 'Set the aperture and a minimum shutter speed' : 'Set aperture and shutter'; return `<b>Mode ${s.mode}${m === 'S' ? ' (Tv on Canon)' : m === 'A' ? ' (Av on Canon)' : ''}.</b> ${what}. ISO should land near ${r.iso}.`; }
  if (/Bulb/.test(s.mode)) return `<b>Mode ${s.mode}.</b> Set all three, or hold the shutter open with a remote.`;
  if (r.nd || st.n) return `<b>Mode M.</b> Set all three yourself.`;
  const m = MODE(r)[s.mode]; return `<b>Mode ${m[0]}${m[1] ? ` (${m[1]})` : ''}.</b> ${m[2]}`;
}
function cardOut() {
  const s = cur, r = run(s, st), sh = r.tLabel || fmtShutter(r.t), notes = [];
  if (r.nd) notes.push(['Too bright for these settings', `Fit an ND filter of about ${stopsTxt(r.nd)}${r.nd > 1.5 ? ` (ND${[2, 4, 8, 16, 32, 64, 128, 256, 500, 1000][Math.min(9, Math.max(0, Math.round(r.nd) - 1))]})` : ', or a polariser'}, or use a faster shutter.`]);
  if (r.under) notes.push([`${stopsTxt(r.under)} too dark`, `Your lens and ISO limit cannot fully expose this. ${s.k === 'f' ? 'Use a brighter lens, raise your ISO limit, or accept a slower shutter.' : st.tripod ? 'Raise your ISO limit or brighten later in RAW.' : 'Use a tripod, a brighter lens, or a higher ISO limit.'}`]);
  if (r.notes.includes('tripod')) notes.push(['Too slow to hold by hand', 'Use a tripod or rest the camera on something solid.']);
  if (r.limit === 'hand' && s.k === 'f') notes.push(['Shutter raised for camera shake', 'This focal length needs a faster speed than the subject does.']);
  if (s.L && r.t < 1 / 60 && (s.cat === 'event' || s.cat === 'sport') && s.L[st.li][1] <= 10) notes.push(['Watch for banding under LED lights', `Turn on anti-flicker, or try 1/${gear.mains * 2} or 1/${gear.mains} if the action allows.`, 1]);
  const L = lensOf(gear);
  if (L && s.k !== 'x') {
    const want = Math.round(s.eq / crop()), top = L.max * crop(), low = L.min * crop();
    if (top < s.eq * .8) notes.push([`Your lens stops at ${L.max} mm`, `This usually suits about ${want} mm. Move closer or crop afterwards.`, 1]);
    if (low > s.eq * 1.25) notes.push([`Your lens starts at ${L.min} mm`, `This usually suits about ${want} mm. Step back, or take several frames and join them.`, 1]);
  }
  if (L && s.l === 'm' && !L.macro) notes.push(['This is not a macro lens', 'It may not focus close enough. Check its closest focusing distance, or add an extension tube.', 1]);
  const spName = s.k === 'f' ? 'Subject' : 'Movement';
  const why = { light: 'The light sets the shutter at base ISO.', hand: `The shutter is held at ${sh} so your hands do not blur it at ${mm(st.eq)}.`, subject: `The shutter is held at ${sh} to keep the subject sharp.`, stars: `Longer than ${sh} and stars become short lines on your sensor.`, blur: `The shutter is chosen for the look of the blur.`, camera: 'The shutter stops at 30 s, the longest most cameras time themselves.', burst: 'Aperture and ISO set brightness here, because the light is a brief burst.' }[r.limit];
  const eqs = s.k === 'x' || r.nd || s.k === 's' ? [] : equivalents(r, gear, gearFor(gear, s, st.eq)[s.l]);
  return `<dl class="big pad"><div><dt>Aperture</dt><dd>${fmtAperture(r.n)}</dd></div><div><dt>Shutter</dt><dd${r.tLabel ? ' class="l"' : ''}>${sh}</dd></div><div><dt>ISO</dt><dd>${r.iso}</dd></div></dl>
${look.id === 'plate' && (s.L || s.sp) ? `<div class="dials pad">${s.L ? dialCtl('Light', 'li', s.L.map(l => l[0]), st.li) : ''}${s.sp ? dialCtl(spName, 'sp', s.sp.map(l => l[0]), st.sp) : ''}</div>` : ''}<div class="pad"><div class="meter">${meter(-r.under)}</div><p class="mode">${modeText(s, r)}</p>${notes.map(n => `<div class="note${n[2] ? '' : ' w'}"><b>${n[0]}</b>${n[1]}</div>`).join('')}</div>`
    + `<template id="more"><p>${why}</p>${eqs.length > 1 ? `<p style="margin:10px 0 8px">These give the same brightness. Left has less depth in focus, right has more.</p><div class="eq">${eqs.map(e => `<div${e.here ? ' class="on"' : ''}>${fmtAperture(e.n)}<br>${fmtShutter(e.t)}</div>`).join('')}</div>` : ''}</template>`;
}
function paintCard() {
  $('#out').innerHTML = cardOut(); $('#why').innerHTML = $('#more').innerHTML;
  const ev = cur.L ? cur.L[st.li][1] + st.off : baseEv(cur), h = $('#art2'); h.innerHTML = art(ev, 'g2', true, cur.cat); if (look.art === 'sky') h.parentElement.style.setProperty('--si', red ? '#ff8078' : '#fff');
  const f = $('#fineV'); if (f) f.textContent = st.off ? `${st.off > 0 ? '+' : '−'}${stopsTxt(Math.abs(st.off))} ${st.off > 0 ? 'brighter' : 'darker'}` : 'As labelled';
  $('#reset').hidden = JSON.stringify(st) === JSON.stringify(fresh(cur));
}
function viewCard(s) {
  if (cur !== s) { cur = s; st = fresh(s); }
  const spName = s.k === 'f' ? 'Subject' : 'Movement';
  const r = run(s, st), next = SCENES.filter(x => x.cat === s.cat), nx = next[(next.indexOf(s) + 1) % next.length];
  return `<article class="card"><header class="sky"><span id="art2" style="display:contents"></span><div class="hd pad"><button class="ib" data-a="back" aria-label="Back">${I.back}</button><span class="row"><button class="ib" data-a="share" aria-label="Share these settings">${I.share}</button>${starBtn(s, 'ib')}</span></div><div class="pad"><h1>${esc(s.name)}</h1></div></header>
<div id="out"></div><div class="pad">${s.warn ? `<div class="note w"><b>Safety</b>${esc(s.warn)}</div>` : ''}
${s.L ? `<div class="ctl">${look.id === 'plate' ? '' : `<p>Light</p>${chips('li', s.L.map(l => l[0]), st.li)}`}<div class="row sp" style="margin-top:10px"><span>Fine tune</span><span class="small" id="fineV"></span></div><input type="range" id="fine" min="-3" max="3" step="0.33333" value="${st.off}" aria-label="Fine tune light in stops"></div>` : ''}
${s.sp && look.id !== 'plate' ? `<div class="ctl"><p>${spName}</p>${chips('sp', s.sp.map(l => l[0]), st.sp)}</div>` : ''}
${s.k === 'x' || s.pan ? '' : `<div class="ctl"><p>Support</p>${chips('tr', ['Handheld', 'Tripod'], +st.tripod)}</div>`}
<div class="ctl">${stepper('Aperture', 'ap', fmtAperture(r.n))}${s.k === 'x' ? '' : stepper(`Focal length${gear.sensor === 'ff' || lensOf(gear) ? '' : ' (full-frame equivalent)'}`, 'fo', mm(st.eq))}</div>
<button class="pill" id="reset" data-a="reset" style="margin-top:12px" hidden>Reset to starting point</button>
<h2>How to shoot it</h2><ol class="how">${s.st.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
<div class="note"><b>Tip</b>${esc(s.tip)}</div><div class="note"><b>Common mistake</b>${esc(s.no)}</div>
<h2>Other settings</h2><dl class="kv"><dt>Focus</dt><dd>${esc(s.af)}</dd><dt>White balance</dt><dd>${esc(s.wb)}</dd><dt>Drive</dt><dd>${esc(s.drive)}</dd>${s.c && s.c !== '0' ? `<dt>Compensation</dt><dd>${s.c} stop${/2|to/.test(s.c) ? 's' : ''} when the camera meters for you</dd>` : ''}</dl>
<h2>Why these numbers</h2><div id="why"></div><p class="small" style="margin-top:12px">A starting point. Check the histogram and adjust.</p>
<a class="go" style="margin-top:20px;width:100%" href="#${nx.id}">Next: ${esc(nx.name)}</a></div></article>`;
}

// ---------- tools ----------
const opt = (list, v, f) => list.map(x => `<option value="${x}" ${Math.abs(x - v) < 1e-9 ? 'selected' : ''}>${f(x)}</option>`).join('');
const sel = (label, id, list, v, f) => `<label class="fld"><span>${label}</span><select id="${id}" data-t="${id.slice(2)}">${opt(list, v, f)}</select></label>`;
const num = (label, id, v, unit) => `<label class="fld"><span>${label} (${unit})</span><input id="${id}" data-t="${id.slice(2)}" type="number" inputmode="decimal" min="0.1" step="any" value="${v}"></label>`;
const NDS = [[1, 'ND2, 1 stop'], [2, 'ND4, 2 stops'], [3, 'ND8, 3 stops'], [4, 'ND16, 4 stops'], [6, 'ND64, 6 stops'], [8, 'ND256, 8 stops'], [10, 'ND1000, 10 stops'], [13, '10 + 3 stops'], [15, '15 stops'], [16, '10 + 6 stops']];
const crop = () => SENSORS[gear.sensor].crop;
const dist = m => m === Infinity ? 'infinity' : gear.units === 'ft' ? `${(m / .3048).toFixed(m < 3 ? 1 : 0)} ft` : m < 1 ? `${(m * 100).toFixed(m < .1 ? 1 : 0)} cm` : `${m.toFixed(m < 10 ? 1 : 0)} m`;
const ndTime = () => T.base * 2 ** T.stops;
const clock = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function toolRes() {
  if (tool === 'stars') { const a = npf(T.focal, T.n, pixelPitch(gear)), b = rule500(T.focal, crop()); return `<p>Sharp stars, up to</p><strong>${fmtShutter(a)}</strong><p>The older 500 rule allows ${fmtShutter(b)}, which often shows short trails on modern sensors.</p>`; }
  if (tool === 'nd') { const t = ndTime(); return `<p>With the filter on</p><strong id="ndT">${timer ? clock((timer.end - Date.now()) / 1000) : fmtShutter(t)}</strong><p>${t > 30 ? 'Longer than 30 s, so use Bulb mode and a remote.' : 'Your camera can time this itself.'}</p>${t >= 2 && t < 7200 ? `<p style="margin-top:12px"><button class="go" data-a="timer" id="timer">${timer ? 'Stop timer' : 'Start timer'}</button></p>` : ''}`; }
  if (tool === 'dof') { const m = gear.units === 'ft' ? T.dist * .3048 : T.dist; if (m * 1000 <= T.df * 1.01) return '<p>Set a distance longer than the lens.</p>'; const d = depthOfField(T.df, T.dn, m, crop()); return `<p>In focus</p><strong>${dist(d.near)} to ${dist(d.far)}</strong><p>${d.far === Infinity ? 'Everything beyond the near point is acceptably sharp.' : `Depth of ${dist(d.far - d.near)}.`}</p><p>Focus at ${dist(d.hyper)} (the hyperfocal distance) for sharpness from ${dist(d.hyper / 2)} to infinity.</p>`; }
  const ev = evOf(T.en, T.et, T.ei), t = T.tn ** 2 / 2 ** ev / (T.ti / 100); return `<p>Matching shutter speed</p><strong>${t < 1 / 8000 * .9 ? `1/${Math.round(1 / t)}` : fmtShutter(nearestShutter(t))}</strong><p>${t < 1 / 8000 * .9 ? 'Faster than most cameras allow. Lower the ISO, close the aperture or fit an ND filter.' : t > 30.5 ? 'Longer than 30 s, so use Bulb mode.' : `The light is EV ${Math.round(ev * 10) / 10}, about “${dialName(Math.min(16, ev))}”.`}</p>`;
}
function viewTools() {
  const tabs = [['stars', 'Stars'], ['nd', 'ND filter'], ['dof', 'Depth of field'], ['exp', 'Exposure']];
  const F = {
    stars: () => `<p>The longest shutter before stars turn into lines.</p>${num('Lens focal length', 't-focal', T.focal, 'mm')}${sel('Aperture', 't-n', APERTURES, T.n, fmtAperture)}`,
    nd: () => `<p>Meter without the filter, then find the new time.</p>${sel('Shutter without filter', 't-base', SHUTTERS, T.base, fmtShutter)}<label class="fld"><span>Filter</span><select id="t-stops" data-t="stops">${NDS.map(([v, l]) => `<option value="${v}" ${v === T.stops ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`,
    dof: () => `<p>How much will look sharp, front to back.</p>${num('Lens focal length', 't-df', T.df, 'mm')}${sel('Aperture', 't-dn', APERTURES, T.dn, fmtAperture)}${num('Distance to subject', 't-dist', T.dist, gear.units)}`,
    exp: () => `<p>Change aperture or ISO and keep the same brightness.</p><h2>Settings that work now</h2>${sel('Aperture', 't-en', APERTURES, T.en, fmtAperture)}${sel('Shutter', 't-et', SHUTTERS, T.et, fmtShutter)}${sel('ISO', 't-ei', ISOS, T.ei, String)}<h2>What you want instead</h2>${sel('Aperture', 't-tn', APERTURES, T.tn, fmtAperture)}${sel('ISO', 't-ti', ISOS, T.ti, String)}`,
  };
  if (!F[tool]) tool = 'stars';
  return `${topbar('Tools')}<div class="pad"><div class="chips" style="margin-bottom:18px">${tabs.map(([id, n]) => `<button class="pill" id="tool-${id}" data-a="tool" data-v="${id}" aria-pressed="${id === tool}">${n}</button>`).join('')}</div>${F[tool]()}<div class="res" id="res" aria-live="polite">${toolRes()}</div><p class="small" style="margin-top:12px">Using ${esc(camName() || SENSORS[gear.sensor].name)}, ${gear.mp} MP. <a href="#gear">Change</a></p></div>`;
}
function tick() {
  if (!timer) return; const left = (timer.end - Date.now()) / 1000, e = $('#ndT');
  if (left <= 0) { stopTimer(); toast('Time is up. Close the shutter.'); beep(); if (location.hash === '#tools' && tool === 'nd') $('#res').innerHTML = toolRes(); return; }
  if (e) e.textContent = clock(left);
}
let audio; const beep = () => { try { [0, .35, .7].forEach(d => { const o = audio.createOscillator(), g = audio.createGain(); g.gain.value = .25; o.frequency.value = 880; o.connect(g).connect(audio.destination); o.start(audio.currentTime + d); o.stop(audio.currentTime + d + .2); }); } catch { /* no audio */ } };
function stopTimer() { if (timer) { clearInterval(timer.id); timer.lock?.release?.().catch(() => {}); timer = null; } }
function startTimer() {
  try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* no audio */ }
  const t = timer = { end: Date.now() + ndTime() * 1000, id: setInterval(tick, 200) };
  navigator.wakeLock?.request('screen').then(l => { if (timer === t) t.lock = l; else l.release(); }).catch(() => {});
}

// ---------- looks ----------
const MINI = {
  big: '<path fill="#fff" d="M0 0h120v80H0z"/><path fill="#f7a765" d="M0 0h120v22H0z"/><path fill="#8a4a3a" d="M0 16q30-14 60-2t60-4v16H0z"/><g fill="#1b1620" font-size="27" font-weight="700" letter-spacing="-1"><text x="112" y="50" text-anchor="end">f/11</text><text x="112" y="75" text-anchor="end">1/30</text></g>',
  sky: '<path fill="#fff" d="M0 0h120v80H0z"/><path fill="#e2685c" d="M0 0h120v46H0z"/><circle cx="86" cy="22" r="9" fill="#ffe9b0"/><path fill="#8a4a3a" d="M0 30q30-18 60 0t60-4v22H0z"/><g fill="#1b1620" font-size="14" font-weight="700"><text x="8" y="68">f/11</text><text x="46" y="68">1/30</text><text x="88" y="68">100</text></g>',
  plate: '<path fill="#2b2d2e" d="M0 0h120v80H0z"/><rect x="8" y="8" width="104" height="36" rx="4" fill="#b9c4a7"/><text x="15" y="36" font-size="27" font-weight="700" font-family="monospace" fill="#1d2419">1/30</text><g fill="#151718" stroke="#777b7c"><circle cx="38" cy="64" r="13"/><circle cx="82" cy="64" r="13"/></g><path d="M38 64l6-7M82 64v-9" stroke="#ff8467" stroke-width="3"/>',
  finder: '<path fill="#c95b5f" d="M0 0h120v80H0z"/><path fill="#21141e" d="M0 44q40-16 120 0v36H0z"/><path fill="none" stroke="#8dff9a" stroke-width="2" d="M46 24v-7h7M67 17h7v7M74 41v7h-7M53 48h-7v-7"/><path fill="#0b0d0c" d="M0 58h120v22H0z"/><text x="8" y="74" font-size="13" font-family="monospace" fill="#8dff9a">1/30 f11 100</text>',
  poster: '<path fill="#ffd21f" d="M0 0h120v80H0z"/><g fill="#111" font-size="39" font-weight="800" letter-spacing="-2"><text x="6" y="36">f/11</text><text x="6" y="71">1/30</text></g>',
  trail: '<path fill="#eaf0de" d="M0 0h120v80H0z"/><path fill="#cfdfb8" d="M0 0h120v46H0z"/><g fill="none" stroke="#7d9a63"><ellipse cx="78" cy="18" rx="10" ry="6"/><ellipse cx="76" cy="20" rx="24" ry="14"/><ellipse cx="72" cy="22" rx="42" ry="22"/></g><path d="M10 40q20-20 40-16t28-8" stroke="#c8402c" stroke-width="2" fill="none" stroke-dasharray="4 3"/><g fill="#1b3527" font-size="14" font-weight="700"><text x="8" y="67">f/11</text><text x="46" y="67">1/30</text><text x="88" y="67">100</text></g>',
  quiet: '<path fill="#f2f2f7" d="M0 0h120v80H0z"/><rect x="8" y="10" width="104" height="60" rx="8" fill="#fff"/><path d="M14 30h98M14 50h98" stroke="#dadae0"/><g fill="#111" font-size="11"><text x="14" y="24">Aperture</text><text x="14" y="44">Shutter</text><text x="14" y="64">ISO</text><g font-weight="700" text-anchor="end"><text x="106" y="24">f/11</text><text x="106" y="44">1/30</text><text x="106" y="64">100</text></g></g>',
};
const picker = (pre = '') => `<div class="looks">${LOOKS.map(l => `<button id="${pre}look-${l.id}" data-a="look" data-v="${l.id}" aria-pressed="${l === look}"><svg viewBox="0 0 120 80" aria-hidden="true">${MINI[l.id]}</svg><b>${l.name}</b><small>${l.note}</small></button>`).join('')}</div>`;

// ---------- gear ----------
function viewGear() {
  const g = (label, k, list, f) => `<label class="fld"><span>${label}</span><select id="g-${k}" data-g="${k}">${list.map(v => `<option value="${v}" ${String(v) === String(gear[k]) ? 'selected' : ''}>${f(v)}</option>`).join('')}</select></label>`;
  const cam = cameraOf(gear), L = lensOf(gear), row = (k, n, v) => `<button class="fld pickrow" id="gear-${k}" data-a="open" data-v="${k}" aria-haspopup="dialog"><span>${n}</span><b>${esc(v || 'Choose')}</b></button>`;
  const wide = [1, 1.2, 1.4, 1.8, 2, 2.8, 3.5, 4, 4.5, 5.6, 6.3, 7.1, 8, 11];
  return `${topbar('Gear')}<div class="pad"><p>Every card and calculator uses these. Saved on this device only.</p>
<h2>Look</h2>${picker()}
<h2>Camera</h2>${row('cam', 'Model', cam?.id)}
${cam ? `<p class="small sum">${CUT[cam.sensor]}, ${cam.mp} MP, 1/${cam.tFast} fastest shutter${cam.tOpen ? ` (1/${cam.tOpen} below f/${cam.openTo})` : ''}${cam.isoMin !== 100 ? `, ISO ${cam.isoMin} lowest` : ''}, ${cam.ibis ? 'stabilised' : 'no stabilisation'} body</p>` : `${g('Sensor', 'sensor', Object.keys(SENSORS), k => SENSORS[k].name)}${g('Megapixels', 'mp', [...new Set([12, 16, 20, 24, 26, 33, 40, 45, 50, 61, 100, gear.mp])].sort((a, b) => a - b), v => v)}${g('Fastest shutter', 'tFast', [...new Set([2000, 4000, 8000, gear.tFast])].sort((a, b) => a - b), v => '1/' + v)}`}
<h2>Lens</h2>${cam?.lens ? `<p>${esc(cam.lens.name)}</p>` : row('lens', 'Model', L?.id)}
${L ? `<p class="small sum">Every card now uses this lens: its focal lengths, its widest aperture${L.stab ? ' and its stabilisation' : ''}.</p>` : `<p class="small sum">Or set the widest aperture for each type of lens you own.</p>${g('Wide, under 35 mm', 'w', wide, fmtAperture)}${g('Everyday, 35 to 105 mm', 'n', wide, fmtAperture)}${g('Telephoto', 't', wide, fmtAperture)}${g('Macro', 'm', wide, fmtAperture)}<p class="small" style="margin-top:10px">Zoom marked f/3.5–5.6? Use the larger number for the long end.</p>`}
<h2>Your limits</h2>${g('Highest ISO you accept', 'isoMax', [1600, 3200, 6400, 12800, 25600], v => v)}${g('Stabilisation', 'stab', [0, 1, 2, 3, 4, 5, 6], v => v ? `${v} stop${v > 1 ? 's' : ''}` : 'None')}
<p class="small" style="margin-top:10px">Choosing a camera or lens sets a cautious stabilisation figure. Raise it if your hands are steady.</p>
<h2>Region</h2>${g('Distances', 'units', ['m', 'ft'], v => v === 'm' ? 'Metres' : 'Feet')}${g('Mains power', 'mains', [50, 60], v => v === 50 ? '50 Hz (Europe, most of world)' : '60 Hz (Americas)')}
<button class="pill" data-a="gearReset" id="gearReset" style="margin-top:16px">Restore defaults</button>
${installed ? '' : `<h2>Put it on your Home Screen</h2><p>It opens full screen, like an app, and works without a signal.</p><a class="go" href="#install" style="margin-top:12px">Show me how</a>`}
<h2>Where the numbers come from</h2><div class="small"><p>Aperture, shutter and ISO are calculated from the standard exposure equation, using a light level for each situation. Then the app applies limits for camera shake, subject movement, star trailing and diffraction.</p><ul>
<li>Outdoor, city, Moon and stage light: <a href="https://en.wikipedia.org/wiki/Exposure_value">exposure value tables based on ANSI PH2.7</a></li>
<li>Solar eclipse: <a href="https://eclipse.gsfc.nasa.gov/SEpubs/20060329/tables/table_23.html">NASA eclipse exposure guide, F. Espenak</a></li>
<li>Star sharpness: <a href="https://www.lightstalking.com/npf-rule/">simplified NPF rule</a></li>
<li>Aurora: <a href="https://www.asc-csa.gc.ca/eng/astronomy/northern-lights/photographing-aurora.asp">Canadian Space Agency</a></li>
<li>Fireworks: <a href="https://www.usa.canon.com/learning/training-articles/training-articles-list/photographing-fireworks">Canon USA</a></li>
<li>Birds: <a href="https://nwf.org/Magazines/National-Wildlife/2021/Dec-Jan/PhotoZone/Bird-Photography">National Wildlife Federation</a></li>
<li>Panning and motor sport: <a href="https://www.creativebloq.com/creativity/how-choose-right-shutter-speed-sport-photography-71621219">Creative Bloq</a></li>
<li>Artificial light flicker: <a href="https://www.sony.ca/en/electronics/support/e-mount-body-ilce-7-series/ilce-7sm3/articles/00122281">Sony</a></li>
<li>Storm safety: <a href="https://www.weather.gov/safety/lightning-tips">US National Weather Service</a></li></ul>
<p>Light levels for window light, woodland, fog, churches, fish tanks and underwater are working estimates, because published tables do not cover them. Real light varies by a stop or more, so treat every result as a first test shot.</p></div></div>`;
}

// ---------- install guide ----------
function viewInstall() {
  const k = { menu: icon('<path d="M5 8h14M5 12h14M5 16h9"/>'), more: icon('<path d="m6 9.500 6 6 6-6"/>'), add: icon('<rect x="4" y="4" width="16" height="16" rx="4.500"/><path d="M12 8.500v7M8.500 12h7"/>') };
  const step = (i, t, d) => `<li><b>${t}</b>${i ? ` <span class="key">${i}</span>` : ''}<br><span class="small">${d}</span></li>`;
  const phone = `<h2>iPhone and iPad</h2><ol class="how inst">
${step('', 'Open this page in Safari', 'If you followed a link inside another app, open it in Safari first.')}
${step(k.menu, 'Tap the page menu', 'It is beside the web address. If you can already see the Share button, skip this step.')}
${step(I.share, 'Tap Share', 'A square with an arrow pointing up.')}
${step(k.more, 'Tap View More', 'On older versions of iOS, scroll down the list instead.')}
${step(k.add, 'Tap Add to Home Screen', 'If it is missing, tap Edit Actions at the bottom and add it.')}
${step('', 'Leave Open as Web App on, then tap Add', 'The Fieldstop icon appears on your Home Screen.')}
</ol><div class="note"><b>Before you lose signal</b>Open Fieldstop once from the new icon while you are online. After that it works offline.</div>
<p class="small" style="margin-top:12px">The Home Screen app keeps its own gear, look and saved cards, so set them there.</p>`;
  const other = `<h2>Android</h2><p>In Chrome, tap the three dots, then Add to Home screen or Install app.</p><h2>Computer</h2><p>In Chrome or Edge, use the install button in the address bar. In Safari on a Mac, choose File, then Add to Dock.</p>`;
  return `<div class="top pad"><span class="row" style="flex-wrap:nowrap"><button class="ib" style="background:var(--panel)" data-a="back" aria-label="Back">${I.back}</button><h1 style="font-size:28px">Add to Home Screen</h1></span></div><div class="pad">${installed ? '<div class="note"><b>Already done</b>You are using the Home Screen app.</div>' : ''}${framed ? '<div class="note"><b>This is a preview</b>These steps work on the app’s own web address, not inside this preview.</div>' : ''}${ios || !/Android/.test(navigator.userAgent) ? phone + other : other + phone}</div>`;
}

// ---------- routing ----------
const scrolls = {}; let route = null, internal = 0;
function tabsBar(on) { $('#tabs').innerHTML = [['find', '#find', 'Find', I.find], ['saved', '#saved', 'Saved', I.star], ['tools', '#tools', 'Tools', I.tools], ['gear', '#gear', 'Gear', I.gear]].map(([k, h, n, i]) => `<a href="${h}" ${k === on ? 'aria-current="page"' : ''}>${i}${n}</a>`).join(''); }
function render(keep) {
  const h = decodeURIComponent(location.hash.slice(1)) || 'find', v = $('#view'), focus = keep && document.activeElement?.id;
  if (!keep) { route = h; }
  let tab = 'find', title = 'Fieldstop camera settings';
  if (byId[h]) { v.innerHTML = viewCard(byId[h]); paintCard(); title = byId[h].name + ' settings'; }
  else if (h === 'saved') { tab = h; v.innerHTML = `${topbar('Saved')}<div class="pad">${saved.length ? rows(saved.map(id => byId[id])) : `<div class="note"><b>No saved cards yet</b>Tap the star on any situation to keep it here for your next shoot.</div>`}</div>`; }
  else if (h === 'tools') { tab = h; v.innerHTML = viewTools(); }
  else if (h === 'gear') { tab = h; v.innerHTML = viewGear(); }
  else if (h === 'light') { v.innerHTML = viewLight(); paintHero(); title = 'Start from the light'; }
  else if (h === 'install') { tab = 'gear'; v.innerHTML = viewInstall(); title = 'Add Fieldstop to your Home Screen'; }
  else if (h.startsWith('cat-') && CATS.some(c => 'cat-' + c[0] === h)) { const c = CATS.find(c => 'cat-' + c[0] === h); v.innerHTML = `<div class="top pad"><span class="row" style="flex-wrap:nowrap"><button class="ib" style="background:var(--panel)" data-a="back" aria-label="Back">${I.back}</button><h1 style="font-size:28px">${c[1]}</h1></span></div><div class="pad">${rows(SCENES.filter(s => s.cat === c[0]))}</div>`; }
  else v.innerHTML = viewFind();
  document.title = title; tabsBar(tab);
  if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
  if (!keep) { scrollTo(0, scrolls[h] || 0); }
}
let goingBack = false, lastY = 0; addEventListener('scroll', () => { lastY = scrollY; if (route) scrolls[route] = lastY; }, { passive: true });
addEventListener('hashchange', () => { internal++; const h = location.hash.slice(1); if (byId[h] || h === 'light' || h.startsWith('cat-')) { if (!goingBack) scrolls[h] = 0; } goingBack = false; render(); });

function setLook() {
  root.dataset.look = look.id; root.toggleAttribute('data-red', red);
  const bg = getComputedStyle(document.body).backgroundColor; document.querySelectorAll('meta[name=theme-color]').forEach(m => { m.content = bg; });
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => setLook());
const ACT = {
  tipGone() { tipGone = true; save('tipGone', true); render(true); },
  look(id, el) { look = LOOKS.find(l => l.id === id); save('look', id); setLook(); if (el.closest('#pick')) ACT.shut(); render(true); },
  open(k) { picking = k; pickQ = ''; paintPick(); const d = $('#pick'); d.showModal(); document.documentElement.classList.add('picking'); d.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'center' }); },
  shut() { $('#pick').close(); },
  pick(id) {
    const was = gear.lens; gear = picking === 'cam' ? pickCamera(gear, id) : pickLens(gear, id); save('gear', gear); cur = null; ACT.shut(); render(true);
    toast(picking === 'cam' && was && !gear.lens ? 'Camera set. Your lens does not fit it, so choose another.' : id ? 'Settings now match your gear' : 'Saved');
  },
  dial(a, el, e) { // e.detail is 0 for keyboard and screen reader activation
    const n = (a === 'li' ? cur.L : cur.sp).length, b = el.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2;
    let i = ((a === 'li' ? st.li : st.sp) + 1) % n;
    if (e.detail && Math.hypot(x, y) > b.width * .27) { const t = Math.atan2(x, -y) * 180 / Math.PI; i = [...Array(n).keys()].reduce((p, q) => Math.abs(dialAngle(q, n) - t) < Math.abs(dialAngle(p, n) - t) ? q : p); }
    ACT[a](i);
  },
  fav(id, el) { const on = saved.includes(id); saved = on ? saved.filter(x => x !== id) : [id, ...saved]; save('saved', saved); if (location.hash === '#saved') return render(true); el.setAttribute('aria-pressed', !on); toast(on ? 'Removed from saved' : 'Saved'); },
  red() { red = !red; save('red', red); setLook(); render(true); },
  clear() { query = ''; $('#q').value = ''; $('#clear').hidden = true; $('#body').innerHTML = findBody(); $('#q').focus(); },
  back() { goingBack = true; if (internal) history.back(); else location.hash = '#find'; },
  li(v) { st.li = +v; st.off = 0; render(true); }, sp(v) { st.sp = +v; render(true); }, tr(v) { st.tripod = v === '1'; render(true); },
  ap(v) { const r = run(cur, st), i = APERTURES.indexOf(nearestAperture(r.n)) + +v, w = gearFor(gear, cur, st.eq)[cur.l]; const n = APERTURES[i]; if (!n || n < w - .01) return toast(`Your lens opens to ${fmtAperture(nearestAperture(w))} here.`); st.n = n; render(true); },
  fo(v) {
    const L = lensOf(gear), c = crop(), F = [12, 14, 16, 18, 20, 24, 28, 35, 50, 70, 85, 100, 135, 150, 200, 300, 400, 500, 600, 800];
    const marks = L ? [L.min, ...F.filter(f => f > L.min && f < L.max), ...(L.max > L.min ? [L.max] : [])].map(f => f * c) : F;
    const to = +v > 0 ? marks.find(f => f > st.eq + .05) : marks.filter(f => f < st.eq - .05).pop();
    if (to) { st.eq = to; render(true); } else if (L) toast(L.min === L.max ? `This lens is fixed at ${L.min} mm` : `This lens covers ${L.min} to ${L.max} mm`);
  },
  reset() { st = fresh(cur); render(true); },
  async share() { const r = run(cur, st), text = `${cur.name}: ${fmtAperture(r.n)}, ${r.tLabel || fmtShutter(r.t)}, ISO ${r.iso}${r.nd ? `, ND ${stopsTxt(r.nd)}` : ''}`; try { if (navigator.share && window.self === window.top) await navigator.share({ title: cur.name, text, url: location.href }); else { await navigator.clipboard.writeText(text); toast('Settings copied'); } } catch (e) { if (e.name !== 'AbortError') toast('Could not share from here'); } },
  tool(v) { tool = v; save('tool', v); render(true); },
  timer() { timer ? stopTimer() : startTimer(); $('#res').innerHTML = toolRes(); },
  gearReset() { gear = { ...DEFAULT_GEAR }; save('gear', gear); cur = null; render(true); toast('Defaults restored'); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) ACT[b.dataset.a](b.dataset.v, b, e); });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { query = t.value; $('#clear').hidden = !query; $('#body').innerHTML = findBody(); }
  else if (t.id === 'pq') { pickQ = t.value; $('#pl').innerHTML = pickList(); $('#pl').scrollTop = 0; }
  else if (t.id === 'dial') { dial = +t.value; paintHero(); }
  else if (t.id === 'fine') { st.off = Math.round(t.value * 3) / 3; paintCard(); const r = run(cur, st); $('#ap-dn').nextElementSibling.textContent = fmtAperture(r.n); }
  else if (t.dataset.g) { const k = t.dataset.g; gear[k] = k === 'sensor' || k === 'units' ? t.value : +t.value; if (k === 'sensor') cur = null; save('gear', gear); toast('Saved'); }
  else if (t.dataset.t) { const v = +t.value; if (!(v > 0)) { $('#res').innerHTML = '<p>Enter a number above zero.</p>'; return; } T[t.dataset.t] = v; save('tools', T); stopTimer(); $('#res').innerHTML = toolRes(); }
});
document.addEventListener('keydown', e => { if (/^p?q$/.test(e.target.id) && e.key === 'Enter') e.target.blur(); });

$('#pick').addEventListener('close', () => document.documentElement.classList.remove('picking'));
$('#pick').addEventListener('click', e => { if (e.target.id === 'pick') ACT.shut(); }); // tap outside
// Keep the end of a list reachable above the on-screen keyboard.
window.visualViewport?.addEventListener('resize', () => root.style.setProperty('--kb', Math.max(0, Math.round(innerHeight - visualViewport.height)) + 'px'));

setLook(); render();
if ('serviceWorker' in navigator && window.self === window.top && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
