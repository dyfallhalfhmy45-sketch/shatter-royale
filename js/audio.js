/* مؤثرات فقط عبر Web Audio API - لا توجد موسيقى خلفية */
window.SR = window.SR || {};
SR.audio = (() => {
  let ctx = null, master = null, noiseBuf = null, muted = false, volume = 0.7, voices = 0;
  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      apply();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function apply() { if (master) master.gain.value = muted ? 0 : volume; }
  function play(src, dur, vol, delay, filter) {
    const g = ctx.createGain(), t = ctx.currentTime + delay;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    if (filter) { src.connect(filter); filter.connect(g); } else src.connect(g);
    g.connect(master);
    voices++;
    src.onended = () => { voices--; src.disconnect(); g.disconnect(); if (filter) filter.disconnect(); };
    src.start(t); src.stop(t + dur);
  }
  function noise(dur, freq, vol, type = 'bandpass', delay = 0) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    play(s, dur, vol, delay, f);
  }
  function tone(f0, f1, dur, vol, type = 'square', delay = 0) {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, ctx.currentTime + delay);
    o.frequency.exponentialRampToValueAtTime(f1, ctx.currentTime + delay + dur);
    play(o, dur, vol, delay);
  }
  const fx = {
    tear: () => { for (let i = 0; i < 5; i++) noise(0.09, 1800 + Math.random() * 2500, 0.35, 'highpass', i * 0.05); },
    fold: () => { noise(0.6, 350, 0.7, 'lowpass'); tone(140, 45, 0.5, 0.25, 'triangle'); },
    pin: () => { tone(1900, 900, 0.08, 0.2); noise(0.05, 3000, 0.3); },
    step: () => noise(0.06, 500 + Math.random() * 250, 0.22, 'lowpass'),
    launcher: () => { tone(220, 60, 0.22, 0.3, 'sawtooth'); noise(0.18, 900, 0.45); },
    smg: () => { noise(0.05, 2200, 0.3); tone(500, 200, 0.04, 0.12); },
    sniper: () => { tone(1200, 80, 0.3, 0.25, 'sawtooth'); noise(0.12, 3500, 0.35, 'highpass'); },
    glue: () => tone(300, 110, 0.18, 0.3, 'sine'),
    snow: () => noise(0.25, 1400, 0.4, 'lowpass'),
    blade: () => noise(0.14, 4200, 0.4, 'highpass'),
    boom: () => { noise(0.45, 700, 0.8, 'lowpass'); fx.tear(); },
    punch: () => { noise(0.08, 300, 0.8, 'lowpass'); tone(150, 70, 0.08, 0.3, 'sine'); },
    swing: () => noise(0.16, 2600, 0.3),
    parry: () => { tone(2400, 1500, 0.12, 0.25, 'square'); tone(3100, 2000, 0.18, 0.18, 'triangle', 0.02); },
    hit: () => tone(420, 210, 0.07, 0.18, 'triangle'),
    pickup: () => { tone(600, 900, 0.09, 0.18, 'triangle'); tone(900, 1300, 0.09, 0.15, 'triangle', 0.08); },
    warn: () => { tone(660, 640, 0.18, 0.2); tone(660, 640, 0.18, 0.2, 'square', 0.28); },
    reload: () => { noise(0.05, 1500, 0.3); noise(0.05, 2500, 0.3, 'bandpass', 0.15); },
    empty: () => tone(180, 160, 0.05, 0.15),
    click: () => noise(0.04, 2000, 0.25),
    fall: () => tone(700, 90, 0.7, 0.2, 'sine')
  };
  return {
    unlock,
    sfx(name, gain = 1) {
      if (!ctx || muted || gain <= 0 || voices > 24 || !fx[name]) return;
      fx[name]();
    },
    setMuted(m) { muted = !!m; apply(); },
    setVolume(v) { volume = Math.max(0, Math.min(1, +v || 0)); apply(); }
  };
})();
