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
let floor = null;                                        // set up at the end, once everything it needs is ready
let lastSeek = 0, seekWait = 8, guideKey = '';

function tune(c) {
  if (c !== channel) { channel = c; try { localStorage.setItem('channel', c.id); } catch {} }
  if (fromHash() !== c) history.replaceState(null, '', '#' + c.id);
  wear(c.id);
  follow(c);
  floor.follow();
  resync();
  const list = $('channels'), b = buttons[channels.indexOf(c)].getBoundingClientRect(), box = list.getBoundingClientRect();
  list.scrollTop += Math.min(0, b.top - box.top - 8) + Math.max(0, b.bottom - box.bottom + 8);   // in a small window the list scrolls, so keep this channel in sight
}
function resync() { loaded = cued = failed = null; paused = false; guideKey = ''; tick(); }

// ---- The broadcast loop ----
function tick() {
  const t = now();
  if (comingUp(t)) return;                               // it changed channel, which ran all of this again
  $('clock').textContent = new Date(t * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });
  const [slot, next] = slots(channel, seed, t);
  drawCredit(slot, next, t);
  drawGuide(t);
  if (floor) cheer(slot, t);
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
let creditKey = '', credited = null;
function drawCredit(slot, next, t) {
  const between = t >= slot.end, v = between ? next.video : slot.video, key = channel.id + v.id + between;
  if (key === creditKey) return;
  if (creditKey) riffle(channel.id);                     // the logo changes with every song
  creditKey = key; credited = v; drawHeart();
  const link = el('a', '', 'Watch on YouTube');
  link.href = `https://www.youtube.com/watch?v=${v.id}`; link.target = '_blank'; link.rel = 'noopener';
  $('credit').replaceChildren(el('p', '', between ? 'Coming up' : 'Now playing'), el('p', 'artist', v.artist), el('p', 'title', `“${v.title}”`), el('p', '', v.year), link);
}

// ---- Songs you love, remembered on this device ----
// Your dancer says so when you press the heart, and again each time you're watching when one comes on.
let loved = new Set(); try { loved = new Set(JSON.parse(localStorage.getItem('loved'))); } catch {}
let cheered = '', justLoved = null;                      // the showing already cheered for, and a song whose heart was just pressed
function drawHeart() {
  const is = loved.has(credited.id);
  $('heart').setAttribute('aria-pressed', is); $('heartLabel').textContent = is ? 'You love this song' : 'Love this song';
}
$('heart').onclick = () => toggleLove(credited.id);
function toggleLove(id) {                                // from the heart button or the guide
  if (loved.delete(id)) { if (justLoved === id) justLoved = null; floor.unlove(id); }
  else { loved.add(id); if (id === credited.id) { justLoved = id; cheered = ''; } }
  try { localStorage.setItem('loved', JSON.stringify([...loved])); } catch {}
  drawHeart(); for (const b of $('guide').querySelectorAll('.slot')) b.setAttribute('aria-pressed', loved.has(b.dataset.id));
  tick();
}
function cheer(slot, t) {
  const { id } = slot.video, showing = channel.id + slot.start + id;
  if (t >= slot.end || showing === cheered || !loved.has(id)) return;
  const watching = on && ready && !paused && failed === null;
  if ((watching || justLoved === id) && floor.love(id)) { cheered = showing; justLoved = null; }
}

