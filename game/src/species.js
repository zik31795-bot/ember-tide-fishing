'use strict';
/* Ember Tide — the eight fish of the pier, and how each one is drawn.
   Every species has its own silhouette, palette, water it prefers,
   hours it feeds, fight, and price. drawFish renders any of them at
   any size: on the line, on the catch card, or as a shadow below. */
window.ET = window.ET || {};

// spots: [Pier Shallows, Reed Bend, Deep Lantern Hole] preference weights.
// times: [dawn, day, dusk] feeding weights. shape drives the drawing.
ET.SPECIES = [
  { id: 'minnow', name: 'Ember Minnow', shape: 'minnow', rarity: 1,
    kg: [0.08, 0.45], pricePerKg: 22, fight: 0.35,
    spots: [3.2, 1.4, 0.3], times: [2.2, 1.4, 1.6],
    body: '#f2a541', belly: '#ffe3ae', fin: '#d96f26', mark: '#b84e14' },
  { id: 'perch', name: 'Reed Perch', shape: 'perch', rarity: 1,
    kg: [0.3, 1.3], pricePerKg: 24, fight: 0.55,
    spots: [1.6, 3.4, 0.5], times: [1.4, 2.0, 1.2],
    body: '#5d9c59', belly: '#e8f0c8', fin: '#e07b39', mark: '#2e5d3a' },
  { id: 'bream', name: 'Copper Bream', shape: 'bream', rarity: 2,
    kg: [0.7, 2.6], pricePerKg: 20, fight: 0.7,
    spots: [2.2, 2.4, 0.8], times: [1.2, 2.2, 1.0],
    body: '#c47b4a', belly: '#f6d9b8', fin: '#8f4f26', mark: '#7a3f1c' },
  { id: 'pike', name: 'Glass Pike', shape: 'pike', rarity: 3,
    kg: [1.2, 4.2], pricePerKg: 22, fight: 1.15,
    spots: [0.5, 2.6, 1.6], times: [2.4, 0.8, 2.2],
    body: '#9fc6c9', belly: '#eef7f2', fin: '#5d8f96', mark: '#3f6b72' },
  { id: 'catfish', name: 'Lantern Catfish', shape: 'catfish', rarity: 3,
    kg: [1.8, 6.5], pricePerKg: 18, fight: 1.25,
    spots: [0.3, 1.0, 3.2], times: [1.0, 0.5, 2.8],
    body: '#5b5f8a', belly: '#c9cbe0', fin: '#3c3f63', mark: '#2c2e4a' },
  { id: 'eel', name: 'Violet Eel', shape: 'eel', rarity: 4,
    kg: [0.9, 3.4], pricePerKg: 30, fight: 1.35,
    spots: [0.2, 0.9, 3.0], times: [0.7, 0.4, 3.0],
    body: '#7a4fa3', belly: '#d9c2f0', fin: '#4e2d73', mark: '#3a1f57' },
  { id: 'koi', name: 'Sunscale Koi', shape: 'koi', rarity: 4,
    kg: [1.0, 3.8], pricePerKg: 34, fight: 1.05,
    spots: [0.8, 3.0, 0.7], times: [3.0, 0.7, 2.6],
    body: '#f6c453', belly: '#fff3d6', fin: '#e88f2a', mark: '#d95f26' },
  { id: 'monarch', name: 'Cinder Monarch', shape: 'monarch', rarity: 5,
    kg: [4.5, 11.5], pricePerKg: 30, fight: 1.7,
    spots: [0.05, 0.35, 3.4], times: [1.6, 0.25, 3.2],
    body: '#c93b2e', belly: '#ffd9a0', fin: '#7e1d16', mark: '#5c120c' },
];

ET.speciesById = function speciesById(id) {
  return ET.SPECIES.find((s) => s.id === id) || ET.SPECIES[0];
};
ET.stars = function stars(rarity) { return '★'.repeat(rarity) + '☆'.repeat(5 - rarity); };

