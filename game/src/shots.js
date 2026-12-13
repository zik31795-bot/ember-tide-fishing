'use strict';
/* Deterministic screenshot staging for Ember Tide.
   Each ?shot= scene drives the real game state (real log entries,
   real counters, real fish on the real line) into a representative
   moment, then flags __shotReady for the capture script. */
(function stageShot() {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (!shot) return;

  const api = window.__game;
  const G = api.internals;
  const H = api.helpers;

  function entry(n, id, kg, price, lengthCm) {
    return { n, sp: ET.speciesById(id), kg, price, lengthCm };
  }
  function seedLog(entries, coins) {
    G.log = entries;
    G.catches = entries.length;
    G.earned = entries.reduce((sum, e) => sum + e.price, 0);
    G.totalKg = entries.reduce((sum, e) => sum + e.kg, 0);
    G.best = entries.reduce((best, e) => (!best || e.price > best.price ? e : best), null);
    G.coins = coins;
  }
  const morningLog = [
    entry(1, 'minnow', 0.32, 8, 24),
    entry(2, 'perch', 0.84, 24, 38),
    entry(3, 'bream', 1.62, 39, 47),
    entry(4, 'pike', 2.30, 66, 68),
    entry(5, 'catfish', 3.40, 80, 74),
    entry(6, 'koi', 1.84, 88, 58),
  ];

  try {
    api.start();
    G.banner = ''; G.bannerT = 0; G.message = ''; G.messageT = 0;

    if (shot === 'cover') {
      // Golden hour, sixth fish logged, and the Cinder Monarch itself
      // leaping on the line: water, line, fish, counted catch, log
      // and shop all in one frame.
      seedLog(morningLog, 118);
      G.minutes = 17 * 60 + 24;
      G.casts = 11;
      G.shop = { rod: 1, bait: 1, bobber: 1 };
      G.spotIdx = 2; G.castZone = 2; G.aimX = ET.SPOTS[2].cx;
      G.bobber.tx = 762; G.bobber.ty = 574; G.bobber.x = 762; G.bobber.y = 574;
      G.hooked = { sp: ET.speciesById('monarch'), kg: 7.84, lengthCm: 96, price: 353 };
      G.distance = 7.4; G.distStart = 26; G.tension = 64;
      G.surge = 'run'; G.holding = false;
      G.jumpT = Math.PI / 2;
      G.mode = 'reeling';
      H.splash(G.fishX(), ET.WATER_Y + 42, 30, null, 260);
      H.sparkles(G.fishX(), ET.WATER_Y - 6, 16);
    } else if (shot === 'cast') {
      // Dawn at Reed Bend: the bobber has just plunged, shadows are
      // circling, and the strike window ring is draining.
      seedLog(morningLog.slice(0, 2), 62);
      G.minutes = 7 * 60 + 12;
      G.casts = 4;
      G.shop = { rod: 0, bait: 1, bobber: 0 };
      G.spotIdx = 1; G.castZone = 1; G.aimX = ET.SPOTS[1].cx;
      G.bobber.x = 602; G.bobber.y = 542; G.bobber.tx = 602; G.bobber.ty = 542;
      G.bobber.dip = 16;
      G.mode = 'bite';
      G.biteT = 0.22; G.biteWindow = 0.85;
      G.shadows = [
        { sp: ET.speciesById('perch'), ang: 0.5, rad: 74, speed: 0.5, len: 66 },
        { sp: ET.speciesById('koi'), ang: 2.6, rad: 96, speed: -0.4, len: 78 },
        { sp: ET.speciesById('pike'), ang: 4.4, rad: 58, speed: 0.6, len: 84 },
      ];
      H.splash(602, 548, 14, null, 160);
      G.message = 'The bobber plunges — strike now!';
      G.messageT = 9;
    } else if (shot === 'catch') {
      // Midday settlement card: a Sunscale Koi weighed, priced, logged.
      const log = morningLog.slice(0, 3).concat([entry(4, 'koi', 2.42, 116, 63)]);
      seedLog(log, 149);
      G.minutes = 12 * 60 + 40;
      G.casts = 7;
      G.shop = { rod: 1, bait: 0, bobber: 1 };
      G.spotIdx = 1; G.castZone = 1;
      G.hooked = { sp: ET.speciesById('koi'), kg: 2.42, lengthCm: 63, price: 116 };
      G.bobber.tx = 602; G.bobber.ty = 542;
      G.distance = 0; G.distStart = 22;
      G.mode = 'caught';
      H.sparkles(440, 280, 30);
    } else if (shot === 'shop') {
      // Dusk settlement beside the shop: the whole day, totalled.
      const log = morningLog.concat([
        entry(7, 'eel', 1.96, 82, 88),
        entry(8, 'bream', 2.08, 50, 52),
        entry(9, 'monarch', 5.62, 253, 88),
      ]);
      seedLog(log, 186);
      G.minutes = ET.DAY_END;
      G.casts = 14;
      G.shop = { rod: 2, bait: 2, bobber: 1 };
      G.spotIdx = 2; G.castZone = 2;
      G.mode = 'idle';
      H.checkDayEnd();
    } else {
      return;
    }

    G.staged = true;
    let frames = 0;
    function tick() {
      frames += 1;
      if (frames >= 16) { window.__shotReady = true; return; }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  } catch (err) {
    window.__shotError = String(err && err.stack ? err.stack : err);
  }
})();
