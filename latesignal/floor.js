// The dance floor: everyone on the site, whichever channel they're watching, dancing in one room.
import { chip } from './looks.js';
import { onCastScreen } from './cast.js';
import { draw, fits, loopLength, SKINS, DYES, HAIRS } from './dancer.js';
import { tempos } from './tempos.js';

const HOSTED = 'wss://late-signal-floor.iannbonaparte.workers.dev/';   // the hosted room (floor/worker.mjs)
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const address = local ? `ws://${location.host}/floor` : HOSTED;

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const pick = (n) => Math.floor(Math.random() * n);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const COLS = 14, ROWS = 5, TOP = 53, DEEP = 43;          // dancers' feet go from 53% to 96% of the way down

const EMOTES = { horns: 'Horns', jump: 'Jump', wave: 'Wave', spin: 'Spin', lighter: 'Lighter' }, EMOTE_MS = 2600, LOVE_MS = 9000;
// Drawn on a 24 by 24 grid, in black on each button's own colour
const ICONS = {
  horns: ['#ff4d3d', '<g stroke-linecap="round"><path d="M6 14V3.500M18 14V3.500" stroke-width="3.800"/><path d="M10 12.500V10.500M14 12.500V10.500" stroke-width="3.200"/></g><path d="M4.100 13.800h15.800v2.700q-1 6-7.900 6t-7.900-6z" fill="currentColor" stroke="none"/>'],
  jump: ['#ffd800', '<path d="M12 16V4M5.500 10L12 3.500l6.500 6.500M4 21h16" stroke-width="3.600"/>'],
  wave: ['#29d3e8', '<path d="M7 13V7M10.600 11V4M14.200 11V4.500M17.800 13V7.500M7 15l-3.500-3" stroke-width="2.900"/><path d="M5.600 12h13.600v4q-1 6-6.800 6T5.600 16z" fill="currentColor" stroke="none"/>'],
  spin: ['#b4f22b', '<path d="M19.500 13.500A7.800 7.800 0 1 1 17 6.500" stroke-width="3.400"/><path d="M20.500 1.500v8.500H12z" fill="currentColor" stroke="none"/>'],
  lighter: ['#ff9a1f', '<path d="M12 .8q6 5.700 2.600 9.700h-5.200Q6 6.500 12 .8zM6 12.500h12V23H6z" fill="currentColor" stroke="none"/>'],
};
const MOSHERS = new Set(['poppunk', 'punk', 'metal', 'numetal']), LAP = 3.5;   // three of these standing close start a pit; seconds per lap

