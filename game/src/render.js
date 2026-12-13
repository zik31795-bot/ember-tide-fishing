'use strict';
/* Ember Tide — all drawing: the dawn-to-dusk pier scene on the left
   (sky, water, angler, line, fish) and the ledger panel on the right
   that always shows the clock, the counted catch, the log of what
   each fish sold for, and the tackle shop. UI stays out of the water. */
window.ET = window.ET || {};

(function makeRender() {
  const WATER_Y = ET.WATER_Y;
  const SERIF = 'Georgia, "Times New Roman", serif';
  const SANS = 'Verdana, Geneva, sans-serif';

  // Sky/water palettes across the day: dawn, morning, noon, dusk.
  const KEYS = [
    { f: 0.00, top: [58, 62, 110], hor: [250, 166, 106], wat: [38, 92, 110], deep: [14, 48, 66] },
    { f: 0.28, top: [92, 150, 196], hor: [252, 214, 160], wat: [42, 116, 132], deep: [16, 64, 84] },
    { f: 0.55, top: [84, 162, 214], hor: [205, 236, 238], wat: [36, 128, 142], deep: [14, 72, 92] },
    { f: 0.82, top: [96, 110, 168], hor: [250, 190, 120], wat: [40, 104, 122], deep: [15, 56, 76] },
    { f: 1.00, top: [44, 42, 92], hor: [238, 116, 82], wat: [30, 70, 96], deep: [10, 36, 56] },
  ];
  function palette(frac) {
    let a = KEYS[0]; let b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i += 1) {
      if (frac >= KEYS[i].f && frac <= KEYS[i + 1].f) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    }
    const t = (frac - a.f) / Math.max(0.001, b.f - a.f);
    return { top: ET.mixColor(a.top, b.top, t), hor: ET.mixColor(a.hor, b.hor, t),
      wat: ET.mixColor(a.wat, b.wat, t), deep: ET.mixColor(a.deep, b.deep, t) };
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function text(ctx, str, x, y, font, color, align) {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawSky(ctx, G, pal, t) {
    const frac = ET.dayFrac(G.minutes);
    const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
    grad.addColorStop(0, pal.top);
    grad.addColorStop(0.72, pal.hor);
    grad.addColorStop(1, pal.hor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, ET.SCENE_W, WATER_Y);

    // Sun travelling the arc; a pale moon rises as dusk closes.
    const sunX = 120 + frac * 640;
    const sunY = 408 - Math.sin(frac * Math.PI) * 308;
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
    glow.addColorStop(0, 'rgba(255,214,140,0.85)');
    glow.addColorStop(0.25, 'rgba(255,190,110,0.35)');
    glow.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
    ctx.fillStyle = '#ffe9b8';
    ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff7dd';
    ctx.beginPath(); ctx.arc(sunX, sunY, 20, 0, 7); ctx.fill();
    if (frac > 0.86) {
      ctx.globalAlpha = (frac - 0.86) / 0.14 * 0.9;
      ctx.fillStyle = '#eef2ff';
      ctx.beginPath(); ctx.arc(150, 84, 17, 0, 7); ctx.fill();
      ctx.fillStyle = pal.top;
      ctx.beginPath(); ctx.arc(159, 78, 14, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // Clouds drifting, tinted by the hour.
    ctx.fillStyle = 'rgba(255,244,226,0.55)';
    const clouds = [[150, 92, 1.1], [420, 64, 0.8], [640, 118, 1.25], [790, 70, 0.7], [300, 150, 0.6]];
    for (let i = 0; i < clouds.length; i += 1) {
      const c = clouds[i];
      const cx = ((c[0] + t * (4 + i)) % 1020) - 70;
      const s = c[2];
      ctx.beginPath();
      ctx.ellipse(cx, c[1], 62 * s, 17 * s, 0, 0, 7);
      ctx.ellipse(cx - 38 * s, c[1] + 6 * s, 40 * s, 13 * s, 0, 0, 7);
      ctx.ellipse(cx + 42 * s, c[1] + 7 * s, 44 * s, 12 * s, 0, 0, 7);
      ctx.fill();
    }
    // Birds, far off.
    ctx.strokeStyle = 'rgba(30,40,60,0.65)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const bx = ((i * 173 + t * 13) % 980) - 50;
      const by = 96 + (i % 3) * 34 + Math.sin(t * 2 + i) * 4;
      const flap = Math.sin(t * 7 + i * 2) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 9, by + flap);
      ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 9, by + flap);
      ctx.stroke();
    }
    // Hills in two receding layers.
    for (const layer of [{ base: WATER_Y, amp: 74, col: 'rgba(52,84,92,0.55)', ph: 0.7 },
                         { base: WATER_Y, amp: 46, col: 'rgba(34,66,74,0.8)', ph: 2.4 }]) {
      ctx.fillStyle = layer.col;
      ctx.beginPath();
      ctx.moveTo(0, WATER_Y);
      for (let x = 0; x <= ET.SCENE_W; x += 16) {
        const y = layer.base - layer.amp * (0.45 + 0.4 * Math.sin(x * 0.006 + layer.ph)
          + 0.25 * Math.sin(x * 0.017 + layer.ph * 2));
        ctx.lineTo(x, y);
      }
      ctx.lineTo(ET.SCENE_W, WATER_Y);
      ctx.closePath(); ctx.fill();
    }
  }

  function drawWater(ctx, G, pal, t) {
    const frac = ET.dayFrac(G.minutes);
    const grad = ctx.createLinearGradient(0, WATER_Y, 0, 800);
    grad.addColorStop(0, pal.wat);
    grad.addColorStop(1, pal.deep);
    ctx.fillStyle = grad;
    ctx.fillRect(0, WATER_Y, ET.SCENE_W, 800 - WATER_Y);

    // Sun glitter column.
    const sunX = 120 + frac * 640;
    ctx.strokeStyle = 'rgba(255,214,140,0.5)';
    for (let i = 0; i < 26; i += 1) {
      const y = WATER_Y + 10 + i * 12.5;
      const w = 16 + i * 4.4 + Math.sin(t * 2.4 + i * 1.7) * 12;
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = 0.5 - i * 0.014;
      ctx.beginPath();
      ctx.moveTo(sunX - w / 2 + Math.sin(t * 1.8 + i) * 8, y);
      ctx.lineTo(sunX + w / 2 + Math.cos(t * 1.6 + i) * 8, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // The deep hole is visibly darker water.
    const hole = ctx.createRadialGradient(762, 592, 8, 762, 592, 118);
    hole.addColorStop(0, 'rgba(4,26,42,0.66)');
    hole.addColorStop(1, 'rgba(4,26,42,0)');
    ctx.fillStyle = hole;
    ctx.beginPath(); ctx.ellipse(762, 592, 118, 52, 0, 0, 7); ctx.fill();

    // Ambient fish shadows cruising under the surface.
    for (let i = 0; i < 4; i += 1) {
      const sp = ET.SPECIES[(i * 2 + 1) % ET.SPECIES.length];
      const speed = 16 + i * 5;
      const span = 980;
      let x = ((i * 263 + t * speed) % span) - 50;
      const dir = i % 2 ? -1 : 1;
      if (dir < 0) x = 880 - x;
      const y = 610 + (i % 3) * 54 + Math.sin(t * 0.9 + i * 2) * 8;
      ET.drawFish(ctx, sp, x, y, 58 + i * 9, dir, { t, shadow: true, alpha: 0.5 });
    }

    // Spot rings: where each choice of water actually is.
    ET.SPOTS.forEach((s, i) => {
      const y = WATER_Y + 34 + ET.clamp((s.cx - 330) / 470, 0, 1) * 96;
      const selected = i === G.spotIdx;
      ctx.strokeStyle = selected ? 'rgba(255,205,92,0.95)' : 'rgba(210,240,245,0.4)';
      ctx.lineWidth = selected ? 3 : 2;
      ctx.setLineDash(selected ? [] : [7, 7]);
      ctx.beginPath(); ctx.ellipse(s.cx, y, s.ring, 21, 0, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
      if (selected) {
        ctx.beginPath(); ctx.ellipse(s.cx, y, s.ring - 10 + Math.sin(t * 2.6) * 3, 16, 0, 0, 7);
        ctx.strokeStyle = 'rgba(255,205,92,0.4)'; ctx.stroke();
      }
      const label = s.key + ' · ' + s.name.toUpperCase();
      ctx.font = 'bold 13px ' + SANS;
      const w = ctx.measureText(label).width + 18;
      rr(ctx, s.cx - w / 2, y + 26, w, 22, 11);
      ctx.fillStyle = selected ? 'rgba(120,72,16,0.88)' : 'rgba(8,38,50,0.72)';
      ctx.fill();
      text(ctx, label, s.cx, y + 38, 'bold 13px ' + SANS, selected ? '#ffe9b8' : '#cfe8ec', 'center');
    });

    // Reed bed at the bend.
    ctx.strokeStyle = 'rgba(46,96,62,0.9)';
    for (let i = 0; i < 26; i += 1) {
      const x = 516 + i * 7 + Math.sin(i * 12.9) * 5;
      const hgt = 92 + ((i * 37) % 52);
      const sway = Math.sin(t * 1.4 + i) * 5;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, 596);
      ctx.quadraticCurveTo(x + sway * 0.4, 596 - hgt * 0.6, x + sway, 596 - hgt);
      ctx.stroke();
      if (i % 4 === 1) {
        ctx.fillStyle = '#6d4a26';
        ctx.beginPath(); ctx.ellipse(x + sway, 596 - hgt - 8, 4, 13, sway * 0.02, 0, 7); ctx.fill();
      }
    }

    // Wavelets.
    ctx.strokeStyle = 'rgba(225,248,250,0.28)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 7; row += 1) {
      const y = WATER_Y + 26 + row * 46;
      ctx.beginPath();
      for (let x = 0; x <= ET.SCENE_W; x += 22) {
        const yy = y + Math.sin(x * 0.03 + t * 1.9 + row * 1.6) * 2.6;
        if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // Ripples left by splashes and nibbles.
    for (const r of G.ripples) {
      ctx.strokeStyle = 'rgba(230,250,252,' + Math.max(0, r.life * 0.55) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.16, 0, 0, 7); ctx.stroke();
    }
  }

  function rodTip(G) {
    const bend = G.mode === 'reeling' ? ET.clamp(G.tension / 100, 0, 1.3) * 46
      : G.mode === 'charging' ? G.charge * 18 : 4;
    return { x: 336 - bend * 0.35, y: 356 + bend };
  }

  function drawPierAndAngler(ctx, G, t) {
    // Posts and deck.
    ctx.fillStyle = '#4a3421';
    for (const px of [36, 128, 222]) ctx.fillRect(px, 486, 17, 210);
    ctx.fillStyle = 'rgba(20,50,60,0.35)';
    for (const px of [36, 128, 222]) ctx.fillRect(px, 620, 17, 76);
    const deckGrad = ctx.createLinearGradient(0, 462, 0, 492);
    deckGrad.addColorStop(0, '#8a6238');
    deckGrad.addColorStop(1, '#5f4023');
    ctx.fillStyle = deckGrad;
    ctx.fillRect(0, 462, 292, 26);
    ctx.strokeStyle = 'rgba(40,24,10,0.55)';
    ctx.lineWidth = 2;
    for (let x = 8; x < 292; x += 36) {
      ctx.beginPath(); ctx.moveTo(x, 463); ctx.lineTo(x, 487); ctx.stroke();
    }
    ctx.fillStyle = '#3c2812';
    ctx.fillRect(0, 486, 292, 6);

    // Lantern post with a warm glow that matters more at dusk.
    const frac = ET.dayFrac(G.minutes);
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(66, 300, 10, 164);
    ctx.fillRect(66, 300, 44, 8);
    const lx = 104; const ly = 336 + Math.sin(t * 1.7) * 2;
    const glowA = 0.25 + frac * 0.55;
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 86);
    glow.addColorStop(0, 'rgba(255,196,96,' + glowA + ')');
    glow.addColorStop(1, 'rgba(255,196,96,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 90, ly - 90, 180, 180);
    ctx.strokeStyle = '#2c1e0e'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(104, 308); ctx.lineTo(lx, ly - 20); ctx.stroke();
    rr(ctx, lx - 13, ly - 20, 26, 38, 6);
    ctx.fillStyle = '#2c1e0e'; ctx.fill();
    rr(ctx, lx - 9, ly - 15, 18, 28, 4);
    ctx.fillStyle = '#ffc95e'; ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.ellipse(lx, ly, 4.5, 8 + Math.sin(t * 9) * 1.2, 0, 0, 7); ctx.fill();

    // Bucket and crate waiting for the catch.
    ctx.fillStyle = '#7a4a22';
    ctx.beginPath();
    ctx.moveTo(120, 462); ctx.lineTo(128, 424); ctx.lineTo(162, 424); ctx.lineTo(168, 462);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#96602e'; ctx.fillRect(126, 418, 38, 9);
    ctx.fillStyle = '#5d7d84';
    ctx.beginPath();
    ctx.moveTo(238, 462); ctx.lineTo(242, 430); ctx.lineTo(274, 430); ctx.lineTo(278, 462);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3d565e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(258, 430, 16, Math.PI, 0); ctx.stroke();

    // The angler: silhouette coat, ember scarf, wide hat.
    const ax = 196; const feet = 462;
    const lean = G.mode === 'reeling' ? -6 - G.tension * 0.05 : G.mode === 'charging' ? -G.charge * 8 : 0;
    ctx.strokeStyle = '#1d2b33';
    ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ax - 4, feet - 58); ctx.lineTo(ax - 14, feet - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax + 6, feet - 58); ctx.lineTo(ax + 20, feet - 2); ctx.stroke();
    ctx.fillStyle = '#22363f';
    ctx.beginPath();
    ctx.moveTo(ax - 22, feet - 52);
    ctx.quadraticCurveTo(ax - 26 + lean, feet - 118, ax - 6 + lean, feet - 132);
    ctx.quadraticCurveTo(ax + 18 + lean, feet - 126, ax + 20, feet - 66);
    ctx.quadraticCurveTo(ax + 12, feet - 48, ax - 22, feet - 52);
    ctx.fill();
    ctx.fillStyle = '#e8762c';
    ctx.beginPath();
    ctx.moveTo(ax - 8 + lean, feet - 130);
    ctx.quadraticCurveTo(ax + 14 + lean, feet - 138, ax + 16 + lean, feet - 122);
    ctx.quadraticCurveTo(ax + 2 + lean, feet - 114, ax - 8 + lean, feet - 130);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(ax + 2 + lean, feet - 122);
    ctx.quadraticCurveTo(ax - 16 + lean + Math.sin(t * 2.2) * 4, feet - 96, ax - 8 + lean, feet - 82);
    ctx.quadraticCurveTo(ax + 6 + lean, feet - 98, ax + 10 + lean, feet - 118);
    ctx.fill();
    ctx.fillStyle = '#e8b98d';
    ctx.beginPath(); ctx.arc(ax + 4 + lean, feet - 146, 14, 0, 7); ctx.fill();
    ctx.fillStyle = '#31454e';
    ctx.beginPath(); ctx.ellipse(ax + 4 + lean, feet - 156, 27, 7, -0.06, 0, 7); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(ax - 13 + lean, feet - 156);
    ctx.quadraticCurveTo(ax + 4 + lean, feet - 182, ax + 20 + lean, feet - 156);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8762c';
    ctx.fillRect(ax - 12 + lean, feet - 161, 33, 5);

    // Rod, bent by charge or by the fish.
    const tip = rodTip(G);
    const hand = { x: ax + 26 + lean, y: feet - 104 };
    ctx.strokeStyle = '#2c1e10';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hand.x - 22, hand.y + 16);
    ctx.lineTo(hand.x, hand.y);
    ctx.stroke();
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(hand.x, hand.y);
    ctx.quadraticCurveTo(ET.lerp(hand.x, tip.x, 0.55), ET.lerp(hand.y, tip.y, 0.55) - 16, tip.x, tip.y);
    ctx.stroke();
    ctx.strokeStyle = '#22363f';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(ax + 8 + lean, feet - 118);
    ctx.quadraticCurveTo(ax + 26 + lean, feet - 112, hand.x, hand.y);
    ctx.stroke();
    ctx.fillStyle = '#c9a227';
    ctx.beginPath(); ctx.arc(hand.x + 4, hand.y + 12, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#7a5c10';
    ctx.beginPath(); ctx.arc(hand.x + 4, hand.y + 12, 3.4, 0, 7); ctx.fill();
    return tip;
  }

  function drawLineAndBobber(ctx, G, tip, t) {
    const b = G.bobber;
    if (G.mode === 'idle' || G.mode === 'title' || G.mode === 'dayend') {
      // Line resting: bobber dangling from the tip.
      const sway = Math.sin(t * 1.8) * 5;
      ctx.strokeStyle = 'rgba(240,248,250,0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(tip.x + 8, tip.y + 44, tip.x + sway, tip.y + 82);
      ctx.stroke();
      drawBobber(ctx, tip.x + sway, tip.y + 88, 0);
      return;
    }
    if (G.mode === 'charging') {
      ctx.strokeStyle = 'rgba(240,248,250,0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(tip.x - 26 - G.charge * 30, tip.y + 30, tip.x - 44 - G.charge * 40, tip.y + 66);
      ctx.stroke();
      drawBobber(ctx, tip.x - 44 - G.charge * 40, tip.y + 72, 0);
      return;
    }
    if (G.mode === 'reeling' || G.mode === 'caught') {
      const fx = G.fishX();
      const jump = G.mode === 'reeling'
        ? Math.pow(Math.max(0, Math.sin(G.jumpT)), 1.4) * (G.distance < 9 ? 66 : 34) : 0;
      const fy = WATER_Y + 40 - jump;
      const h = G.hooked;
      const len = h ? Math.min(196, 74 + Math.cbrt(h.kg) * 56) : 110;
      const angle = G.mode === 'reeling' ? Math.cos(G.jumpT) * (jump > 4 ? 0.42 : 0.08) : 0;
      // Taut line, humming with tension.
      const vib = G.mode === 'reeling' ? Math.sin(t * 46) * (G.tension / 100) * 3.2 : 0;
      ctx.strokeStyle = G.tension > 82 ? 'rgba(255,120,90,0.95)' : 'rgba(245,250,252,0.92)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + fx) / 2, (tip.y + fy) / 2 + 14 + vib, fx - len / 2 + 6, fy - 4);
      ctx.stroke();
      if (h) {
        // Wake and spray where the fish fights at the surface.
        ctx.strokeStyle = 'rgba(235,250,252,0.65)';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(fx, WATER_Y + 44, len * 0.62, 11, 0, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(fx, WATER_Y + 44, len * 0.42, 7, 0, 0, 7); ctx.stroke();
        ET.drawFish(ctx, h.sp, fx, fy, len, -1, { t, angle: -angle });
        if (jump > 26) {
          text(ctx, h.sp.name + ' · ' + h.kg.toFixed(1) + ' kg', fx, fy - len * 0.34 - 16,
            'bold 16px ' + SANS, '#fff3d6', 'center');
        }
      }
      return;
    }
    // Casting / waiting / bite: line to the bobber.
    const by = b.y + (b.dip || 0) + (G.mode === 'waiting' ? Math.sin(t * 2.6) * 2.4 : 0);
    ctx.strokeStyle = 'rgba(240,248,250,0.85)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = G.mode === 'casting' ? 6 : 34;
    ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, by) + sag, b.x, by - 8);
    ctx.stroke();
    if (G.mode === 'waiting' || G.mode === 'bite') {
      // Fish shadows circling the bait.
      for (const s of G.shadows) {
        const sx = b.x + Math.cos(s.ang) * s.rad;
        const sy = b.y + 26 + Math.sin(s.ang) * s.rad * 0.24;
        const dir = Math.cos(s.ang + Math.PI / 2) * Math.sign(s.speed) >= 0 ? 1 : -1;
        ET.drawFish(ctx, s.sp, sx, sy, s.len, dir, { t, shadow: true, alpha: 0.62 });
      }
      ctx.strokeStyle = 'rgba(255,233,184,0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(b.x, b.y + 6, 30 + Math.sin(t * 3) * 5, 8, 0, 0, 7); ctx.stroke();
    }
    drawBobber(ctx, b.x, by, G.mode === 'bite' ? 1 : 0);
    if (G.mode === 'bite') {
      const pulse = 1 + Math.sin(t * 16) * 0.14;
      ctx.save();
      ctx.translate(b.x, by - 58);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#e23b2e';
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 3.4; ctx.stroke();
      text(ctx, '!', 0, 2, 'bold 34px ' + SERIF, '#ffffff', 'center');
      ctx.restore();
      // Shrinking strike window ring.
      const remain = 1 - G.biteT / Math.max(0.01, G.biteWindow);
      ctx.strokeStyle = '#ffd968';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(b.x, by - 58, 31, -Math.PI / 2, -Math.PI / 2 + remain * Math.PI * 2);
      ctx.stroke();
    } else if (G.mode === 'waiting' && G.nibbleT > 0) {
      text(ctx, '…nibble…', b.x, by - 44, 'italic bold 17px ' + SERIF, '#ffe9b8', 'center');
    }
  }
  function drawBobber(ctx, x, y, hot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = hot ? '#ff5a3c' : '#e23b2e';
    ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff7ea';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(20,40,50,0.5)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#2c1e10'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -22); ctx.stroke();
    ctx.fillStyle = '#ffd968';
    ctx.beginPath(); ctx.arc(0, -24, 4.4, 0, 7); ctx.fill();
    ctx.restore();
  }

  function drawParticles(ctx, G) {
    for (const p of G.particles) {
      const a = ET.clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      if (p.star) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.x * 0.05);
        ctx.beginPath();
        for (let i = 0; i < 8; i += 1) {
          const r = i % 2 ? p.r * 0.45 : p.r * 1.7;
          const ang = i * Math.PI / 4;
          if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
          else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        ctx.closePath(); ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawSceneHud(ctx, G, t) {
    // Aim marker while choosing the cast.
    if (G.mode === 'idle' || G.mode === 'charging') {
      const power = ET.clamp((G.aimX - 330) / (470 + G.shop.rod * 28), 0, 1);
      const ay = WATER_Y + 34 + power * 96;
      ctx.strokeStyle = 'rgba(255,217,104,0.95)';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(G.aimX, ay, 26, 9, 0, 0, 7); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(G.aimX - 34, ay); ctx.lineTo(G.aimX - 14, ay);
      ctx.moveTo(G.aimX + 14, ay); ctx.lineTo(G.aimX + 34, ay);
      ctx.stroke();
      text(ctx, 'AIM', G.aimX, ay - 24, 'bold 12px ' + SANS, '#ffd968', 'center');
    }
    // Power meter with the sweet spot for the aim point.
    if (G.mode === 'charging' || G.mode === 'idle') {
      const x = 250; const y = 728; const w = 470; const h = 24;
      rr(ctx, x - 12, y - 30, w + 24, 66, 12);
      ctx.fillStyle = 'rgba(7,30,40,0.78)'; ctx.fill();
      text(ctx, G.mode === 'charging' ? 'RELEASE IN THE GOLD TO HIT YOUR AIM' : 'HOLD SPACE / MOUSE TO CHARGE THE CAST',
        x + w / 2, y - 14, 'bold 14px ' + SANS, '#ffe9b8', 'center');
      rr(ctx, x, y, w, h, 8);
      ctx.fillStyle = '#173a46'; ctx.fill();
      const sweet = ET.clamp((G.aimX - 330) / (470 + G.shop.rod * 28), 0, 1);
      ctx.fillStyle = 'rgba(255,205,92,0.85)';
      ctx.fillRect(x + (sweet - 0.055) * w, y, w * 0.11, h);
      if (G.mode === 'charging') {
        const grad = ctx.createLinearGradient(x, 0, x + w, 0);
        grad.addColorStop(0, '#57b06a'); grad.addColorStop(0.65, '#e8b53a'); grad.addColorStop(1, '#e23b2e');
        ctx.fillStyle = grad;
        rr(ctx, x, y, Math.max(10, G.charge * w), h, 8); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,240,210,0.6)'; ctx.lineWidth = 1.6;
      rr(ctx, x, y, w, h, 8); ctx.stroke();
    }
    // Tension meter while reeling: the heart of the fight.
    if (G.mode === 'reeling') {
      const x = 205; const y = 30; const w = 540; const h = 30;
      const max = 100 + G.shop.rod * 14;
      rr(ctx, x - 14, y - 12, w + 28, 92, 14);
      ctx.fillStyle = 'rgba(7,30,40,0.82)'; ctx.fill();
      text(ctx, 'LINE TENSION', x, y + 2, 'bold 15px ' + SANS, '#ffe9b8', 'left');
      text(ctx, G.distance.toFixed(1) + ' m to the pier', x + w, y + 2,
        'bold 15px ' + SANS, '#cfe8ec', 'right');
      rr(ctx, x, y + 16, w, h, 9);
      ctx.fillStyle = '#3d2b2b'; ctx.fill();
      ctx.fillStyle = 'rgba(87,176,106,0.9)';
      ctx.fillRect(x + (30 / max) * w, y + 16, ((72 - 30) / max) * w, h);
      ctx.fillStyle = 'rgba(226,59,46,0.9)';
      ctx.fillRect(x + (86 / max) * w, y + 16, ((max - 86) / max) * w, h);
      const tw = ET.clamp(G.tension / max, 0, 1) * w;
      const grad = ctx.createLinearGradient(x, 0, x + w, 0);
      grad.addColorStop(0, '#ffd968'); grad.addColorStop(0.7, '#f08c2e'); grad.addColorStop(1, '#e23b2e');
      ctx.fillStyle = grad;
      rr(ctx, x, y + 16, Math.max(12, tw), h, 9); ctx.fill();
      ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 2;
      rr(ctx, x, y + 16, w, h, 9); ctx.stroke();
      const hint = G.surge === 'run' ? 'IT RUNS! EASE OFF — LET GO!'
        : G.surge === 'warn' ? 'It is gathering… get ready to ease off'
        : G.holding ? 'Reeling — keep tension in the green'
        : 'HOLD to reel · RELEASE to ease the line';
      text(ctx, hint, x + w / 2, y + 62, 'bold 16px ' + SANS,
        G.surge === 'run' ? '#ff8a70' : '#ffe9b8', 'center');
      // Distance progress.
      const f = 1 - ET.clamp(G.distance / Math.max(1, G.distStart), 0, 1);
      rr(ctx, x, y + 72, w, 7, 4);
      ctx.fillStyle = '#173a46'; ctx.fill();
      ctx.fillStyle = '#57c7b8';
      rr(ctx, x, y + 72, Math.max(6, f * w), 7, 4); ctx.fill();
    }
    if (G.bannerT > 0 && G.banner) {
      const a = ET.clamp(G.bannerT / 0.5, 0, 1);
      ctx.globalAlpha = a;
      ctx.font = 'bold 46px ' + SERIF;
      const w = ctx.measureText(G.banner).width + 56;
      rr(ctx, 440 - w / 2, 118, w, 66, 16);
      ctx.fillStyle = 'rgba(7,30,40,0.8)'; ctx.fill();
      ctx.strokeStyle = '#e8b53a'; ctx.lineWidth = 2.4; ctx.stroke();
      text(ctx, G.banner, 440, 152, 'bold 46px ' + SERIF, '#ffd968', 'center');
      ctx.globalAlpha = 1;
    }
    if (G.messageT > 0 && G.message && G.mode !== 'title') {
      ctx.font = 'bold 16px ' + SANS;
      const w = Math.min(820, ctx.measureText(G.message).width + 40);
      rr(ctx, 440 - w / 2, 634, w, 36, 18);
      ctx.fillStyle = 'rgba(7,30,40,0.8)'; ctx.fill();
      text(ctx, G.message, 440, 653, 'bold 16px ' + SANS, '#f4ecd8', 'center');
    }
  }

  function drawOverlays(ctx, G, t) {
    if (G.mode === 'title') {
      ctx.fillStyle = 'rgba(6,26,36,0.42)';
      ctx.fillRect(0, 0, ET.SCENE_W, 800);
      rr(ctx, 118, 96, 644, 520, 22);
      ctx.fillStyle = 'rgba(9,38,48,0.92)'; ctx.fill();
      ctx.strokeStyle = '#e8b53a'; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, 'EMBER TIDE', 440, 162, 'bold 64px ' + SERIF, '#ffd968', 'center');
      text(ctx, 'one lantern-lit pier · one day that must pay for itself', 440, 206,
        'italic 19px ' + SERIF, '#f4ecd8', 'center');
      ET.drawFish(ctx, ET.speciesById('koi'), 440, 282, 240, 1, { t });
      const lines = [
        'Earn ' + ET.money(ET.RENT) + ' of fish before dusk to pay the pier rent.',
        'Pick a spot (1 · 2 · 3), aim with the mouse, HOLD to charge, release to cast.',
        'Nibbles are lies — strike only when the bobber PLUNGES with a !',
        'Then HOLD to reel in the green, and LET GO when the fish runs,',
        'or the line snaps. Sell every catch, upgrade rod, bait and bobber.',
      ];
      lines.forEach((line, i) => {
        text(ctx, line, 440, 368 + i * 30, '16px ' + SANS, '#e8f0ea', 'center');
      });
      const pulse = 0.75 + Math.sin(t * 3.4) * 0.25;
      ctx.globalAlpha = pulse;
      text(ctx, 'PRESS SPACE OR CLICK TO CAST OFF', 440, 562, 'bold 21px ' + SANS, '#ffd968', 'center');
      ctx.globalAlpha = 1;
    }
    if (G.mode === 'caught' && G.hooked) {
      const h = G.hooked;
      ctx.fillStyle = 'rgba(6,26,36,0.38)';
      ctx.fillRect(0, 0, ET.SCENE_W, 800);
      rr(ctx, 190, 128, 500, 452, 22);
      ctx.fillStyle = 'rgba(250,243,224,0.97)'; ctx.fill();
      ctx.strokeStyle = '#c98a2c'; ctx.lineWidth = 4; ctx.stroke();
      text(ctx, 'CATCH #' + G.catches + ' LOGGED', 440, 170, 'bold 19px ' + SANS, '#8a5c14', 'center');
      // Watery medallion behind the fish.
      const med = ctx.createRadialGradient(440, 282, 10, 440, 282, 150);
      med.addColorStop(0, '#7fc4c9'); med.addColorStop(1, '#2c6b7d');
      ctx.fillStyle = med;
      ctx.beginPath(); ctx.ellipse(440, 282, 196, 96, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#c98a2c'; ctx.lineWidth = 3; ctx.stroke();
      const len = Math.min(304, 150 + Math.cbrt(h.kg) * 82);
      ET.drawFish(ctx, h.sp, 440, 282, len, 1, { t });
      text(ctx, h.sp.name, 440, 412, 'bold 40px ' + SERIF, '#20333c', 'center');
      text(ctx, ET.stars(h.sp.rarity), 440, 448, '24px ' + SANS, '#e8a51c', 'center');
      text(ctx, h.kg.toFixed(2) + ' kg   ·   ' + h.lengthCm + ' cm   ·   sells for ' + ET.money(h.price),
        440, 488, 'bold 22px ' + SANS, '#31525e', 'center');
      text(ctx, 'Day so far: ' + G.catches + ' catches · ' + ET.money(G.earned) + ' earned',
        440, 524, '17px ' + SANS, '#5d7268', 'center');
      text(ctx, 'SPACE / CLICK — back to the water', 440, 556, 'bold 15px ' + SANS, '#8a5c14', 'center');
    }
    if (G.mode === 'dayend') {
      ctx.fillStyle = 'rgba(8,20,40,0.5)';
      ctx.fillRect(0, 0, ET.SCENE_W, 800);
      rr(ctx, 158, 104, 564, 548, 22);
      ctx.fillStyle = 'rgba(9,38,48,0.95)'; ctx.fill();
      ctx.strokeStyle = '#e8b53a'; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, 'DUSK — DAY ' + G.day + ' SETTLED', 440, 156, 'bold 36px ' + SERIF, '#ffd968', 'center');
      text(ctx, G.rentPaid ? 'The pier rent is paid. The lantern stays lit.'
        : 'Short of the ' + ET.money(ET.RENT) + ' rent — the lantern dims, but tomorrow…',
        440, 196, 'italic 18px ' + SERIF, '#f4ecd8', 'center');
      // Grade seal.
      ctx.fillStyle = '#c93b2e';
      ctx.beginPath(); ctx.arc(618, 292, 52, 0, 7); ctx.fill();
      ctx.strokeStyle = '#ffd968'; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, G.grade, 618, 296, 'bold 58px ' + SERIF, '#fff3d6', 'center');
      const rows = [
        ['Catches landed', String(G.catches)],
        ['Total weight', G.totalKg.toFixed(2) + ' kg'],
        ['Day earnings', ET.money(G.earned)],
        ['Coins in pocket', ET.money(G.coins)],
        ['Best fish', G.best ? G.best.sp.name + ' · ' + ET.money(G.best.price) : '—'],
        ['Casts made', String(G.casts)],
      ];
      rows.forEach((row, i) => {
        const y = 252 + i * 44;
        text(ctx, row[0], 226, y, '18px ' + SANS, '#b9d4d8', 'left');
        text(ctx, row[1], 540, y, 'bold 21px ' + SANS, '#ffe9b8', 'right');
        ctx.strokeStyle = 'rgba(255,233,184,0.18)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(226, y + 20); ctx.lineTo(540, y + 20); ctx.stroke();
      });
      if (G.best) ET.drawFish(ctx, G.best.sp, 622, 466, 128, 1, { t });
      text(ctx, 'SPACE — tomorrow (keep your gear)   ·   R — fresh start',
        440, 612, 'bold 16px ' + SANS, '#ffd968', 'center');
    }
    if (G.paused) {
      ctx.fillStyle = 'rgba(6,26,36,0.55)';
      ctx.fillRect(0, 0, ET.SCENE_W, 800);
      text(ctx, 'PAUSED', 440, 380, 'bold 52px ' + SERIF, '#ffd968', 'center');
      text(ctx, 'P to resume', 440, 430, '18px ' + SANS, '#f4ecd8', 'center');
    }
  }

  function drawPanel(ctx, G, t) {
    const x0 = ET.PANEL_X;
    const grad = ctx.createLinearGradient(x0, 0, 1280, 0);
    grad.addColorStop(0, '#10333f');
    grad.addColorStop(1, '#0a2631');
    ctx.fillStyle = grad;
    ctx.fillRect(x0, 0, 400, 800);
    ctx.fillStyle = '#c98a2c';
    ctx.fillRect(x0, 0, 4, 800);
    ctx.fillStyle = 'rgba(255,217,104,0.16)';
    ctx.fillRect(x0 + 4, 0, 2, 800);

    text(ctx, 'EMBER TIDE', 1080, 34, 'bold 33px ' + SERIF, '#ffd968', 'center');
    text(ctx, 'the day ledger · dawn to dusk', 1080, 60, 'italic 14px ' + SERIF, '#b9d4d8', 'center');

    // Counted catch, earnings, coins — always on screen.
    const cards = [
      { label: 'CATCHES', value: String(G.catches), col: '#7fe0c3' },
      { label: 'EARNED', value: ET.money(G.earned), col: '#ffd968' },
      { label: 'COINS', value: ET.money(G.coins), col: '#ffb26b' },
    ];
    cards.forEach((card, i) => {
      const x = 900 + i * 122;
      rr(ctx, x, 76, 116, 62, 12);
      ctx.fillStyle = 'rgba(255,243,214,0.08)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,217,104,0.4)'; ctx.lineWidth = 1.6; ctx.stroke();
      text(ctx, card.label, x + 58, 94, 'bold 12px ' + SANS, '#b9d4d8', 'center');
      text(ctx, card.value, x + 58, 120, 'bold 27px ' + SANS, card.col, 'center');
    });

    // Clock, phase, rent progress.
    const phase = ET.phaseFor(G.minutes);
    text(ctx, ET.clockText(G.minutes) + '  ' + phase.name, 902, 160, 'bold 21px ' + SANS, '#ffe9b8', 'left');
    text(ctx, 'Day ' + G.day + ' · ' + G.casts + ' casts', 1258, 160, '15px ' + SANS, '#b9d4d8', 'right');
    rr(ctx, 900, 174, 360, 9, 5);
    ctx.fillStyle = '#173a46'; ctx.fill();
    const dayGrad = ctx.createLinearGradient(900, 0, 1260, 0);
    dayGrad.addColorStop(0, '#f2a541'); dayGrad.addColorStop(0.5, '#ffe9b8'); dayGrad.addColorStop(1, '#e8762c');
    ctx.fillStyle = dayGrad;
    rr(ctx, 900, 174, Math.max(9, ET.dayFrac(G.minutes) * 360), 9, 5); ctx.fill();

    // Spots.
    ET.SPOTS.forEach((s, i) => {
      const r = ET.UI.spotRows[i];
      const selected = i === G.spotIdx;
      rr(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fillStyle = selected ? 'rgba(232,181,58,0.22)' : 'rgba(255,243,214,0.06)';
      ctx.fill();
      ctx.strokeStyle = selected ? '#e8b53a' : 'rgba(185,212,216,0.35)';
      ctx.lineWidth = selected ? 2.4 : 1.4; ctx.stroke();
      text(ctx, s.key, r.x + 18, r.y + 18, 'bold 16px ' + SANS, selected ? '#ffd968' : '#8fb4ba', 'center');
      text(ctx, s.name, r.x + 38, r.y + 18, 'bold 16px ' + SANS, selected ? '#fff3d6' : '#d8e8ea', 'left');
      text(ctx, s.depth, r.x + r.w - 12, r.y + 18, '13px ' + SANS, '#b9d4d8', 'right');
    });

    // Catch log: what the day was worth, fish by fish.
    text(ctx, 'CATCH LOG', 902, 330, 'bold 15px ' + SANS, '#ffd968', 'left');
    text(ctx, 'rent ' + ET.money(ET.RENT) + ' · ' + Math.min(100, Math.round(G.earned / ET.RENT * 100)) + '%',
      1258, 330, 'bold 14px ' + SANS, G.earned >= ET.RENT ? '#7fe0c3' : '#b9d4d8', 'right');
    rr(ctx, 900, 342, 360, 128, 12);
    ctx.fillStyle = 'rgba(4,22,30,0.55)'; ctx.fill();
    ctx.strokeStyle = 'rgba(185,212,216,0.3)'; ctx.lineWidth = 1.4; ctx.stroke();
    if (!G.log.length) {
      text(ctx, 'No fish yet — the ledger is waiting.', 1080, 392, 'italic 15px ' + SERIF, '#8fb4ba', 'center');
      text(ctx, 'Every catch lands here with its price.', 1080, 418, 'italic 15px ' + SERIF, '#8fb4ba', 'center');
    } else {
      const shown = G.log.slice(-5);
      shown.forEach((entry, i) => {
        const y = 362 + i * 24;
        ET.drawFish(ctx, entry.sp, 941, y, 38, 1, { t: t + i });
        text(ctx, '#' + entry.n + ' ' + entry.sp.name, 968, y, 'bold 14.5px ' + SANS, '#eef4ea', 'left');
        text(ctx, entry.kg.toFixed(2) + ' kg', 1152, y, '14px ' + SANS, '#b9d4d8', 'right');
        text(ctx, ET.money(entry.price), 1250, y, 'bold 15px ' + SANS, '#ffd968', 'right');
      });
    }

    // Tackle shop.
    text(ctx, 'TACKLE SHOP', 902, 494, 'bold 15px ' + SANS, '#ffd968', 'left');
    text(ctx, 'click or Q · W · E', 1258, 494, '13px ' + SANS, '#8fb4ba', 'right');
    ET.SHOP.forEach((item, i) => {
      const r = ET.UI.shopRows[i];
      const level = G.shop[item.id];
      const maxed = level >= 3;
      const price = maxed ? null : item.prices[level];
      const afford = !maxed && G.coins >= price;
      rr(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fillStyle = afford ? 'rgba(232,181,58,0.16)' : 'rgba(255,243,214,0.06)';
      ctx.fill();
      ctx.strokeStyle = afford ? '#e8b53a' : 'rgba(185,212,216,0.32)';
      ctx.lineWidth = afford ? 2.2 : 1.4; ctx.stroke();
      drawShopIcon(ctx, item.icon, r.x + 30, r.y + 25);
      text(ctx, item.name, r.x + 58, r.y + 16, 'bold 16px ' + SANS, '#fff3d6', 'left');
      for (let p = 0; p < 3; p += 1) {
        ctx.fillStyle = p < level ? '#ffd968' : 'rgba(185,212,216,0.3)';
        ctx.beginPath(); ctx.arc(r.x + 196 + p * 16, r.y + 16, 5.4, 0, 7); ctx.fill();
      }
      text(ctx, 'Lv ' + level, r.x + 252, r.y + 16, 'bold 13px ' + SANS, '#b9d4d8', 'left');
      text(ctx, maxed ? item.blurb[3] : item.blurb[level], r.x + 58, r.y + 37,
        '12.5px ' + SANS, '#a9c8cc', 'left');
      rr(ctx, r.x + r.w - 76, r.y + 10, 64, 30, 9);
      ctx.fillStyle = maxed ? 'rgba(127,224,195,0.25)' : afford ? '#e8b53a' : 'rgba(185,212,216,0.18)';
      ctx.fill();
      text(ctx, maxed ? 'MAX' : ET.money(price), r.x + r.w - 44, r.y + 26,
        'bold 15px ' + SANS, afford ? '#33230a' : '#d8e8ea', 'center');
    });

    // Footer: objective and controls.
    text(ctx, G.earned >= ET.RENT
      ? 'Rent covered — now fish for glory.'
      : 'Goal: earn ' + ET.money(ET.RENT) + ' before 19:00 dusk.',
      1080, 692, 'bold 14.5px ' + SANS, G.earned >= ET.RENT ? '#7fe0c3' : '#ffe9b8', 'center');
    const controls = [
      '1·2·3 spot   ←→ / mouse aim   HOLD+release cast',
      'SPACE strike on ! · HOLD reel · release on the run',
      'Q·W·E buy   P pause   M mute   R restart',
    ];
    controls.forEach((line, i) => {
      text(ctx, line, 1080, 720 + i * 24, '13.5px ' + SANS, '#8fb4ba', 'center');
    });
  }
  function drawShopIcon(ctx, icon, x, y) {
    ctx.save();
    ctx.translate(x, y);
    if (icon === 'rod') {
      ctx.strokeStyle = '#e8b53a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-14, 14); ctx.quadraticCurveTo(2, -4, 16, -16); ctx.stroke();
      ctx.strokeStyle = 'rgba(240,248,250,0.8)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(16, -16); ctx.quadraticCurveTo(18, 2, 12, 12); ctx.stroke();
      ctx.fillStyle = '#e23b2e';
      ctx.beginPath(); ctx.arc(12, 14, 4, 0, 7); ctx.fill();
    } else if (icon === 'bait') {
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath(); ctx.ellipse(0, 2, 15, 12, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#c98a2c'; ctx.lineWidth = 2.4;
      for (const off of [-8, 0, 8]) {
        ctx.beginPath(); ctx.moveTo(off, -8); ctx.quadraticCurveTo(off + 3, 2, off, 12); ctx.stroke();
      }
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.arc(-5, -4, 3.4, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = '#e23b2e';
      ctx.beginPath(); ctx.arc(0, 2, 13, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#fff7ea';
      ctx.beginPath(); ctx.arc(0, 2, 13, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = '#2c1e10'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, -19); ctx.stroke();
      const glow = ctx.createRadialGradient(0, -21, 1, 0, -21, 15);
      glow.addColorStop(0, 'rgba(255,217,104,0.95)');
      glow.addColorStop(1, 'rgba(255,217,104,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-16, -37, 32, 32);
      ctx.fillStyle = '#ffd968';
      ctx.beginPath(); ctx.arc(0, -21, 4.6, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  ET.render = function render(ctx, G) {
    const t = G.time;
    const pal = palette(ET.dayFrac(G.minutes));
    drawSky(ctx, G, pal, t);
    drawWater(ctx, G, pal, t);
    const tip = drawPierAndAngler(ctx, G, t);
    drawLineAndBobber(ctx, G, tip, t);
    drawParticles(ctx, G);
    drawSceneHud(ctx, G, t);
    drawOverlays(ctx, G, t);
    drawPanel(ctx, G, t);
  };
})();
