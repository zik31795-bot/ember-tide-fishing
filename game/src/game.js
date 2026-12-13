'use strict';
/* Ember Tide — game state and rules.
   One lantern-lit pier, one day from dawn to dusk that must pay for
   itself: pick a spot, aim and charge the cast, read the bobber
   through fake nibbles, strike on the plunge, then work the tension
   meter against a fish that surges — land it, log it, sell it, and
   spend the coins on rod, bait and bobber before the light goes. */
window.ET = window.ET || {};

(function main() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed')) || (Date.now() % 1000000000);
  const rng = ET.makeRng(seed);
  const WATER_Y = ET.WATER_Y;

  const G = {
    mode: 'title',           // title|idle|charging|casting|waiting|bite|reeling|caught|dayend
    paused: false, staged: false,
    day: 1, minutes: ET.DAY_START + 25, casts: 0,
    catches: 0, earned: 0, coins: 30, totalKg: 0, best: null, log: [],
    spotIdx: 1, aimX: ET.SPOTS[1].cx, charge: 0, chargeDir: 1,
    bobber: { x: 330, y: 380, vx: 0, vy: 0, tx: 0, ty: 0, dip: 0 },
    castZone: 1, castPower: 0, accurate: false,
    waitT: 0, biteAt: 0, nibbles: [], nibbleT: 0, biteT: 0, biteWindow: 1,
    hooked: null, distance: 0, distStart: 1, tension: 0,
    surge: 'calm', surgeT: 2.5, jumpT: 0, reelClickT: 0,
    shop: { rod: 0, bait: 0, bobber: 0 },
    banner: '', bannerT: 0, message: '', messageT: 0,
    particles: [], ripples: [], shadows: [],
    holding: false, mouse: { x: 600, y: 500 }, time: 0,
    grade: '', rentPaid: false,
  };
  ET.G = G;

  function say(text, secs) { G.message = text; G.messageT = secs || 3.2; }
  function banner(text, secs) { G.banner = text; G.bannerT = secs || 2.4; }
  function spot() { return ET.SPOTS[G.spotIdx]; }
  function tensionMax() { return 100 + G.shop.rod * 14; }
  function biteWindowSecs() { return 0.85 + G.shop.bobber * 0.28; }
  function castReach() { return 470 + G.shop.rod * 28; }
  function powerForX(x) { return ET.clamp((x - 330) / castReach(), 0, 1); }

  function splash(x, y, n, color, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = rng.range(-Math.PI * 0.85, -Math.PI * 0.15);
      const v = rng.range(40, speed || 190);
      G.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: rng.range(0.4, 0.95), maxLife: 0.95, r: rng.range(1.6, 3.6),
        color: color || 'rgba(220,245,250,0.9)', grav: 520 });
    }
    G.ripples.push({ x, y: y + 4, r: 6, max: rng.range(46, 78), life: 1.1 });
  }
  function sparkles(x, y, n) {
    for (let i = 0; i < n; i += 1) {
      G.particles.push({ x: x + rng.range(-70, 70), y: y + rng.range(-46, 30),
        vx: rng.range(-16, 16), vy: rng.range(-46, -12),
        life: rng.range(0.7, 1.6), maxLife: 1.6, r: rng.range(1.8, 3.4),
        color: '#ffd968', grav: -30, star: true });
    }
  }

  function resetDay(keepGear) {
    G.minutes = ET.DAY_START + 25;
    G.casts = 0; G.catches = 0; G.earned = 0; G.totalKg = 0;
    G.best = null; G.log = []; G.hooked = null; G.tension = 0;
    G.banner = ''; G.bannerT = 0;
    if (!keepGear) { G.coins = 30; G.shop = { rod: 0, bait: 0, bobber: 0 }; G.day = 1; }
    G.mode = 'idle';
    say('Dawn on the pier. Earn ' + ET.money(ET.RENT) + ' before dusk pays the rent.', 4.5);
  }

  function selectSpot(i) {
    if (G.mode !== 'idle' && G.mode !== 'title') return;
    G.spotIdx = i;
    G.aimX = ET.SPOTS[i].cx;
    ET.audio.play('click');
    say(ET.SPOTS[i].name + ' — ' + ET.SPOTS[i].hint + '.', 2.6);
  }

  function buy(id) {
    const item = ET.SHOP.find((s) => s.id === id);
    const level = G.shop[id];
    if (level >= 3) { say(item.name + ' is already the best on the pier.', 2.4); ET.audio.play('denied'); return false; }
    const price = item.prices[level];
    if (G.coins < price) {
      say('Need ' + ET.money(price) + ' for the ' + item.name + ' — land another fish.', 2.8);
      ET.audio.play('denied');
      return false;
    }
    G.coins -= price;
    G.shop[id] += 1;
    ET.audio.play('buy');
    banner(item.name + ' → Lv ' + G.shop[id], 1.8);
    say(item.blurb[G.shop[id]] + '.', 3);
    return true;
  }

  function startCharge() {
    if (G.mode !== 'idle') return;
    G.mode = 'charging';
    G.charge = 0; G.chargeDir = 1;
  }
  function releaseCast() {
    if (G.mode !== 'charging') return;
    const power = G.charge;
    G.castPower = power;
    const tx = 330 + power * castReach();
    const ty = WATER_Y + 34 + power * 96 + rng.range(-8, 8);
    G.castZone = tx < 520 ? 0 : (tx < 682 ? 1 : 2);
    G.accurate = Math.abs(tx - spot().cx) <= spot().ring;
    G.bobber = { x: 336, y: 356, vx: 0, vy: 0, tx, ty, dip: 0, t: 0, dur: 0.72 };
    G.mode = 'casting';
    G.casts += 1;
    G.minutes += 9;
    ET.audio.play('cast');
  }
  function landBobber() {
    const b = G.bobber;
    b.x = b.tx; b.y = b.ty;
    splash(b.x, b.y, 16, null, 170);
    ET.audio.play('splash', false);
    const zone = ET.SPOTS[G.castZone];
    const baitMul = 1 - G.shop.bait * 0.16;
    const accMul = G.accurate ? 0.72 : 1.15;
    const phase = ET.phaseFor(G.minutes).idx;
    const timeMul = phase === 1 ? 1.12 : 0.88;
    G.biteAt = rng.range(2.6, 5.6) * zone.biteMul * baitMul * accMul * timeMul;
    G.waitT = 0;
    G.nibbles = [];
    const nNib = rng.int(1, 3);
    for (let i = 0; i < nNib; i += 1) {
      G.nibbles.push(G.biteAt * rng.range(0.25, 0.88));
    }
    G.nibbles.sort((a, b2) => a - b2);
    G.nibbleT = 0;
    G.shadows = [];
    const nShadow = rng.int(2, 4);
    for (let i = 0; i < nShadow; i += 1) {
      G.shadows.push({ sp: rng.pick(ET.SPECIES), ang: rng.range(0, 6.28),
        rad: rng.range(46, 110), speed: rng.range(0.25, 0.6) * (rng.chance(0.5) ? 1 : -1),
        len: rng.range(38, 74) });
    }
    G.mode = 'waiting';
    say(G.accurate
      ? 'Right in the ' + zone.name + ' ring. Watch the bobber…'
      : 'Landed in the ' + zone.name + '. Watch the bobber…', 3);
  }

  function rollFish() {
    const phase = ET.phaseFor(G.minutes).idx;
    const sp = rng.weighted(ET.SPECIES, (s) => {
      let w = s.spots[G.castZone] * s.times[phase];
      if (s.rarity >= 3) w *= 1 + G.shop.bait * 0.45 + (G.accurate ? 0.35 : 0);
      return w;
    });
    const f = Math.pow(rng.next(), 1.55);
    const kg = sp.kg[0] + (sp.kg[1] - sp.kg[0]) * f;
    const lengthCm = Math.round(18 + Math.cbrt(kg) * 34 * rng.range(0.92, 1.1));
    const price = Math.max(3, Math.round(kg * sp.pricePerKg * (1 + sp.rarity * 0.12) * rng.range(0.92, 1.12)));
    return { sp, kg, lengthCm, price };
  }

  function startBite() {
    G.mode = 'bite';
    G.biteT = 0;
    G.biteWindow = biteWindowSecs();
    G.bobber.dip = 16;
    splash(G.bobber.x, G.bobber.y, 12, null, 150);
    ET.audio.play('bite');
  }
  function missBite(text) {
    G.mode = 'idle';
    G.minutes += 6;
    G.shadows = [];
    ET.audio.play('miss');
    say(text, 3.2);
    checkDayEnd();
  }
  function strike() {
    if (G.mode === 'bite') {
      G.hooked = rollFish();
      G.distance = 13 + G.castPower * 17;
      G.distStart = G.distance;
      G.tension = 26;
      G.surge = 'calm';
      G.surgeT = rng.range(1.8, 3.2);
      G.jumpT = 0;
      G.mode = 'reeling';
      splash(G.bobber.x, G.bobber.y, 26, null, 240);
      ET.audio.play('hook');
      ET.audio.play('splash', true);
      banner('HOOKED!', 1.1);
    } else if (G.mode === 'waiting') {
      if (G.nibbleT > 0) {
        // Struck at a fake nibble: the fish spooks and the wait restarts.
        G.waitT = 0;
        G.biteAt = rng.range(3.4, 6.4) * ET.SPOTS[G.castZone].biteMul;
        G.nibbles = [G.biteAt * 0.5];
        G.nibbleT = 0;
        splash(G.bobber.x, G.bobber.y, 8, null, 120);
        ET.audio.play('miss');
        say('That was only a nibble — it spooked. Read the plunge, not the dips.', 3.4);
      } else {
        say('Too soon — nothing is touching it yet.', 2);
        ET.audio.play('click');
      }
    }
  }

  function landFish() {
    const h = G.hooked;
    G.catches += 1;
    G.earned += h.price;
    G.coins += h.price;
    G.totalKg += h.kg;
    const entry = { n: G.catches, sp: h.sp, kg: h.kg, price: h.price, lengthCm: h.lengthCm };
    G.log.push(entry);
    if (!G.best || h.price > G.best.price) G.best = entry;
    G.minutes += 15;
    G.mode = 'caught';
    G.shadows = [];
    splash(300, WATER_Y + 26, 34, null, 280);
    if (h.sp.rarity >= 4) sparkles(440, 330, 42);
    ET.audio.play('splash', true);
    ET.audio.play('catchFanfare', h.sp.rarity >= 4);
    ET.audio.play('coin');
  }
  function snapLine() {
    G.mode = 'idle';
    G.hooked = null;
    G.minutes += 7;
    G.shadows = [];
    ET.audio.play('snap');
    banner('LINE SNAPPED!', 1.8);
    say('Too much tension while it ran. Ease off when it surges.', 3.6);
    checkDayEnd();
  }
  function checkDayEnd() {
    if (G.minutes >= ET.DAY_END && (G.mode === 'idle')) {
      G.minutes = ET.DAY_END;
      G.mode = 'dayend';
      G.rentPaid = G.earned >= ET.RENT;
      G.grade = G.earned >= 340 ? 'S' : G.earned >= 260 ? 'A' : G.earned >= ET.RENT ? 'B' : G.earned >= 110 ? 'C' : 'D';
      ET.audio.play('dayEnd');
    }
  }
  function continueAfterCatch() {
    if (G.mode !== 'caught') return;
    G.hooked = null;
    G.mode = 'idle';
    if (G.minutes >= ET.DAY_END) checkDayEnd();
    else say('Logged. Cast again, switch spots, or spend coins in the shop.', 3);
  }
  function tomorrow() {
    if (G.mode !== 'dayend') return;
    G.day += 1;
    resetDay(true);
    banner('DAY ' + G.day, 2);
  }

  // ---- per-frame rules -------------------------------------------------
  function update(dt) {
    G.time += dt;
    if (G.bannerT > 0) G.bannerT -= dt;
    if (G.messageT > 0) G.messageT -= dt;
    for (const p of G.particles) {
      p.life -= dt;
      p.vy += (p.grav || 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    G.particles = G.particles.filter((p) => p.life > 0);
    for (const r of G.ripples) { r.life -= dt; r.r += dt * 52; }
    G.ripples = G.ripples.filter((r) => r.life > 0);
    if (G.paused || G.staged) return;

    if (G.mode === 'idle' || G.mode === 'waiting' || G.mode === 'reeling') {
      G.minutes += dt * 1.15;
    }

    if (G.mode === 'charging') {
      G.charge += G.chargeDir * dt * 0.85;
      if (G.charge >= 1) { G.charge = 1; G.chargeDir = -1; }
      if (G.charge <= 0) { G.charge = 0; G.chargeDir = 1; }
    } else if (G.mode === 'casting') {
      const b = G.bobber;
      b.t += dt / b.dur;
      const t = Math.min(1, b.t);
      b.x = ET.lerp(336, b.tx, t);
      b.y = ET.lerp(356, b.ty, t) - Math.sin(t * Math.PI) * 150;
      if (t >= 1) landBobber();
    } else if (G.mode === 'waiting') {
      G.waitT += dt;
      if (G.nibbleT > 0) G.nibbleT -= dt;
      G.bobber.dip = G.nibbleT > 0 ? Math.sin((0.45 - G.nibbleT) / 0.45 * Math.PI) * 7 : 0;
      while (G.nibbles.length && G.waitT >= G.nibbles[0]) {
        G.nibbles.shift();
        G.nibbleT = 0.45;
        G.ripples.push({ x: G.bobber.x, y: G.bobber.y + 4, r: 4, max: 34, life: 0.8 });
        ET.audio.play('nibble');
      }
      for (const s of G.shadows) s.ang += s.speed * dt * (G.waitT > G.biteAt * 0.7 ? 1.7 : 1);
      if (G.waitT >= G.biteAt) startBite();
    } else if (G.mode === 'bite') {
      G.biteT += dt;
      G.bobber.dip = 16 + Math.sin(G.time * 22) * 3;
      if (G.biteT >= G.biteWindow) missBite('It stole the bait and vanished. Strike on the plunge!');
    } else if (G.mode === 'reeling') {
      const h = G.hooked;
      const strength = h.sp.fight * ET.SPOTS[G.castZone].risk * (0.75 + h.kg / 9);
      G.surgeT -= dt;
      if (G.surgeT <= 0) {
        if (G.surge === 'calm') { G.surge = 'warn'; G.surgeT = 0.75; }
        else if (G.surge === 'warn') { G.surge = 'run'; G.surgeT = rng.range(1.0, 1.55); ET.audio.play('surge'); }
        else { G.surge = 'calm'; G.surgeT = rng.range(2.0, 3.6) / strength; }
      }
      const green = G.tension >= 30 && G.tension <= 72;
      if (G.holding) {
        G.distance -= (3.1 + G.shop.rod * 0.65) * (green ? 1.3 : 0.85) * dt;
        let rise = (8.5 + strength * 7.5 - G.shop.rod * 1.8);
        if (G.surge === 'run') rise += 30;
        else if (G.surge === 'warn') rise += 7;
        G.tension += rise * dt;
        G.reelClickT -= dt;
        if (G.reelClickT <= 0) { G.reelClickT = 0.09; ET.audio.play('reel'); }
      } else {
        G.tension -= 24 * dt;
        G.distance += (G.surge === 'run' ? 2.5 * strength : 0.28) * dt;
      }
      G.distance = Math.min(G.distance, G.distStart + 4);
      G.tension = Math.max(0, G.tension);
      G.jumpT += dt * (G.distance < 9 ? 2.6 : 1.5);
      if (rng.chance(dt * 7)) {
        const fx = fishX();
        splash(fx, WATER_Y + 30, 5, null, 150);
      }
      if (G.tension >= tensionMax()) snapLine();
      else if (G.distance <= 0) landFish();
    }
    if (G.mode === 'idle') checkDayEnd();
  }

  // Where the hooked fish rides at the surface, for render + splashes.
  function fishX() {
    const f = ET.clamp(G.distance / Math.max(1, G.distStart), 0, 1);
    return 296 + f * (G.bobber.tx - 296);
  }
  G.fishX = fishX;

  // ---- input -----------------------------------------------------------
  function press() {
    ET.audio.init();
    if (G.paused) return;
    if (G.mode === 'title') { resetDay(false); banner('DAY 1 — DAWN', 2); }
    else if (G.mode === 'idle') startCharge();
    else if (G.mode === 'waiting' || G.mode === 'bite') strike();
    else if (G.mode === 'caught') continueAfterCatch();
    else if (G.mode === 'dayend') tomorrow();
  }
  function release() {
    if (G.mode === 'charging') releaseCast();
  }
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) { G.holding = true; press(); }
    } else if (e.code === 'Digit1') selectSpot(0);
    else if (e.code === 'Digit2') selectSpot(1);
    else if (e.code === 'Digit3') selectSpot(2);
    else if (e.code === 'KeyQ') buy('rod');
    else if (e.code === 'KeyW') buy('bait');
    else if (e.code === 'KeyE') buy('bobber');
    else if (e.code === 'ArrowLeft') G.aimX = ET.clamp(G.aimX - 18, 360, 848);
    else if (e.code === 'ArrowRight') G.aimX = ET.clamp(G.aimX + 18, 360, 848);
    else if (e.code === 'KeyP') { G.paused = !G.paused; }
    else if (e.code === 'KeyM') { ET.audio.init(); say(ET.audio.toggleMute() ? 'Sound off.' : 'Sound on.', 1.6); }
    else if (e.code === 'KeyR') { resetDay(false); banner('A FRESH DAY', 1.8); }
    else if (e.code === 'Enter') press();
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') { G.holding = false; release(); }
  });
  function canvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * (1280 / rect.width),
             y: (e.clientY - rect.top) * (800 / rect.height) };
  }
  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPos(e);
    G.mouse = p;
    if (p.x < ET.SCENE_W && (G.mode === 'idle' || G.mode === 'charging')) {
      G.aimX = ET.clamp(p.x, 360, 848);
    }
  });
  canvas.addEventListener('mousedown', (e) => {
    ET.audio.init();
    const p = canvasPos(e);
    for (let i = 0; i < 3; i += 1) {
      if (ET.inRect(p.x, p.y, ET.UI.spotRows[i])) { selectSpot(i); return; }
      if (ET.inRect(p.x, p.y, ET.UI.shopRows[i])) { buy(ET.SHOP[i].id); return; }
    }
    G.holding = true;
    press();
  });
  window.addEventListener('mouseup', () => { G.holding = false; release(); });

  // ---- loop ------------------------------------------------------------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    ET.render(ctx, G);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Debug / staging hook (also what the headless play-test drives).
  window.__game = {
    state() {
      return { mode: G.mode, day: G.day, minutes: Math.round(G.minutes),
        clock: ET.clockText(G.minutes), phase: ET.phaseFor(G.minutes).name,
        casts: G.casts, catches: G.catches, earned: G.earned, coins: G.coins,
        logLength: G.log.length, spot: spot().id, tension: Math.round(G.tension),
        distance: Math.round(G.distance * 10) / 10, surge: G.surge,
        shop: { ...G.shop }, grade: G.grade, rentPaid: G.rentPaid,
        hooked: G.hooked ? G.hooked.sp.name : null, paused: G.paused };
    },
    start() { ET.audio.init(); if (G.mode === 'title') press(); else if (G.mode === 'caught') continueAfterCatch(); else if (G.mode === 'dayend') tomorrow(); },
    restart() { resetDay(false); },
    selectSpot, buy,
    setMinutes(m) { G.minutes = m; },
    giveCoins(n) { G.coins += n; },
    forceBite() { if (G.mode === 'waiting') startBite(); },
    strike,
    internals: G,
    helpers: { splash, sparkles, rollFish, landFish, checkDayEnd, powerForX, tensionMax },
  };
})();
