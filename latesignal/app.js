import { seed, channels } from './catalog.js';
import { slots } from './schedule.js';
import { wear, riffle, chip } from './looks.js';
import { setup, follow, inTvView, onCastScreen } from './cast.js';
import { setupFloor } from './floor.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const hhmm = (t) => new Date(t * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

// ---- Station clock: taken from the web server, because visitors' own clocks can be wrong ----
let base = Date.now() / 1000 - performance.now() / 1000;
const now = () => base + performance.now() / 1000;
async function setClock() {
  try {
    let best = null;
    for (let i = 0; i < 2; i++) {
      const t0 = performance.now();
      const r = await fetch(`./?clock=${Date.now()}${i}`, { method: 'HEAD', cache: 'no-store' });
      const t1 = performance.now(), date = Date.parse(r.headers.get('date'));
      if (!date) return;
      // The Date header is in whole seconds, so assume the middle of that second.
      // Don't add the Age header: GitHub Pages already sends the current time in Date, even for cached files.
      const server = date / 1000 + 0.5 - (t0 + t1) / 2000;
      if (!best || t1 - t0 < best.rtt) best = { rtt: t1 - t0, server };
    }
    // Leave an accurate device clock alone: it is finer-grained than the header.
    if (Math.abs(best.server - base) > 1.5) base = best.server;
  } catch { /* offline or header hidden: keep the device clock */ }
}

// ---- Channel state ----
const fromHash = () => channels.find((c) => c.id === location.hash.slice(1));
let saved = null; try { saved = localStorage.getItem('channel'); } catch {}
let channel = fromHash() || channels.find((c) => c.id === saved) || channels[0];
let player = null, ready = false, on = false, loaded = null, cued = null, failed = null, paused = false;
let lastSeek = 0, seekWait = 8, guideKey = '';

function tune(c) {
  if (c !== channel) { channel = c; try { localStorage.setItem('channel', c.id); } catch {} }
  if (fromHash() !== c) history.replaceState(null, '', '#' + c.id);
  wear(c.id);
  follow(c);
  floor.follow();
  resync();
}
function resync() { loaded = cued = failed = null; paused = false; guideKey = ''; tick(); }

// ---- The broadcast loop ----
function tick() {
  const t = now();
  $('clock').textContent = new Date(t * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });
  const [slot, next] = slots(channel, seed, t);
  drawCredit(slot, next, t);
  drawGuide(t);
  if (!on || !ready) return;

  const slotKey = slot.start + slot.video.id;
  if (t >= slot.end) {                                   // between videos: line up the next one
    if (cued !== next.video.id) { cued = next.video.id; failed = null; paused = false; loaded = slotKey; card(null); player.cueVideoById(cued); }
  } else if (loaded !== slotKey) {
    loaded = slotKey; cued = null; failed = null; paused = false; seekWait = 8; lastSeek = t;
    card(null);
    player.loadVideoById({ videoId: slot.video.id, startSeconds: Math.max(0, t - slot.start) });
  } else if (failed === null && !paused && player.getPlayerState() === YT.PlayerState.PLAYING) {
    const target = t - slot.start, drift = target - player.getCurrentTime();
    if (Math.abs(drift) < 2.5) seekWait = 8;
    else if (t - lastSeek > seekWait && target < slot.video.dur - 3) {
      player.seekTo(target + 0.4, true);
      lastSeek = t; seekWait = Math.min(60, seekWait * 2);   // back off on slow connections
    }
  }
  if (failed !== null) card(`Technical difficulties. This video can't be shown where you are. Next one in ${Math.max(1, Math.ceil(slot.next - t))}s.`);
  $('live').classList.toggle('on', !paused);
  $('live').textContent = paused ? 'Back to live' : 'Live';
}

function card(text) {
  $('cardText').hidden = !text; $('cardText').textContent = text || '';
  $('card').hidden = $('noise').hidden = !text;
  $('player').style.visibility = text ? 'hidden' : '';
}

// ---- Player ----
function powerOn() {
  if (on) return;
  on = true; $('power').hidden = true; $('live').hidden = false; card('Tuning in…');
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = () => { card("Couldn't reach YouTube. Check your connection or ad blocker, then reload."); };
  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player('player', {
      width: '100%', height: '100%',
      playerVars: { autoplay: 1, controls: 0, disablekb: 1, playsinline: 1, rel: 0, iv_load_policy: 3, origin: location.origin },
      events: {
        onReady: () => { ready = true; player.setVolume(+$('volume').value); if (muted) player.mute(); tick();
          // On a cast screen nobody can tap play, so if the browser blocks sound, start without it.
          if (onCastScreen) setTimeout(() => { if ([-1, 2, 5].includes(player.getPlayerState())) { setMute(true); player.playVideo(); } }, 5000); },
        onError: (e) => { console.warn('YouTube error', e.data, loaded); if (!cued) { failed = e.data; tick(); } },
        onStateChange: (e) => {
          const wasPaused = paused;
          if (e.data === YT.PlayerState.PAUSED) paused = true;
          if (e.data === YT.PlayerState.PLAYING) { paused = false; if (wasPaused) lastSeek = 0; }
          tick();
        },
      },
    });
  };
  document.head.append(s);
}

let muted = false;
function setMute(m) { muted = m; $('mute').setAttribute('aria-pressed', m); $('mute').title = m ? 'Unmute' : 'Mute'; $('vol').classList.toggle('muted', m); if (ready) m ? player.mute() : player.unMute(); }

