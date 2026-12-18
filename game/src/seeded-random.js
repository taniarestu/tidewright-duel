// seeded-random.js — deterministic randomness for Tidewright Duel.
// Every shuffle, deal and AI tie-break flows through one seeded stream,
// so ?seed=N always replays the same duel and screenshots are stable.

/** Hash a string or number seed into a 32-bit unsigned integer. */
export function hashSeed(seed) {
  const text = String(seed ?? 'tidewright');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Final avalanche so nearby seeds diverge immediately.
  h ^= h >>> 16;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return h >>> 0;
}

/** Mulberry32: tiny, fast, good enough for shuffling a 30-card deck. */
export class SeededRandom {
  constructor(seed) {
    this.state = hashSeed(seed) || 0x9e3779b9;
    this.seedLabel = String(seed ?? 'tidewright');
  }

  /** Next float in [0, 1). */
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Integer in [min, max] inclusive. */
  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  /** Pick one element; returns undefined for an empty list. */
  pick(list) {
    if (!list.length) return undefined;
    return list[Math.floor(this.next() * list.length)];
  }

  /** Fisher-Yates shuffle in place; returns the same array. */
  shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      const tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    return list;
  }

  /** A child stream derived from this one, for AI tie-breaking. */
  fork(label) {
    return new SeededRandom(this.seedLabel + ':' + label + ':' + this.state);
  }
}
