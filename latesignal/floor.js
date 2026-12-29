// The dance floor: everyone on the site, whichever channel they're watching, dancing in one room.
import { chip } from './looks.js';
import { onCastScreen } from './cast.js';
import { draw, fits, SKINS, DYES, HAIRS } from './dancer.js';

const HOSTED = 'wss://late-signal-floor.iannbonaparte.workers.dev/';   // the hosted room (floor/worker.mjs)
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const address = local ? `ws://${location.host}/floor` : HOSTED;

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const pick = (n) => Math.floor(Math.random() * n);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const COLS = 14, ROWS = 5, TOP = 53, DEEP = 43;          // dancers' feet go from 53% to 96% of the way down

export function setupFloor({ channels, getChannel, now }) {
  if (!address) return { follow() {} };
  const root = $('floor'), stage = $('stage'), chips = channels.map((c) => chip(c.id));
  const nameOf = (id) => channels.find((c) => c.id === id)?.name || '';

  // ---- You, remembered on this device ----
  let me = null; try { me = JSON.parse(localStorage.getItem('dancer')); } catch {}
  if (!me || typeof me.key !== 'string') {
    me = { key: [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''),
      name: 'Guest ' + (10 + pick(90)), skin: pick(SKINS.length), hair: pick(HAIRS.length), dye: pick(DYES.length), fits: {}, fit: pick(3) };
  }
  me.fits ||= {};
  const save = () => { try { localStorage.setItem('dancer', JSON.stringify(me)); } catch {} };
  save();
  const mine = () => { const ch = getChannel().id; return { name: me.name, skin: me.skin, hair: me.hair, dye: me.dye, ch, fit: me.fits[ch] ?? me.fit }; };

  // ---- The room ----
  const people = new Map();                              // id -> { p, box, looks }
  let line = null, you = 0, retry = 1000, lastPing = 0;
  const say = (m) => { if (line?.readyState === 1) line.send(JSON.stringify(m)); };
  function join() {
    line = new WebSocket(address);
    line.onopen = () => { retry = 1000; say(onCastScreen ? { t: 'hi' } : { t: 'hi', key: me.key, ...mine() }); };
    line.onmessage = (e) => {
      if (e.data === 'pong') return;
      const m = JSON.parse(e.data);
      if (m.t === 'all') { you = m.you; const here = new Set(m.people.map((p) => p.id)); for (const id of [...people.keys()]) if (!here.has(id)) leave(id); m.people.forEach(show); }
      else if (m.t === 'is') show(m.p);
      else if (m.t === 'out') leave(m.id);
      count();
    };
    line.onclose = () => { line = null; count(); setTimeout(join, retry * (0.7 + Math.random() * 0.6)); retry = Math.min(30000, retry * 2); };
  }
  // Starting every dance at the same point on the station clock keeps the whole room on the beat.
  const beat = () => `-${(now() % 84).toFixed(2)}s`;       // 84 s is a whole number of loops of every move
  function show(p) {
    let d = people.get(p.id);
    if (!d) { d = { box: el('div', 'dancer'), art: el('div'), tag: el('div', 'tag') }; d.box.append(d.tag, d.art); stage.append(d.box); people.set(p.id, d); }
    const looks = [p.skin, p.hair, p.dye, p.ch, p.fit].join();
    if (looks !== d.looks) { d.looks = looks; d.box.style.setProperty('--d', beat()); d.art.innerHTML = draw(p); }
    d.tag.replaceChildren(p.name, el('small', '', nameOf(p.ch)));
    d.box.classList.toggle('me', p.id === you);
    d.box.style.setProperty('--c', chip(p.ch));
    d.box.style.setProperty('--size', 0.74 + p.y * 0.26);
    d.box.style.left = 50 + (p.x - 0.5) * (64 + p.y * 28) + '%';
    d.box.style.top = TOP + p.y * DEEP + '%';
    d.box.style.zIndex = Math.round(p.y * 1000);
  }
  function leave(id) { people.get(id)?.box.remove(); people.delete(id); }
  function count() {
    const n = people.size;
    $('crowd').textContent = !line || line.readyState !== 1 ? 'Connecting…' : n === 1 && you ? 'Just you so far' : n === 1 ? '1 person dancing' : `${n} people dancing`;
  }

  stage.onclick = (e) => {
    if (!you || e.target.closest('.tag')) return;
    const r = stage.getBoundingClientRect(), y = Math.min(1, Math.max(0, ((e.clientY - r.top) / r.height * 100 - TOP) / DEEP));
    say({ t: 'go', x: Math.min(1, Math.max(0, ((e.clientX - r.left) / r.width * 100 - 50) / (64 + y * 28) + 0.5)), y });
  };

  // ---- Floor lights: worked out from the clock, so everyone sees the same ones ----
  const at = (c, r) => { const v = (r / ROWS) ** 1.35; return `${(500 + (c / COLS - 0.5) * (1040 + v * 560)).toFixed(1)} ${(v * 100).toFixed(1)}`; };
  const tiles = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    t.setAttribute('d', `M${at(c, r)}L${at(c + 1, r)}L${at(c + 1, r + 1)}L${at(c, r + 1)}z`); $('lights').append(t); tiles.push([t, c, r]);
  }
  let lit = null;
  function lights() {
    const b = calm.matches ? 0 : Math.floor(now() / 1.2);
    if (b === lit) return;
    lit = b;
    for (const [t, c, r] of tiles) { t.style.fill = chips[(c * 5 + r * 3 + b * 4) % chips.length]; t.style.fillOpacity = (c + r + b) % 2 ? 0.95 : 0.4; }
  }
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; root.classList.toggle('rest', !visible); }).observe(root);
  setInterval(() => { if (visible) lights(); if (Date.now() - lastPing > 25000) { lastPing = Date.now(); if (line?.readyState === 1) line.send('ping'); } }, 200);

  // ---- Making your dancer. Changes show on the floor as you make them. ----
  const sheet = $('dancerSheet'), form = $('dancerForm');
  let sending = 0;
  function changed() {
    save();
    $('preview').innerHTML = draw(mine());
    clearTimeout(sending); sending = setTimeout(() => say({ t: 'look', ...mine() }), 250);
  }
  function choices(title, options, chosen, set) {
    const f = el('fieldset'); f.append(el('legend', '', title));
    options.forEach((o, i) => {
      const l = el('label', 'pick'), r = el('input'), s = el('span', o.color ? 'dot' : '', o.color ? '' : o.name);
      r.type = 'radio'; r.name = title; r.checked = i === chosen; r.setAttribute('aria-label', o.name); r.onchange = () => { set(i); changed(); };
      if (o.color) s.style.setProperty('--c', o.color);
      l.append(r, s); f.append(l);
    });
    return f;
  }
  function fill() {
    const c = getChannel(), now = mine();
    $('dancerName').value = me.name;
    $('choices').replaceChildren(
      choices(`${c.name} outfits`, fits(c.id), now.fit, (i) => { me.fits[c.id] = i; }),
      choices('Hair', HAIRS.map((name) => ({ name })), me.hair, (i) => { me.hair = i; }),
      choices('Hair colour', DYES.map((color, i) => ({ color, name: `Hair colour ${i + 1}` })), me.dye, (i) => { me.dye = i; }),
      choices('Skin', SKINS.map((color, i) => ({ color, name: `Skin tone ${i + 1}` })), me.skin, (i) => { me.skin = i; }));
    $('preview').innerHTML = draw(now);
  }
  $('dress').onclick = () => { fill(); sheet.showModal(); };
  $('dancerName').oninput = (e) => { me.name = e.target.value.trim() || 'Guest'; changed(); };
  form.onsubmit = (e) => { e.preventDefault(); sheet.close(); };

  root.hidden = false; document.documentElement.classList.add('dancing');
  $('dress').hidden = onCastScreen;
  lights(); count(); join();
  return { follow() { say({ t: 'look', ...mine() }); if (sheet.open) fill(); } };
}
