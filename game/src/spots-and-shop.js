'use strict';
/* Ember Tide — the three fishing spots, the tackle shop, the shape of
   the day, and the fixed panel geometry the mouse clicks against. */
window.ET = window.ET || {};

ET.WATER_Y = 452;          // waterline in the 880px-wide scene
ET.SCENE_W = 880;
ET.PANEL_X = 880;
ET.RENT = 180;             // what the day must earn to pay for the pier
ET.DAY_START = 360;        // 06:00
ET.DAY_END = 1140;         // 19:00

ET.SPOTS = [
  { id: 'shallows', name: 'Pier Shallows', key: '1', cx: 438, ring: 88,
    depth: '2 m · safe', hint: 'minnows & bream, gentle fights',
    biteMul: 0.85, risk: 0.6 },
  { id: 'reed', name: 'Reed Bend', key: '2', cx: 602, ring: 84,
    depth: '4 m · snags', hint: 'perch, pike & dawn koi',
    biteMul: 1.0, risk: 1.0 },
  { id: 'deep', name: 'Deep Lantern Hole', key: '3', cx: 762, ring: 80,
    depth: '9 m · wild', hint: 'catfish, eels & the Monarch',
    biteMul: 1.25, risk: 1.45 },
];

ET.SHOP = [
  { id: 'rod', key: 'Q', name: 'Emberwood Rod', icon: 'rod',
    prices: [40, 90, 170],
    blurb: ['casts farther, line holds more', 'longer casts, stronger line',
      'far casts, near-unbreakable', 'the pier legend itself'] },
  { id: 'bait', key: 'W', name: 'Honeyed Bait', icon: 'bait',
    prices: [35, 80, 150],
    blurb: ['fish find you sooner', 'quicker bites, rarer fish',
      'rare fish come looking', 'the water boils for it'] },
  { id: 'bobber', key: 'E', name: 'Lantern Bobber', icon: 'bobber',
    prices: [30, 70, 130],
    blurb: ['a wider moment to strike', 'nibbles read clearly',
      'the bite window yawns open', 'you cannot miss the plunge'] },
];

// Phase of day from minutes since midnight: index matches species times.
ET.phaseFor = function phaseFor(minutes) {
  if (minutes < 540) return { idx: 0, name: 'DAWN' };
  if (minutes < 990) return { idx: 1, name: minutes < 720 ? 'MORNING' : (minutes < 870 ? 'MIDDAY' : 'AFTERNOON') };
  return { idx: 2, name: 'DUSK' };
};
ET.clockText = function clockText(minutes) {
  const m = Math.max(0, Math.min(1439, Math.floor(minutes)));
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return hh + ':' + mm;
};
ET.dayFrac = function dayFrac(minutes) {
  return ET.clamp((minutes - ET.DAY_START) / (ET.DAY_END - ET.DAY_START), 0, 1);
};

// Panel geometry (panel starts at x=880). render.js draws exactly these
// rectangles and game.js hit-tests them, so what you see is what clicks.
ET.UI = {
  spotRows: [0, 1, 2].map((i) => ({ x: 900, y: 196 + i * 40, w: 360, h: 34 })),
  shopRows: [0, 1, 2].map((i) => ({ x: 900, y: 512 + i * 56, w: 360, h: 50 })),
};
ET.inRect = function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
};
