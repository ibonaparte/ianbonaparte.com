// Draws a dancer: skin, hair, and an outfit that belongs to the channel they're on.
const O = '#0b0b0d';
export const SKINS = ['#ffd9b8', '#f0b98d', '#d1915f', '#a5683c', '#74452a', '#573322'];
export const DYES = ['#1d1a1f', '#5b3420', '#a8612c', '#f3cf62', '#e2432f', '#ff5fae', '#34c3ea', '#63d13e', '#8d57e0', '#e9e9ee'];
export const HAIRS = ['Short', 'Long', 'Spikes', 'Mohawk', 'Swoop', 'Curls', 'Bald'];

// top: tee | long | tank | jacket | vest. For jackets and vests, `under` is the shirt beneath.
// legs: skinny | pants | baggy | shorts | skirt. print, extra, hat: see below.
const FITS = {
  '80s': [
    { name: 'Neon windbreaker', top: 'jacket', c: '#ff3d9a', under: '#29e0f0', legs: 'skinny', p: '#2b2b6e', shoe: '#fff', extra: 'zigzag', hat: 'headband', h: '#ffe14a' },
    { name: 'Hair metal', top: 'vest', c: '#26262c', under: '#e2402f', legs: 'skinny', p: '#d9b13b', shoe: '#fff', hat: 'bandana', h: '#e2402f' },
    { name: 'Aerobics', top: 'tank', c: '#29e0f0', legs: 'skinny', p: '#ff4fa3', shoe: '#fff', warm: '#ffe14a', hat: 'headband', h: '#ff4fa3' }],
  altgrunge: [
    { name: 'Open flannel', top: 'jacket', c: '#a5281f', under: '#e8e4da', legs: 'pants', p: '#5f7fa8', shoe: '#6b4a2c', extra: 'plaid' },
    { name: 'Fuzzy cardigan', top: 'jacket', c: '#7d8b57', under: '#3a3a40', legs: 'pants', p: '#4a6488', shoe: '#e9e9ee', extra: 'buttons' },
    { name: 'Slip dress and boots', top: 'tank', c: '#d9c48a', legs: 'skirt', p: '#d9c48a', shoe: '#1b1b1f', boots: true }],
  poppunk: [
    { name: 'Tie and shorts', top: 'tee', c: '#1b1b1f', legs: 'shorts', p: '#b59b6a', shoe: '#1b1b1f', sock: '#fff', print: 'tie', pc: '#ff5a1f' },
    { name: 'Striped polo', top: 'tee', c: '#ff7a3d', legs: 'baggy', p: '#46618c', shoe: '#e9e9ee', print: 'stripes', pc: '#1b1b1f', hat: 'backcap', h: '#1b1b1f' },
    { name: 'Hoodie', top: 'long', c: '#3b3b44', legs: 'shorts', p: '#2f6b4a', shoe: '#e2402f', sock: '#fff', print: 'hood', pc: '#ff7a3d' }],
  punk: [
    { name: 'Studded vest', top: 'vest', c: '#3d5f9e', under: '#f4f4ef', legs: 'skinny', p: '#1b1b1f', shoe: '#8f1f1a', boots: true, extra: 'studs' },
    { name: 'Tartan trousers', top: 'tank', c: '#1b1b1f', legs: 'skinny', p: '#d6322a', shoe: '#1b1b1f', boots: true, plaidLegs: true, print: 'bolt', pc: '#f4f4ef' },
    { name: 'Skate punk', top: 'tee', c: '#f4f4ef', legs: 'shorts', p: '#3a3a40', shoe: '#1f6bff', sock: '#fff', print: 'x', pc: '#d6322a', hat: 'cap', h: '#1f6bff' }],
  metal: [
    { name: 'Battle vest', top: 'vest', c: '#31486e', under: '#1b1b1f', legs: 'skinny', p: '#26262c', shoe: '#e9e9ee', extra: 'patches' },
    { name: 'Leather jacket', top: 'jacket', c: '#26262c', under: '#c3150f', legs: 'skinny', p: '#4a6488', shoe: '#1b1b1f', boots: true, extra: 'studs' },
    { name: 'Tour shirt', top: 'tee', c: '#1b1b1f', legs: 'shorts', p: '#59633f', shoe: '#1b1b1f', boots: true, print: 'bolt', pc: '#ff3b30' }],
  numetal: [
    { name: 'Red cap', top: 'tee', c: '#e9e9ee', legs: 'baggy', p: '#b59b6a', shoe: '#e9e9ee', hat: 'backcap', h: '#d6201f', print: 'chain', pc: '#c9c9cf' },
    { name: 'Tracksuit', top: 'long', c: '#1b1b1f', legs: 'baggy', p: '#1b1b1f', shoe: '#e9e9ee', extra: 'piping', x: '#b6f22a' },
    { name: 'Jumpsuit', top: 'long', c: '#d6201f', legs: 'pants', p: '#d6201f', shoe: '#1b1b1f', boots: true, print: 'zip', pc: '#f4f4ef' }],
  indie: [
    { name: 'Skinny tie', top: 'long', c: '#f4f4ef', legs: 'skinny', p: '#1b1b1f', shoe: '#8f1f1a', print: 'tie', pc: '#1b1b1f' },
    { name: 'Denim jacket', top: 'jacket', c: '#5f86b8', under: '#ff6a5e', legs: 'skinny', p: '#2c3550', shoe: '#e9e9ee', extra: 'buttons' },
    { name: 'Striped tee and shades', top: 'long', c: '#f3ecdf', legs: 'skinny', p: '#d9261c', shoe: '#1b1b1f', print: 'stripes', pc: '#2c3550', shades: true }],
  emo: [
    { name: 'Band tee', top: 'tee', c: '#1b1b1f', legs: 'skinny', p: '#3a3a48', shoe: '#ff2e88', print: 'heart', pc: '#ff2e88', liner: true },
    { name: 'Striped sleeves', top: 'long', c: '#ff2e88', legs: 'skinny', p: '#1b1b1f', shoe: '#e9e9ee', print: 'stripes', pc: '#1b1b1f', liner: true },
    { name: 'Marching jacket', top: 'jacket', c: '#26262c', under: '#d6201f', legs: 'skinny', p: '#26262c', shoe: '#1b1b1f', boots: true, extra: 'braid', liner: true }],
  modernemo: [
    { name: 'Beanie and crewneck', top: 'long', c: '#8fe3c4', legs: 'pants', p: '#b59b6a', shoe: '#e9e9ee', hat: 'beanie', h: '#ff8f6b', print: 'house', pc: '#14463a' },
    { name: 'Work jacket', top: 'jacket', c: '#c08a45', under: '#f4f4ef', legs: 'pants', p: '#3a3a48', shoe: '#1b1b1f', extra: 'buttons', hat: 'cap', h: '#14463a' },
    { name: 'Tucked-in tee', top: 'tee', c: '#fff6e0', legs: 'pants', p: '#14463a', shoe: '#ff8f6b', print: 'flower', pc: '#ff8f6b', glasses: true }],
  industrial: [
    { name: 'Long black coat', top: 'jacket', c: '#26262c', under: '#6b6b75', legs: 'skinny', p: '#26262c', shoe: '#1b1b1f', boots: true, coat: true, shades: true },
    { name: 'Hazard vest', top: 'vest', c: '#ffc400', under: '#1b1b1f', legs: 'baggy', p: '#3a3a40', shoe: '#1b1b1f', boots: true, extra: 'tape' },
    { name: 'Goggles and mesh', top: 'long', c: '#4a4a55', legs: 'pants', p: '#26262c', shoe: '#ffc400', boots: true, print: 'mesh', pc: '#1b1b1f', hat: 'goggles', h: '#ffc400' }],
  hiphop: [
    { name: 'Bucket hat', top: 'tee', c: '#d6201f', legs: 'baggy', p: '#46618c', shoe: '#e9e9ee', hat: 'bucket', h: '#f4f4ef', print: 'chain', pc: '#ffd83d' },
    { name: 'Colour-block jacket', top: 'jacket', c: '#0b8f3c', under: '#f4f4ef', legs: 'baggy', p: '#ffb300', shoe: '#1b1b1f', extra: 'block', x: '#5a22c9' },
    { name: 'Basketball jersey', top: 'tank', c: '#5a22c9', legs: 'shorts', p: '#5a22c9', shoe: '#e9e9ee', sock: '#fff', print: 'number', pc: '#ffd83d', hat: 'cap', h: '#1b1b1f' }],
  poprnb: [
    { name: 'All white', top: 'jacket', c: '#f4f4ef', under: '#c9d6e6', legs: 'baggy', p: '#f4f4ef', shoe: '#c9c9cf' },
    { name: 'All denim', top: 'jacket', c: '#7da6d9', under: '#f4f4ef', legs: 'baggy', p: '#7da6d9', shoe: '#e9e9ee', extra: 'buttons', hat: 'bandana', h: '#f4f4ef' },
    { name: 'Pleated skirt', top: 'tank', c: '#c9a6ff', legs: 'skirt', p: '#ff9ad5', shoe: '#fff', print: 'star', pc: '#fff', warm: '#fff' }],
  onehit: [
    { name: 'Loud shirt', top: 'tee', c: '#ff2f6d', legs: 'shorts', p: '#29a7c9', shoe: '#f4f4ef', print: 'flower', pc: '#ffe000', shades: true },
    { name: 'Gold jacket', top: 'jacket', c: '#ffcf1f', under: '#1b1b1f', legs: 'pants', p: '#1b1b1f', shoe: '#e9e9ee', extra: 'sequins' },
    { name: 'Star power', top: 'tee', c: '#ffe000', legs: 'pants', p: '#ff2f6d', shoe: '#fff', print: 'star', pc: '#ff2f6d', hat: 'headband', h: '#ff2f6d' }],
};
export const fits = (ch) => FITS[ch] || FITS['80s'];

