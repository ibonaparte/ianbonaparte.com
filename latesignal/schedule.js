// The whole broadcast is a pure function of the clock, so every visitor computes the same answer.
export const GAP = 4;                       // seconds between videos
const EPOCH = Date.UTC(2026, 0, 1) / 1000;
const KEEP_APART = 20;                      // no video repeats within this many slots across a reshuffle
const FAR = 20;                             // bands are kept up to this many slots apart, if the channel has enough of them

function rng(text) {                        // string -> repeatable random numbers
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(videos, r) {
  const a = [...videos];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Swaps videos among the first `free` places until the same band is well spread out. `before` is what played just before.
// Only whole numbers are compared, so every browser ends up with the same order.
function spread(a, free, before, r) {
  const count = new Map(), all = [...before, ...a], off = before.length, n = a.length;
  for (const v of a) count.set(v.artist, (count.get(v.artist) || 0) + 1);
  // How far apart a band's videos should be: most of the way to perfectly even, so it still feels random.
  const want = (v) => Math.min(FAR, Math.floor((n * 3) / (count.get(v.artist) * 4)));
  const cost = (i) => {
    let c = 0; const v = all[i], w = want(v);
    for (let d = 1; d <= FAR; d++) for (const o of [all[i - d], all[i + d]]) {
      if (!o) continue;
      if (o.id === v.id && d <= KEEP_APART) c += 1000;
      if (o.artist === v.artist && d < w) c += (w - d) * (w - d);
    }
    return c;
  };
  for (let round = 0; round < 12; round++) {
    let clean = true;
    for (let i = off; i < off + free; i++) {
      if (!cost(i)) continue;
      clean = false;
      for (let tries = 0; tries < 40; tries++) {
        const j = off + Math.floor(r() * free), was = cost(i) + cost(j);
        [all[i], all[j]] = [all[j], all[i]];
        if (cost(i) + cost(j) < was) break;
        [all[i], all[j]] = [all[j], all[i]];
      }
    }
    if (clean) break;
  }
  return all.slice(off);
}

const cache = new Map();
function remember(key, make) {
  if (!cache.has(key)) { if (cache.size > 60) cache.clear(); cache.set(key, make()); }
  return cache.get(key);
}
function draft(channel, key) {
  return remember('draft/' + key, () => { const r = rng(key); return spread(shuffled(channel.videos, r), channel.videos.length, [], r); });
}
export function cycleOrder(channel, seed, n) {
  const key = `${seed}/${channel.id}/${n}`;
  // Only the first half moves here, so the end of a cycle is always the end of its draft, which is what the next one starts from.
  return remember(key, () => spread(draft(channel, key), channel.videos.length >> 1, draft(channel, `${seed}/${channel.id}/${n - 1}`).slice(-FAR), rng(key + '/join')));
}

// Slots from the one on air at `now` (unix seconds) up to `until`.
export function slots(channel, seed, now, until = now) {
  const length = channel.videos.reduce((s, v) => s + v.dur + GAP, 0);
  let n = Math.floor((now - EPOCH) / length);
  let t = EPOCH + n * length;
  const out = [];
  for (; ; n++) {
    for (const video of cycleOrder(channel, seed, n)) {
      const end = t + video.dur;
      if (end + GAP > now) out.push({ video, start: t, end, next: end + GAP });
      t = end + GAP;
      if (t > until && out.length > 1) return out;
    }
  }
}
