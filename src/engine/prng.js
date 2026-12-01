/**
 * Pseudo-Random Number Generator (Mulberry32) & Probabilistic Samplers
 * Ensures 100% deterministic reproducibility given a numeric seed.
 */

export function createPRNG(seed = 1001) {
  let a = (Number(seed) || 1001) >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Inverse CDF sampler for Triangular distribution Tri(min, mode, max)
 */
export function sampleTriangular(rng, min, mode, max) {
  if (max <= min) return min;
  const u = rng();
  const fc = (mode - min) / (max - min);
  if (u < fc) {
    return min + Math.sqrt(u * (max - min) * (mode - min));
  }
  return max - Math.sqrt((1 - u) * (max - min) * (max - mode));
}

/**
 * Bernoulli trial returning true with probability p
 */
export function sampleBernoulli(rng, p) {
  if (p <= 0) return false;
  if (p >= 1) return true;
  return rng() < p;
}