// How each channel dances. The moves themselves are in floor.css.
const MOVES = { '80s': 'disco', onehit: 'disco', poppunk: 'pogo', punk: 'pogo', metal: 'bang', numetal: 'bang', altgrunge: 'sway', indie: 'sway', emo: 'sway', modernemo: 'pogo', industrial: 'robot', hiphop: 'bounce', poprnb: 'step' };

// How long one loop of each move is, in beats, and the length in seconds it was drawn for.
const LOOPS = { pogo: [1, 0.5], bang: [1, 0.6], mosh: [1, 0.45], disco: [2, 1.05], bounce: [2, 1.2], step: [2, 1.4], sway: [4, 2], robot: [4, 2.4] };
// Fit a move to a song. A tempo can be counted at half or double speed, so take whichever suits the move best.
export function loopLength(move, bpm) {
  const [beats, usual] = LOOPS[move] || LOOPS.disco;
  if (!(bpm > 0)) return usual;
  const loop = beats * 60 / bpm;
  return loop * 2 ** Math.round(Math.log2(usual / loop));
}

const shape = (d, fill, w = 4) => `<path d="${d}" fill="${fill}" stroke="${O}" stroke-width="${w}" stroke-linejoin="round"/>`;
const line = (d, c, w) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const limb = (d, c, w) => line(d, O, w + 7) + line(d, c, w);
const flip = (inner) => `<g transform="matrix(-1 0 0 1 120 0)">${inner}</g>`;

