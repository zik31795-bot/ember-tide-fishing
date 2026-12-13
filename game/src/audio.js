'use strict';
/* Ember Tide — every sound synthesised with WebAudio: cast whoosh,
   splash, nibble plips, the bite plunge, reel clicks, surge strain,
   the catch chime and the snap. Starts on first interaction. */
window.ET = window.ET || {};

ET.audio = (function makeAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  function tone(freqA, freqB, dur, type, vol, delay) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqA, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  function noise(dur, filterFreq, vol, delay, sweepTo) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    filter.Q.value = 0.9;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start(t0);
  }

  const sounds = {
    cast() { noise(0.35, 500, 0.16, 0, 1900); },
    splash(big) { noise(big ? 0.5 : 0.3, big ? 700 : 1100, big ? 0.34 : 0.2, 0, 300); },
    nibble() { tone(880, 620, 0.09, 'sine', 0.10); },
    bite() { tone(1240, 520, 0.16, 'triangle', 0.26); noise(0.22, 900, 0.22, 0, 350); },
    hook() { tone(520, 980, 0.12, 'triangle', 0.2); },
    reel() { tone(1900, 1700, 0.03, 'square', 0.035); },
    surge() { tone(160, 90, 0.4, 'sawtooth', 0.10); },
    snap() { noise(0.12, 2600, 0.3, 0, 700); tone(1400, 300, 0.18, 'square', 0.10); },
    miss() { tone(420, 240, 0.22, 'sine', 0.14); },
    coin() { tone(1320, 1320, 0.07, 'triangle', 0.14); tone(1760, 1760, 0.12, 'triangle', 0.14, 0.07); },
    buy() { tone(880, 880, 0.07, 'triangle', 0.16); tone(1174, 1174, 0.07, 'triangle', 0.16, 0.07); tone(1568, 1568, 0.14, 'triangle', 0.16, 0.14); },
    denied() { tone(220, 180, 0.16, 'square', 0.08); },
    catchFanfare(rare) {
      const base = rare ? [784, 988, 1175, 1568] : [659, 880, 1047];
      base.forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.18, i * 0.09));
      if (rare) tone(2093, 2093, 0.4, 'sine', 0.12, 0.38);
    },
    dayEnd() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.34, 'triangle', 0.16, i * 0.14)); },
    click() { tone(700, 700, 0.04, 'sine', 0.06); },
  };

  return {
    init,
    play(name, arg) { if (sounds[name]) sounds[name](arg); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
  };
})();
