// rng.js — seeded random number generation for reproducible runs.
// Every run of Ashen Spire is driven by one seed: the map, the shuffles,
// the enemy intents and the card drafts all draw from streams forked off it,
// so a seed always replays the same climb.

export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class Rng {
  constructor(seed) {
    this.state = (typeof seed === "number" ? seed : hashSeed(seed)) >>> 0;
    if (this.state === 0) this.state = 0x9e3779b9;
  }

  // mulberry32: small, fast, good enough for shuffling a deck.
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  chance(p) {
    return this.next() < p;
  }

  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }

  shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Weighted pick: entries are [value, weight] pairs.
  weighted(pairs) {
    let total = 0;
    for (const [, w] of pairs) total += w;
    let roll = this.next() * total;
    for (const [value, w] of pairs) {
      roll -= w;
      if (roll <= 0) return value;
    }
    return pairs[pairs.length - 1][0];
  }

  // A child stream that does not disturb this one (map gen, drafts, ...).
  fork(label) {
    return new Rng((this.state ^ hashSeed(label)) >>> 0);
  }
}

export function randomSeedText() {
  const words = ["EMBER", "ASH", "CINDER", "PYRE", "SOOT", "FLAME", "COAL", "SPARK"];
  const a = words[Math.floor(Math.random() * words.length)];
  const b = Math.floor(Math.random() * 900 + 100);
  return `${a}-${b}`;
}