const PRINTS = {
  stripes: (c) => line('M44 91h32M43 101h34M42 111h36', c, 4.5),
  tie: (c) => `<path d="M56 80h8l-2 6 4 22-6 7-6-7 4-22z" fill="${c}"/>`,
  hood: (c) => line('M46 82q14 13 28 0M55 88v11M65 88v11', c, 3) + line('M48 112h24', O, 2.5),
  x: (c) => line('M52 91l16 17M68 91l-16 17', c, 5),
  bolt: (c) => `<path d="M64 85L50 103h8l-4 14 16-19h-8l5-13z" fill="${c}"/>`,
  chain: (c) => line('M48 81q12 26 24 0', c, 3.5) + `<circle cx="60" cy="98" r="5" fill="${c}"/>`,
  zip: (c) => line('M60 80v40', c, 3) + `<path d="M46 90h8v7h-8z" fill="${c}"/>`,
  heart: (c) => `<path d="M60 112q-17-13-10-21 6-5 10 3 4-8 10-3 7 8-10 21z" fill="${c}"/>`,
  house: (c) => line('M52 109V97l8-7 8 7v12z', c, 3.5),
  flower: (c) => `<g fill="${c}"><circle cx="60" cy="92" r="4.5"/><circle cx="53" cy="98" r="4.5"/><circle cx="67" cy="98" r="4.5"/><circle cx="56" cy="106" r="4.5"/><circle cx="64" cy="106" r="4.5"/></g><circle cx="60" cy="99" r="3.5" fill="#fff"/>`,
  star: (c) => `<path d="M60 86l4 9 10 1-8 6 3 10-9-5-9 5 3-10-8-6 10-1z" fill="${c}"/>`,
  mesh: (c) => line('M46 88l28 28M43 98l18 20M58 84l18 18M74 88l-28 28M77 98l-18 20M62 84L44 102', c, 1.8),
  number: (c) => line('M52 93l4-3v20M64 90h9l-6 20', c, 4),
};
const EXTRAS = {                                         // drawn on the left panel of a jacket or vest, then mirrored
  zigzag: () => line('M43 99l6-6 5 6', '#ffe14a', 4),
  plaid: () => line('M48 82v38M42 92h12M41 106h12', '#1b1b1f', 2.5),
  buttons: () => `<g fill="${O}"><circle cx="51" cy="95" r="2"/><circle cx="51" cy="104" r="2"/><circle cx="51" cy="113" r="2"/></g>`,
  studs: () => '<g fill="#dfe3ea"><circle cx="45" cy="84" r="2.2"/><circle cx="51" cy="83" r="2.2"/><circle cx="45" cy="116" r="2.2"/><circle cx="51" cy="116" r="2.2"/></g>',
  patches: () => '<path d="M43 88h9v8h-9z" fill="#e2402f"/><path d="M43 103l5-5 5 5-5 5z" fill="#ffd83d"/>',
  braid: () => line('M43 90h10M42 98h11M42 106h11M41 114h12', '#ffd83d', 2.8),
  tape: () => line('M41 107h13M48 82v24', '#dfe3ea', 4),
  sequins: () => '<g fill="#fff"><circle cx="46" cy="89" r="1.8"/><circle cx="51" cy="96" r="1.8"/><circle cx="45" cy="103" r="1.8"/><circle cx="50" cy="111" r="1.8"/></g>',
  block: (x) => `<path d="M41.500 100h13v20H40z" fill="${x}"/>`,
};