export function setupFloor({ channels, getChannel, now, tune, playing }) {
  if (!address) return { follow() {}, love: () => false, unlove() {} };
  const root = $('floor'), stage = $('stage'), chips = channels.map((c) => chip(c.id));
  const videos = new Map(channels.flatMap((c) => c.videos.map((v) => [v.id, v])));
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
  let line = null, spot = {}, loving, pitted = 0, you = 0, retry = 1000, lastPing = 0;
  const say = (m) => { if (line?.readyState === 1) line.send(JSON.stringify(m)); };
  function join() {
    line = new WebSocket(address);
    line.onopen = () => { retry = 1000; say(onCastScreen ? { t: 'hi' } : { t: 'hi', key: me.key, ...mine(), ...spot, love: loving }); };
    line.onmessage = (e) => {
      if (e.data === 'pong') return;
      const m = JSON.parse(e.data);
      if (m.t === 'all') { you = m.you; const here = new Set(m.people.map((p) => p.id)); for (const id of [...people.keys()]) if (!here.has(id)) leave(id); m.people.forEach(show); }
      else if (m.t === 'is') show(m.p);
      else if (m.t === 'out') leave(m.id);
      else if (m.t === 'do') return emote(m.id, m.e);
      else if (m.t === 'love') return love(m.id, m.v);
      arrange();
      count();
    };
    line.onclose = () => { line = null; count(); setTimeout(join, retry * (0.7 + Math.random() * 0.6)); retry = Math.min(30000, retry * 2); };
  }
  // Dances run at the tempo of the song on that channel. Everyone on it counts from the moment the song
  // started, so they move together, and look the same on everyone's screen.
  const songs = new Map();
  function songOn(ch) {
    let s = songs.get(ch); const t = now();
    if (!s || t < s.start || t >= s.next) songs.set(ch, s = playing(channels.find((c) => c.id === ch) || channels[0]));
    return s;
  }
  function redraw(d) {
    const slot = songOn(d.p.ch), into = Math.max(0, now() - slot.start);
    d.song = slot.start + slot.video.id;
    d.art.innerHTML = draw(d.p); d.dance = d.art.firstChild.getAttribute('class');
    const loop = loopLength(d.pit ? 'mosh' : d.dance, tempos[slot.video.id]);
    d.art.firstChild.setAttribute('class', d.pit ? 'mosh' : d.dance);
    d.box.style.setProperty('--loop', loop.toFixed(4) + 's');
    d.box.style.setProperty('--d', `-${(into % (loop * 2)).toFixed(3)}s`);
  }
  function nextSongs() {
    for (const d of people.values()) { const s = songOn(d.p.ch); if (s.start + s.video.id !== d.song) redraw(d); hearts(d); }
  }
  // A heart on the name tag for as long as the song they love is on
  const lovesThis = (p) => { const s = songOn(p.ch); return !!p.love && p.love === s.video.id && now() < s.end; };
  function hearts(d) {
    const is = lovesThis(d.p);
    if (is !== d.heart.hidden) return;
    d.heart.hidden = !is;
    if (!is && d.peek) hush(d);
  }
  function show(p) {
    let d = people.get(p.id);
    if (!d) { d = { box: el('div', 'dancer'), art: el('div'), tag: el('button', 'tag'), heart: el('span', 'loves') };
      d.heart.hidden = true; d.heart.setAttribute('role', 'img'); d.heart.setAttribute('aria-label', 'Loves this song');
      d.heart.innerHTML = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21.500Q0 13 1 7q1.200-6 6.500-6Q10.500 1 12 4.500 13.500 1 16.500 1 21.800 1 23 7q1 6-11 14.500z" fill="currentColor"/></svg>';
      d.tag.onclick = () => meet(p.id);
      // Pointing at the tag brings the bubble back
      d.tag.onpointerenter = () => { if (!d.bubble && lovesThis(d.p)) { love(p.id, d.p.love); d.peek = true; } };
      d.tag.onpointerleave = (e) => { if (d.peek && e.pointerType === 'mouse') hush(d); };
      d.box.append(d.tag, d.art); stage.append(d.box); people.set(p.id, d); }
    d.p = p;
    if (p.id === you) spot = { x: p.x, y: p.y };
    const looks = [p.skin, p.hair, p.dye, p.ch, p.fit].join();
    if (looks !== d.looks) { d.looks = looks; redraw(d); }
    hearts(d); d.tag.replaceChildren(d.heart, p.name, el('small', '', nameOf(p.ch)));
    d.box.classList.toggle('me', p.id === you);
    d.box.style.setProperty('--c', chip(p.ch));
  }
  function leave(id) { people.get(id)?.box.remove(); people.delete(id); if (met === id) meet(0); }

  // Every page works out the pits from the same positions, so everyone sees the same ones.
  function pits() {
    const left = [...people.values()].map((d) => d.p).filter((p) => MOSHERS.has(p.ch)).sort((a, b) => a.id - b.id), found = [];
    while (left.length) {
      const group = [left.shift()];
      for (const a of group) for (let i = left.length - 1; i >= 0; i--) if (Math.hypot((left[i].x - a.x) * 2.5, (left[i].y - a.y) * 0.6) < 0.35) group.push(...left.splice(i, 1));
      if (group.length > 2) found.push(group.sort((a, b) => a.id - b.id));
    }
    return found;
  }
  function arrange() {
    const at = new Map(), groups = pits();
    pitted = groups.flat().length;
    if (!calm.matches) for (const g of groups) {
      const mean = (k) => g.reduce((s, p) => s + p[k], 0) / g.length, wide = Math.min(1.5, 0.45 + g.length * 0.1);
      const x = Math.min(0.88, Math.max(0.12, mean('x'))), y = Math.min(0.85, Math.max(0.2, mean('y')));
      g.forEach((p, i) => at.set(p.id, { x, y, wide, turn: i / g.length }));
    }
    for (const [id, d] of people) {
      const pit = at.get(id), { x, y } = pit || d.p, s = d.box.style, key = pit ? [pit.wide, pit.turn].join() : '';
      s.setProperty('--size', 0.74 + y * 0.26); s.setProperty('--side', Math.min(1, Math.max(0, 0.5 + (x - 0.5) * 1.4)));
      s.left = 50 + (x - 0.5) * (64 + y * 28) + '%'; s.top = TOP + y * DEEP + '%';
      s.zIndex = Math.round(y * 1000); s.setProperty('--z', Math.round(y * 1000));
      if (key !== d.pit) {
        d.pit = key; d.box.classList.toggle('pit', !!pit); redraw(d);
        if (pit) { s.setProperty('--wide', pit.wide * 100 + '%'); s.setProperty('--tall', pit.wide * 20 + '%'); s.setProperty('--lap', `-${(now() % LAP + pit.turn * LAP).toFixed(2)}s`); }
      }
    }
  }

  function emote(id, e) {
    const d = people.get(id);
    if (!d || !Object.hasOwn(EMOTES, e)) return;
    clearTimeout(d.doing); for (const k in EMOTES) d.box.classList.remove('do-' + k);
    void d.box.offsetWidth;                              // so the same emote twice starts over
    d.box.classList.add('do-' + e);
    const mine = d.box.classList.contains('me');         // your own button stays lit for as long as the move lasts
    if (mine) for (const k in EMOTES) buttons[k].classList.toggle('on', k === e);
    d.doing = setTimeout(() => { d.box.classList.remove('do-' + e); if (mine) buttons[e].classList.remove('on'); }, EMOTE_MS);
  }
  // A chat bubble with the song attached
  function love(id, video) {
    const d = people.get(id), v = videos.get(video);
    if (!d) return;
    d.p.love = video; hearts(d);
    if (!v) return hush(d);                              // they took it back
    if (d.bubble && d.loves === video) {                 // two tabs can both say it
      if (d.peek) { d.peek = false; clearTimeout(d.quiet); d.quiet = setTimeout(hush, LOVE_MS, d); }
      return;
    }
    hush(d);
    const song = el('span', 'song'); song.append(el('b', '', `“${v.title}”`), ` ${v.artist}`);
    d.loves = video; d.bubble = el('p', 'bubble', 'I love this song!'); d.bubble.append(song);
    d.box.append(d.bubble); d.box.classList.add('says');
    d.quiet = setTimeout(hush, LOVE_MS, d);
  }
  function hush(d) { clearTimeout(d.quiet); d.bubble?.remove(); d.bubble = null; d.peek = false; d.box.classList.remove('says'); }
  const buttons = {};
  for (const e in EMOTES) {
    const b = buttons[e] = el('button', 'chunk'), icon = el('b'), [colour, art] = ICONS[e];
    b.type = 'button'; b.style.setProperty('--e', colour); b.onclick = () => say({ t: 'do', e });
    icon.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor">${art}</svg>`;
    b.append(icon, el('span', '', EMOTES[e])); $('emotes').append(b);
  }

  // ---- Click a name to see what they're watching and join them ----
  let met = 0;
  function meet(id) {
    const d = people.get(id), c = d && channels.find((x) => x.id === d.p.ch), card = $('friend');
    if (id && id === you) { $('dress').click(); return; }
    met = c ? id : 0; card.hidden = !met;
    if (!met) return;
    const v = playing(c).video, same = c === getChannel(), join = el('button', 'join', same ? 'Dance with them' : `Join them on ${c.name}`), shut = el('button', '', 'Close');
    join.onclick = () => {
      const p = people.get(id)?.p; meet(0);
      if (!same) tune(c);
      if (p) say({ t: 'go', x: p.x > 0.5 ? p.x - 0.09 : p.x + 0.09, y: p.y });
    };
    shut.onclick = () => meet(0);
    const row = el('div'); if (you) row.append(join); row.append(shut);
    card.style.setProperty('--c', chip(c.id));
    card.replaceChildren(el('strong', '', d.p.name), el('p', '', same ? `Also watching ${c.name}` : `Watching ${c.name}`), el('p', '', `${v.artist}, “${v.title}”`), ...(lovesThis(d.p) ? [el('p', '', 'They love this song')] : []), row);
    const r = root.getBoundingClientRect(), t = d.tag.getBoundingClientRect(), half = card.offsetWidth / 2 + 10;
    card.style.left = Math.min(r.width - half, Math.max(half, t.left + t.width / 2 - r.left)) + 'px';
    (join.isConnected ? join : shut).focus({ preventScroll: true });
  }
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') meet(0); });
  function count() {
    const n = people.size;
    $('crowd').textContent = !line || line.readyState !== 1 ? 'Connecting…' : n === 1 && you ? 'Just you so far' : n === 1 ? '1 person dancing' : pitted ? `${n} dancing, ${pitted} moshing` : `${n} people dancing`;
  }

  stage.onclick = (e) => {
    if (e.target.closest('.tag')) return;
    if (met) return meet(0);
    if (!you) return;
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
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; root.classList.toggle('rest', !visible); if (visible) people.forEach(redraw); }).observe(root);
  setInterval(() => { if (visible) { lights(); nextSongs(); } if (Date.now() - lastPing > 25000) { lastPing = Date.now(); if (line?.readyState === 1) line.send('ping'); } }, 200);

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
  $('dress').hidden = $('emotes').hidden = onCastScreen;
  lights(); count(); join();
  return { follow() { say({ t: 'look', ...mine() }); if (sheet.open) fill(); },
    unlove(id) { if (loving === id || people.get(you)?.p.love === id) this.love(''); },
    // Says whether it was sent, so the caller can try again once connected.
    love(v) { loving = v; if (!you || line?.readyState !== 1) return false; say({ t: 'love', v }); return true; } };
}
