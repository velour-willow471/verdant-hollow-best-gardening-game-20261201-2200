// Verdant Hollow — small seeded random numbers, so a garden can be rebuilt
// exactly the same way (screenshots, tests) from one seed.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    // A float in [min, max).
    range(min, max) { return min + next() * (max - min); },
    // An integer in [min, max] inclusive.
    int(min, max) { return min + Math.floor(next() * (max - min + 1)); },
    // True with probability p.
    chance(p) { return next() < p; },
    // One element of an array, picked at random.
    pick(items) { return items[Math.floor(next() * items.length)]; },
  };
}