const curls = [[36, 40], [35, 54], [42, 28], [54, 20], [68, 20], [79, 28], [84, 40], [85, 54]];
const blobs = (list, r, c) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${O}" stroke="${O}" stroke-width="4"/>`).join('') + list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
const HAIR = [
  { front: (c) => shape('M34 47q-3-30 26-30t26 30q-4-12-12-14-15 4-26-1-9 4-14 15z', c) },
  { back: (c) => shape('M31 46q0-31 29-31t29 31l4 44q-12 6-18-1H45q-6 7-18 1z', c), front: (c) => shape('M34 50q-3-32 26-33q29 1 26 33q-4-16-26-23q-22 7-26 23z', c) },
  { front: (c) => shape('M34 46L23 33l13-1-6-15 14 7 2-17 11 13L68 6l4 16 15-6-5 15 14 2-10 13q-8-13-26-13T34 46z', c) },
  { front: (c) => shape('M51 30L45 12l8 4 1-15 7 9 6-10 3 15 8-3-7 19q-10-5-20-1z', c) },
  { back: (c) => shape('M33 44q0-28 27-28t27 28l2 24H31z', c), front: (c) => shape('M33 57q-7-41 28-41q29 0 26 33q-7-15-18-19q-5 18-36 27z', c) },
  { back: (c) => blobs(curls, 11, c), front: (c) => blobs([[44, 29], [54, 25], [66, 25], [76, 29]], 7, c) },
  {},
];
const HATS = {
  headband: (c) => shape('M35 40q25-10 50 0l1-8q-26-11-52 0z', c, 3.5),
  bandana: (c) => shape('M34 41q0-26 26-26t26 26q-26-11-52 0z', c) + shape('M85 38l13-4-3 9 6 7-14-3z', c, 3.5) + '<g fill="#fff"><circle cx="48" cy="28" r="2"/><circle cx="60" cy="23" r="2"/><circle cx="72" cy="28" r="2"/></g>',
  beanie: (c) => shape('M34 38q0-28 26-28t26 28z', c) + shape('M32 32h56v11H32z', c),
  cap: (c) => shape('M34 38q0-25 26-25t26 25z', c) + shape('M38 36q22-9 44 0q9 4 10 10q-32-9-64 0q1-6 10-10z', c),
  backcap: (c, skin) => shape('M34 40q0-27 26-27t26 27q-26-7-52 0z', c) + shape('M50 36q10-13 20 0q-10-3-20 0z', skin, 3),
  bucket: (c) => shape('M39 34l4-20q17-6 34 0l4 20z', c) + shape('M37 32q23-6 46 0l10 14q-33-10-66 0z', c),
  goggles: (c) => line('M35 31q25-8 50 0', O, 8) + `<g fill="${c}" stroke="${O}" stroke-width="4"><circle cx="50" cy="29" r="8"/><circle cx="70" cy="29" r="8"/></g>`,
};
const COVERS = new Set(['bandana', 'beanie', 'cap', 'backcap', 'bucket']);   // hats that hide the top of your hair

// Held in the hand, and hidden until an emote needs them. The arm hangs down here, so these point down.
const PROPS = `<g class="horns">${line('M30 132l-2 11M40 132l2 11', O, 7)}${line('M30 132l-2 11M40 132l2 11', '#ffd9b8', 3)}</g><g class="lighter">${shape('M30 130h10v13H30z', '#c9d3e6', 3)}<path d="M35 163q-8-9 0-19q8 10 0 19z" fill="#ffb300" stroke="#ff5a1f" stroke-width="2.500"/></g>`;

