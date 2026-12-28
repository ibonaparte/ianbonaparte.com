// The whole broadcast is a pure function of the clock, so every visitor computes the same answer.
export const GAP = 4;                       // seconds between videos
const EPOCH = Date.UTC(2026, 0, 1) / 1000;
const KEEP_APART = 10;                      // no video repeats within this many slots across a reshuffle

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

function shuffled(videos, seed) {
  const r = rng(seed), a = [...videos];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  // avoid the same artist twice in a row
  const ok = (i) => !a[i] || (i < 1 || a[i].artist !== a[i - 1].artist) && (!a[i + 1] || a[i].artist !== a[i + 1].artist);
  for (let i = 1; i < a.length; i++) {
    if (a[i].artist !== a[i - 1].artist) continue;
    for (let k = 1; k < a.length; k++) {
      const j = (i + k) % a.length;
      [a[i], a[j]] = [a[j], a[i]];
      if (ok(i) && ok(j) && ok(i + 1) && ok(i - 1)) break;
      [a[i], a[j]] = [a[j], a[i]];
    }
  }
  return a;
}

const cache = new Map();
export function cycleOrder(channel, seed, n) {
  const key = `${seed}/${channel.id}/${n}`;
  if (cache.has(key)) return cache.get(key);
  const a = shuffled(channel.videos, key);
  const tail = shuffled(channel.videos, `${seed}/${channel.id}/${n - 1}`).slice(-KEEP_APART);
  const recent = new Set(tail.map((v) => v.id));
  const fits = (i) => {
    const before = i ? a[i - 1] : tail[tail.length - 1];
    return before.artist !== a[i].artist && (!a[i + 1] || a[i + 1].artist !== a[i].artist);
  };
  // Only the front half is changed, so the last few videos always match what the next cycle expects.
  for (let i = 0; i < KEEP_APART; i++) {
    if (!recent.has(a[i].id) && fits(i)) continue;
    for (let j = KEEP_APART; j < a.length - KEEP_APART - 1; j++) {
      if (recent.has(a[j].id)) continue;
      [a[i], a[j]] = [a[j], a[i]];
      if (fits(i) && fits(j)) break;
      [a[i], a[j]] = [a[j], a[i]];
    }
  }
  if (cache.size > 40) cache.clear();
  cache.set(key, a);
  return a;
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