// ---- Credits, channel buttons, guide ----
let creditKey = '';
function drawCredit(slot, next, t) {
  const between = t >= slot.end, v = between ? next.video : slot.video, key = channel.id + v.id + between;
  if (key === creditKey) return;
  if (creditKey) riffle(channel.id);                     // the logo changes with every song
  creditKey = key;
  const link = el('a', '', 'Watch on YouTube');
  link.href = `https://www.youtube.com/watch?v=${v.id}`; link.target = '_blank'; link.rel = 'noopener';
  $('credit').replaceChildren(el('p', '', between ? 'Coming up' : 'Now playing'), el('p', 'artist', v.artist), el('p', 'title', `“${v.title}”`), el('p', '', v.year), link);
}

const buttons = channels.map((c, i) => {
  const b = el('button'); b.append(el('b', '', i + 1), el('span', '', c.name)); b.style.setProperty('--c', chip(c.id)); b.onclick = () => tune(c); $('channels').append(b); return b;
});

// The channel-name buttons stay put when listings redraw, so keyboard focus isn't lost.
const guideRows = [null, ...channels].map((c) => {
  const row = el('div', c ? 'row' : 'row times'), name = el(c ? 'button' : 'div', 'name', c ? c.name : 'Guide');
  if (c) name.onclick = () => tune(c);
  row.append(name, el('div', 'track')); $('guide').append(row); return row;
});

function drawGuide(t) {
  const span = innerWidth < 900 && !inTvView() ? 10 * 60 : 24 * 60;
  const step = 300;                                      // time labels every five minutes
  const rows = channels.map((c) => slots(c, seed, t, t + span));
  const from = Math.floor(t / 30) * 30;                  // slide along every 30 seconds
  const spin = inTvView() ? Math.floor(t / 8) : 0;       // TV view has room for three channels, so the guide rolls
  const key = [from, span, spin, inTvView(), channel.id, ...rows.map((r) => r[0].start)].join();
  if (key === guideKey) return;
  guideKey = key;
  buttons.forEach((b, i) => b.setAttribute('aria-current', channels[i] === channel));
  const pos = (x) => Math.max(0, (x - from) / span * 100);
  const place = (e, a, b) => { e.style.left = pos(a) + '%'; e.style.width = pos(b) - pos(a) + '%'; return e; };
  const track = el('div', 'track');
  for (let a = Math.floor(from / step) * step; a < from + span; a += step) {
    const visible = a + step - Math.max(a, from);
    track.append(place(el('span', '', visible > step * 0.6 ? hhmm(a) : ''), a, a + step));
  }
  guideRows[0].lastChild.replaceWith(track);
  rows.forEach((r, i) => {
    const row = guideRows[i + 1], tr = el('div', 'track');
    row.classList.toggle('on', channels[i] === channel);
    const others = channels.length - 1, at = (i - channels.indexOf(channel) + channels.length) % channels.length;
    const place3 = at ? ((at - 1 - spin) % others + others) % others + 1 : 0;   // yours stays on top, the rest take turns
    row.hidden = inTvView() && place3 > 2; row.style.order = inTvView() ? place3 + 1 : '';
    for (const s of r) {
      const b = place(el('div', 'slot'), s.start, s.next);
      b.title = `${hhmm(s.start)}  ${s.video.artist}: ${s.video.title} (${s.video.year})`;
      b.append(el('span', '', s.video.artist), el('span', 't', s.video.title)); tr.append(b);
    }
    row.lastChild.replaceWith(tr);
  });
}

function noise() {
  const x = $('noise').getContext('2d'), im = x.createImageData(160, 90);
  const draw = () => {
    if ($('noise').hidden) return;
    for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.random() * 150; im.data[i + 3] = 255; }
    x.putImageData(im, 0, 0);
  };
  draw();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(draw, 80);
}

// ---- Wiring ----
$('power').onclick = powerOn;
$('live').onclick = () => { if (paused) resync(); };
$('mute').onclick = () => setMute(!muted);
$('volume').oninput = (e) => { if (muted) setMute(false); if (ready) player.setVolume(+e.target.value); };
$('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : $('screen').requestFullscreen?.());
addEventListener('hashchange', () => fromHash() && tune(fromHash()));
addEventListener('keydown', (e) => {
  if (e.target.matches('input') || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
  const i = channels.indexOf(channel), n = channels.length;
  const digit = /^\d$/.test(e.key) ? channels[(+e.key || 10) - 1] : null;      // 0 is channel 10
  if (digit) tune(digit);
  else if (e.key === 'ArrowUp') { e.preventDefault(); tune(channels[(i + 1) % n]); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); tune(channels[(i - 1 + n) % n]); }
  else if (e.key.toLowerCase() === 'm') setMute(!muted);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) setClock().then(tick); });
addEventListener('resize', () => tick());

wear(channel.id);
setup({
  getChannel: () => channel, tuneTo: (id) => { const c = channels.find((x) => x.id === id); if (c) tune(c); },
  onRedraw: () => { guideKey = ''; tick(); }, hush: setMute, powerOn,
});
const floor = setupFloor({ channels, getChannel: () => channel, now, tune, playing: (c) => slots(c, seed, now())[0] });
$('full').hidden = !$('screen').requestFullscreen;         // iPhones don't offer it
noise();
tick();
setClock().then(tick);
setInterval(tick, 500);
setInterval(setClock, 10 * 60 * 1000);