export function draw(p) {
  const f = fits(p.ch)[p.fit] || fits(p.ch)[0], skin = SKINS[p.skin] || SKINS[0], dye = DYES[p.dye] || DYES[0], hair = HAIR[p.hair] || HAIR[0];
  const open = f.top === 'jacket' || f.top === 'vest', shirt = open ? f.under : f.c;
  const upper = f.top === 'tank' ? skin : f.top === 'vest' ? f.under : f.c, lower = f.top === 'long' || f.top === 'jacket' ? f.c : skin;

  const w = { skinny: 9, pants: 13, baggy: 18, shorts: 16, skirt: 9 }[f.legs], bare = f.legs === 'shorts' || f.legs === 'skirt';
  const shin = limb('M49 147L48 168', bare ? skin : f.p, bare ? 9 : w) + (f.sock ? line('M48.400 160L48 168', f.sock, 9) : '') + (f.warm ? limb('M49 154L48 166', f.warm, 12) : '')
    + (f.boots ? shape('M40 158h16v24H32q-1-9 8-11z', f.shoe) : shape('M55 182H31q-1-13 12-14h12z', f.shoe) + line('M34 181h19', '#fff', 2));
  const thigh = limb('M51 122L49 147', f.legs === 'skirt' ? skin : f.p, w) + (f.plaidLegs ? line('M47 128h7M46 137h7', '#1b1b1f', 2.5) : '');
  const leg = `<g class="leg"><g class="shin">${shin}${f.plaidLegs ? line('M45 154h7', '#1b1b1f', 2.5) : ''}</g>${thigh}${f.extra === 'piping' ? line('M46 126L43 146', f.x, 2.5) : ''}</g>`;
  const arm = `<g class="arm"><g class="fore">${limb('M36 107L35 125', lower, 9)}<circle cx="35" cy="129" r="6.500" fill="${skin}" stroke="${O}" stroke-width="3.500"/>${PROPS.replaceAll('#ffd9b8', skin)}</g>${limb('M43 88L36 107', upper, 10)}${f.extra === 'piping' ? line('M40 89L34 106', f.x, 2.5) : ''}</g>`;

  const panel = open ? shape('M42 80q7-4 12-4l1 45H39z', f.c, 3.5) + (f.extra ? EXTRAS[f.extra](f.x) : '') : '';
  const torso = (f.coat ? shape('M41 112h38l8 42H33z', f.c) : '') + shape('M42 80q18-7 36 0l3 41H39z', shirt) + (f.print ? PRINTS[f.print](f.pc) : '')
    + (open ? panel + flip(panel) : '') + (f.legs === 'skirt' ? shape('M41 114h38l11 27H30z', f.p) + line('M48 122l-4 15M60 122v15M72 122l4 15', O, 2) : '');
  const eyes = f.shades ? shape('M39 44h18v5q-1 8-9 8t-9-8zM63 44h18v5q-1 8-9 8t-9-8z', '#1b1b1f', 2.5) + line('M56 46h8', O, 3)
    : (f.liner ? `<g fill="none" stroke="${O}" stroke-width="2"><path d="M44 45q6-5 11 1M65 46q5-6 11-1"/></g>` : '') + `<g fill="${O}" stroke="#fff" stroke-width="2"><ellipse cx="50" cy="50" rx="4" ry="5.500"/><ellipse cx="70" cy="50" rx="4" ry="5.500"/></g>`
      + (f.glasses ? `<g fill="none" stroke="${O}" stroke-width="2.500"><circle cx="50" cy="50" r="8.500"/><circle cx="70" cy="50" r="8.500"/><path d="M58.500 49q1.500-2 3 0"/></g>` : '');
  const covered = COVERS.has(f.hat);
  const head = `<circle cx="60" cy="47" r="25" fill="${skin}" stroke="${O}" stroke-width="4"/>${eyes}${shape('M52 60h16q-2 8-8 8t-8-8z', '#fff', 2.5)}${hair.front && !covered ? hair.front(dye) : ''}${f.hat ? HATS[f.hat](f.h, skin) : ''}`;

  return `<svg viewBox="0 0 120 190" class="${MOVES[p.ch] || 'disco'}" aria-hidden="true"><ellipse class="shade" cx="60" cy="182" rx="36" ry="6"/><g class="all"><g class="l">${leg}</g>${flip(`<g class="r">${leg}</g>`)}
    <g class="up">${hair.back ? `<g class="head">${hair.back(dye)}</g>` : ''}${torso}<g class="l">${arm}</g>${flip(`<g class="r">${arm}</g>`)}<g class="head">${head}</g></g></g></svg>`;
}