// Draw one fish centred at (x, y), `len` pixels nose-to-tail, facing
// dir (+1 right, -1 left). opts: {t seconds, alpha, shadow, angle}.
ET.drawFish = function drawFish(ctx, sp, x, y, len, dir, opts) {
  const o = opts || {};
  const t = o.t || 0;
  const wag = Math.sin(t * 9 + x * 0.02) * 0.16;
  const depth = { minnow: 0.30, perch: 0.52, bream: 0.62, pike: 0.26,
    catfish: 0.44, eel: 0.20, koi: 0.46, monarch: 0.54 }[sp.shape] || 0.4;
  const h = len * depth;
  const body = o.shadow ? 'rgba(8,34,44,0.55)' : sp.body;
  const belly = o.shadow ? 'rgba(8,34,44,0.55)' : sp.belly;
  const fin = o.shadow ? 'rgba(8,34,44,0.55)' : sp.fin;
  const mark = o.shadow ? 'rgba(8,34,44,0.55)' : sp.mark;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.angle || 0);
  ctx.scale(dir || 1, 1);
  ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
  const L = len / 2;

  if (sp.shape === 'eel') {
    // A swimming ribbon: thick sine stroke tapering to the tail.
    ctx.lineCap = 'round';
    for (let i = 0; i < 22; i += 1) {
      const f = i / 22;
      const px = L - f * len;
      const py = Math.sin(f * 5.2 - t * 7) * h * 0.85;
      ctx.strokeStyle = i % 5 === 4 ? mark : body;
      ctx.lineWidth = Math.max(2, h * (1 - f * 0.75));
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - len / 22, Math.sin((f + 0.045) * 5.2 - t * 7) * h * 0.85);
      ctx.stroke();
    }
    if (!o.shadow) {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(L - len * 0.06, -h * 0.18, len * 0.028, 0, 7); ctx.fill();
      ctx.fillStyle = '#1c2430';
      ctx.beginPath(); ctx.arc(L - len * 0.05, -h * 0.18, len * 0.015, 0, 7); ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Tail fin, wagging behind the body.
  ctx.save();
  ctx.translate(-L * 0.86, 0);
  ctx.rotate(wag);
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-len * 0.20, -h * 0.62, -len * 0.24, -h * 0.52);
  ctx.quadraticCurveTo(-len * 0.13, 0, -len * 0.24, h * 0.52);
  ctx.quadraticCurveTo(-len * 0.20, h * 0.62, 0, 0);
  ctx.fill();
  ctx.restore();

  // Dorsal fin (the Monarch wears a crown of spines).
  ctx.fillStyle = fin;
  if (sp.shape === 'monarch') {
    ctx.beginPath();
    for (let i = 0; i <= 6; i += 1) {
      const fx = L * 0.45 - i * len * 0.13;
      const fy = -h * (0.42 + 0.30 * Math.sin((i / 6) * Math.PI));
      if (i === 0) ctx.moveTo(fx, -h * 0.3); else ctx.lineTo(fx, fy);
      ctx.lineTo(fx - len * 0.05, -h * 0.34);
    }
    ctx.closePath(); ctx.fill();
  } else if (sp.shape !== 'catfish') {
    ctx.beginPath();
    ctx.moveTo(L * 0.35, -h * 0.38);
    ctx.quadraticCurveTo(-L * 0.1, -h * 0.85, -L * 0.55, -h * 0.30);
    ctx.quadraticCurveTo(-L * 0.1, -h * 0.42, L * 0.35, -h * 0.38);
    ctx.fill();
  }

  // Body: pointed snout for the pike, deep disc for the bream.
  const snout = sp.shape === 'pike' ? 0.16 : 0.02;
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = o.shadow ? body : grad;
  ctx.beginPath();
  ctx.moveTo(L, h * snout);
  ctx.quadraticCurveTo(L * 0.55, -h * 0.52, -L * 0.25, -h * 0.46);
  ctx.quadraticCurveTo(-L * 0.95, -h * 0.30, -L * 0.92, 0);
  ctx.quadraticCurveTo(-L * 0.95, h * 0.30, -L * 0.25, h * 0.46);
  ctx.quadraticCurveTo(L * 0.55, h * 0.52, L, h * snout);
  ctx.fill();

  if (!o.shadow) {
    // Species markings.
    ctx.save();
    ctx.clip();
    if (sp.shape === 'perch' || sp.shape === 'monarch') {
      ctx.fillStyle = mark;
      ctx.globalAlpha *= 0.55;
      for (let i = 0; i < 5; i += 1) {
        const bx = L * 0.45 - i * len * 0.17;
        ctx.beginPath();
        ctx.ellipse(bx, 0, len * 0.045, h * 0.55, 0.18, 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha /= 0.55;
    } else if (sp.shape === 'koi') {
      ctx.fillStyle = mark;
      const patches = [[0.35, -0.18, 0.16], [-0.05, 0.14, 0.20], [-0.45, -0.12, 0.14], [0.62, 0.16, 0.10]];
      for (const p of patches) {
        ctx.beginPath();
        ctx.ellipse(p[0] * len, p[1] * h, p[2] * len * 0.55, p[2] * h * 0.8, 0.4, 0, 7);
        ctx.fill();
      }
    } else if (sp.shape === 'minnow' || sp.shape === 'pike') {
      ctx.strokeStyle = mark;
      ctx.lineWidth = Math.max(1.5, len * 0.02);
      ctx.beginPath();
      ctx.moveTo(L * 0.8, h * 0.05);
      ctx.quadraticCurveTo(0, h * 0.16, -L * 0.85, 0);
      ctx.stroke();
    } else {
      // Scale arcs for bream and catfish.
      ctx.strokeStyle = mark;
      ctx.globalAlpha *= 0.35;
      ctx.lineWidth = 1.4;
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 6; c += 1) {
          ctx.beginPath();
          ctx.arc(L * 0.5 - c * len * 0.16, -h * 0.25 + r * h * 0.25, len * 0.07, 0.2, 2.6);
          ctx.stroke();
        }
      }
      ctx.globalAlpha /= 0.35;
    }
    ctx.restore();

    // Pectoral fin, gill curve, eye, mouth.
    ctx.fillStyle = fin;
    ctx.save();
    ctx.translate(L * 0.28, h * 0.18);
    ctx.rotate(0.7 + wag * 0.8);
    ctx.beginPath();
    ctx.ellipse(-len * 0.07, 0, len * 0.10, h * 0.16, 0, 0, 7);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = mark;
    ctx.lineWidth = Math.max(1.4, len * 0.014);
    ctx.beginPath();
    ctx.arc(L * 0.52, 0, h * 0.42, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(L * 0.72, -h * 0.16, len * 0.045, 0, 7); ctx.fill();
    ctx.fillStyle = '#16202b';
    ctx.beginPath(); ctx.arc(L * 0.74, -h * 0.16, len * 0.024, 0, 7); ctx.fill();
    ctx.strokeStyle = mark;
    ctx.beginPath();
    ctx.arc(L * 0.94, h * 0.10, len * 0.05, 2.6, 4.4);
    ctx.stroke();
    if (sp.shape === 'catfish') {
      ctx.strokeStyle = belly;
      ctx.lineWidth = Math.max(1.6, len * 0.016);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(L * 0.92, h * 0.08 * s);
        ctx.quadraticCurveTo(L * 1.25, h * 0.30 * s, L * 1.05, h * 0.62 * s);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(L * 0.88, h * 0.16 * s);
        ctx.quadraticCurveTo(L * 1.12, h * 0.45 * s, L * 0.86, h * 0.72 * s);
        ctx.stroke();
      }
    }
    if (sp.shape === 'koi' || sp.shape === 'monarch') {
      // Flowing lower fins.
      ctx.fillStyle = fin;
      ctx.globalAlpha *= 0.8;
      ctx.beginPath();
      ctx.moveTo(L * 0.1, h * 0.42);
      ctx.quadraticCurveTo(-L * 0.3, h * 0.95, -L * 0.75, h * 0.72);
      ctx.quadraticCurveTo(-L * 0.35, h * 0.45, L * 0.1, h * 0.42);
      ctx.fill();
      ctx.globalAlpha /= 0.8;
    }
  }
  ctx.restore();
};
