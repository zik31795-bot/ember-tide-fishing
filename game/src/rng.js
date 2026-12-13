'use strict';
/* Ember Tide — seeded random helpers.
   One small deterministic generator so screenshot scenes and play-tests
   can replay the same day; normal play seeds from the clock. */
window.ET = window.ET || {};

ET.makeRng = function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(lo, hi) { return lo + next() * (hi - lo); },
    int(lo, hi) { return Math.floor(lo + next() * (hi - lo + 1)); },
    chance(p) { return next() < p; },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    // Weighted pick: items carry a numeric weight from weightOf(item).
    weighted(list, weightOf) {
      let total = 0;
      for (const item of list) total += Math.max(0, weightOf(item));
      let roll = next() * total;
      for (const item of list) {
        roll -= Math.max(0, weightOf(item));
        if (roll <= 0) return item;
      }
      return list[list.length - 1];
    },
  };
};

ET.clamp = function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
ET.lerp = function lerp(a, b, t) { return a + (b - a) * t; };
// Blend two [r,g,b] triples; used for the dawn-to-dusk sky.
ET.mixColor = function mixColor(c1, c2, t) {
  const r = Math.round(ET.lerp(c1[0], c2[0], t));
  const g = Math.round(ET.lerp(c1[1], c2[1], t));
  const b = Math.round(ET.lerp(c1[2], c2[2], t));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
};
ET.money = function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); };