// ---- A song you love is about to start: say so, and offer to change channel when it does ----
const HEADS_UP = 60;                                     // seconds of warning
let offer = null;                                        // { key, c, slot, yes }: one at a time, soonest first
const declined = new Set();
function comingUp(t) {
  if (offer && t >= offer.slot.start) {
    const { c, slot, yes } = offer;
    declined.add(offer.key); offer = null;
    if (yes && c !== channel && t < slot.end) { drawOffer(t); tune(c); return true; }
  }
  if (offer && !loved.has(offer.slot.video.id)) offer = null;
  if (!offer && on && !onCastScreen && loved.size) {
    for (const c of channels) {
      const slot = slots(c, seed, t)[1], key = c.id + slot.start;
      if (slot.start - t <= HEADS_UP && loved.has(slot.video.id) && !declined.has(key) && !(offer?.slot.start <= slot.start)) offer = { key, c, slot, yes: false };
    }
  }
  drawOffer(t);
}
let offerKey = '';
function drawOffer(t) {
  const box = $('soon'), here = offer?.c === channel, key = offer ? [offer.key, offer.yes, here].join() : '';
  if (offer) {
    const left = Math.max(0, Math.ceil(offer.slot.start - t)), time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    $('soonTime').textContent = here ? `Starts here in ${time}` : offer.yes ? `Switching to ${offer.c.name} in ${time}` : `Starts on ${offer.c.name} in ${time}`;
  }
  if (key === offerKey) return;
  offerKey = key;
  if (!offer) { box.hidden = true; box.hidePopover?.(); return; }
  if (box.hidden) { box.hidden = false; box.showPopover?.(); }
  const v = offer.slot.video;
  box.style.setProperty('--c', chip(offer.c.id));
  $('soonWhat').textContent = 'A song you love is coming up';
  $('soonTitle').textContent = `“${v.title}”`; $('soonArtist').textContent = v.artist;
  $('soonYes').textContent = 'Switch when it starts'; $('soonYes').hidden = here || offer.yes;
  $('soonNo').textContent = here ? 'OK' : offer.yes ? 'Cancel' : 'No thanks';
}
$('soonYes').onclick = () => { if (offer) offer.yes = true; drawOffer(now()); $('soonNo').focus({ preventScroll: true }); };
$('soonNo').onclick = () => { if (offer) declined.add(offer.key); offer = null; tick(); };
// Full screen covers anything opened before it, so open the box again on top
document.addEventListener('fullscreenchange', () => { const box = $('soon'); if (!box.hidden) { box.hidePopover?.(); box.showPopover?.(); } });

$('channels').style.cssText = `--half:${Math.ceil(channels.length / 2)};--third:${Math.ceil(channels.length / 3)}`;   // rows for two or three columns
const buttons = channels.map((c, i) => {
  const b = el('button'); b.append(el('b', '', i + 1), el('span', '', c.name)); b.style.setProperty('--c', chip(c.id)); b.onclick = () => tune(c); $('channels').append(b); return b;
});

// The channel-name buttons stay put when listings redraw, so keyboard focus isn't lost.
const guideRows = [null, ...channels].map((c) => {
  const row = el('div', c ? 'row' : 'row times'), name = el(c ? 'button' : 'div', 'name', c ? c.name : 'Guide');
  if (c) name.onclick = () => tune(c);
  row.append(name, el('div', 'track')); $('guide').append(row); return row;
});

$('guide').append(el('p', 'hint', 'Press any song to love it. You\'ll get a heads-up before it starts.'));

function drawGuide(t) {
  const span = innerWidth < 900 && !inTvView() ? 10 * 60 : 24 * 60;
  const step = 300;                                      // time labels every five minutes
  const rows = channels.map((c) => slots(c, seed, t, t + span));
  const from = Math.floor(t / 30) * 30;                  // slide along every 30 seconds
  const spin = inTvView() ? Math.floor(t / 8) : 0;       // TV view has room for three channels, so the guide rolls
  const key = [from, span, spin, inTvView(), channel.id, ...rows.map((r) => r[0].start)].join();
  if (key === guideKey) return;
  guideKey = key;
  const focused = document.activeElement?.dataset.slot;  // redrawing replaces the songs, so put keyboard focus back after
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
      const b = place(el('button', 'slot'), s.start, s.next), { id } = s.video, heart = el('i');
      b.title = `${hhmm(s.start)}  ${s.video.artist}: ${s.video.title} (${s.video.year})`;
      b.setAttribute('aria-label', `Love ${s.video.title} by ${s.video.artist}, ${hhmm(s.start)}`); b.setAttribute('aria-pressed', loved.has(id));
      b.dataset.id = id; b.dataset.slot = channels[i].id + s.start; b.onclick = () => toggleLove(id);
      heart.innerHTML = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20.500Q1 12.500 2 7q1.200-5 5.500-5Q10.500 2 12 5.500 13.500 2 16.500 2 20.800 2 22 7q1 5.500-10 13.500z" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round"/></svg>';
      b.append(el('span', '', s.video.artist), el('span', 't', s.video.title), heart); tr.append(b);
    }
    row.lastChild.replaceWith(tr);
  });
  if (focused) $('guide').querySelector(`[data-slot="${focused}"]`)?.focus({ preventScroll: true });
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
floor = setupFloor({ channels, getChannel: () => channel, now, tune, playing: (c) => slots(c, seed, now())[0] });
$('heart').hidden = onCastScreen;                          // nobody can press it there
$('full').hidden = !$('screen').requestFullscreen;         // iPhones don't offer it
noise();
tick();
setClock().then(tick);
setInterval(tick, 500);
setInterval(setClock, 10 * 60 * 1000);
