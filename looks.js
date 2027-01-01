// The looks a person can choose. Palettes and layout rules live in looks.css under [data-look].
// art: which picture sits behind headers ('sky', 'map' or none)
export const LOOKS = [
  { id: 'big', name: 'Big sky', note: 'Huge numbers, changing sky', art: 'sky' },
  { id: 'sky', name: 'Living sky', note: 'More picture, smaller numbers', art: 'sky' },
  { id: 'plate', name: 'Top plate', note: 'Camera display and dials' },
  { id: 'finder', name: 'Viewfinder', note: 'Framed scene, green readout', art: 'sky' },
  { id: 'poster', name: 'Bold poster', note: 'Largest numbers, for bright sun' },
  { id: 'trail', name: 'Trail map', note: 'Contours and greens', art: 'map' },
  { id: 'quiet', name: 'Quiet', note: 'Plain, like iPhone settings' },
];

// One dark shape per category for the viewfinder, in a 400 × 300 frame.
const fig = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><circle cx="0" cy="-42" r="6.500"/><path d="M-9-31q9-7 18 0l2 22-3 9h-16l-3-9z"/><path d="M-7-2h6v24h-5zM1-2h6l-1 24H1z"/></g>`;
export const SHAPES = {
  land: '<path d="M238 270l26-82 26 82zM284 270l18-56 18 56z"/>',
  sky: '<path d="M214 268l54-64 54 64z"/><path d="M256 268l12-36 12 36z" fill="#ffd98a"/>',
  city: '<path d="M206 270V190h28v-26h30v40h18v-70h32v52h26v84z"/><path fill="#ffd98a" d="M214 200h5v7h-5zM224 214h5v7h-5zM242 176h5v7h-5zM252 196h5v7h-5zM290 146h5v7h-5zM301 164h5v7h-5zM290 190h5v7h-5zM322 200h5v7h-5zM330 222h5v7h-5z"/>',
  people: '<circle cx="270" cy="150" r="30"/><path d="M258 172h24v22h-24zM204 276q2-78 66-82 64 4 66 82z"/>',
  family: fig(250, 232, 1.7) + fig(298, 246, 1.05),
  event: '<g fill="#fff" opacity=".16"><path d="M170 0l76 250h60z"/><path d="M372 0l-112 250h56z"/></g>' + fig(270, 222, 1.5) + '<path d="M294 170h3v88h-3z"/><path d="M0 252h400v48H0z"/><path d="M0 300q12-34 30-34t30 34q12-28 32-28t30 28q14-36 34-36t32 36q12-26 32-26t30 26q12-34 32-34t32 34q12-28 30-28t28 28q10-30 30-30t30 30z"/>',
  sport: '<circle cx="292" cy="144" r="12"/><path fill="none" stroke="currentColor" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" d="M280 164l-14 44M280 168l-24 6-10 20M280 168l16 22 20-6M266 208l26 16-6 34M266 208l-18 24-28 2"/>',
  wild: '<path d="M188 158q36-22 66 10 20-44 82-46-36 18-48 54-2 12-16 14l-26 4q-16-30-58-36z"/>',
  close: '<path fill="none" stroke="currentColor" stroke-width="7" d="M270 190q4 50-6 90"/><path d="M266 246q-34-26-44 4 26 18 44-4z"/>' + [0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="270" cy="140" rx="15" ry="27" transform="rotate(${a} 270 167)"/>`).join('') + '<circle cx="270" cy="167" r="12" fill="#ffd98a"/>',
  water: '<path d="M268 140v98h-52zM276 158v80h40z"/><path d="M206 244h124l-18 24h-88z"/><path d="M0 262q20-12 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0v40H0z"/>',
  travel: '<path d="M196 188l74-40 74 40v12H196zM206 206h16v52h-16zM238 206h16v52h-16zM286 206h16v52h-16zM318 206h16v52h-16zM196 260h148v14H196z"/>',
  studio: '<path d="M0 252h400v48H0z"/><path d="M222 184h88v36q0 32-32 32h-24q-32 0-32-32z"/><path fill="none" stroke="currentColor" stroke-width="9" d="M310 196q24-2 22 18t-26 16"/><g fill="none" stroke="#fff" stroke-width="4" opacity=".4" stroke-linecap="round"><path d="M250 170q-10-14 0-26t0-26M280 170q-10-14 0-26t0-26"/></g>',
};
