// Synthesized console sounds: each is a few short layers built with Web Audio, so there are no audio files.
window.SFX = (() => {
  const SOUNDS = {
    select: [
      {"wave":"sine","at":0,"dur":0.03,"f0":1500,"gain":0.36,"attack":0.001,"fm":[90,120]},
      {"wave":"sine","at":0.028,"dur":0.035,"f0":2250,"gain":0.36,"attack":0.001,"fm":[90,120]}],
    deselect: [
      {"wave":"sine","at":0,"dur":0.03,"f0":2250,"gain":0.358,"attack":0.001,"fm":[90,120]},
      {"wave":"sine","at":0.028,"dur":0.035,"f0":1500,"gain":0.358,"attack":0.001,"fm":[90,120]}],
    enter: [
      {"wave":"square","at":0,"dur":0.03,"f0":880,"gain":0.571,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.035,"dur":0.045,"f0":1320,"gain":0.571,"attack":0.001,"filter":["lowpass",5000,0.7]}],
    delete: [
      {"wave":"square","at":0,"dur":0.03,"f0":1320,"gain":0.571,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.035,"dur":0.045,"f0":880,"gain":0.571,"attack":0.001,"filter":["lowpass",5000,0.7]}],
    noteAdd: [
      {"wave":"sine","at":0,"dur":0.018,"f0":3000,"gain":0.302,"attack":0.001},
      {"wave":"sine","at":0.02,"dur":0.02,"f0":3600,"gain":0.302,"attack":0.001}],
    noteRemove: [
      {"wave":"sine","at":0,"dur":0.018,"f0":3600,"gain":0.303,"attack":0.001},
      {"wave":"sine","at":0.02,"dur":0.02,"f0":3000,"gain":0.303,"attack":0.001}],
    mistake: [
      {"wave":"square","at":0,"dur":0.09,"f0":185,"gain":0.655,"attack":0.001,"filter":["lowpass",1400,0.7],"am":[60,0.5]},
      {"wave":"square","at":0.11,"dur":0.13,"f0":185,"gain":0.655,"attack":0.001,"filter":["lowpass",1400,0.7],"am":[60,0.5]}],
    hint: [
      {"wave":"square","at":0.0,"dur":0.025,"f0":2100,"gain":0.41,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.03,"dur":0.025,"f0":2800,"gain":0.41,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.06,"dur":0.025,"f0":1900,"gain":0.41,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.09,"dur":0.025,"f0":3100,"gain":0.41,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.12,"dur":0.025,"f0":2400,"gain":0.41,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.15,"dur":0.025,"f0":3400,"gain":0.41,"attack":0.001,"filter":["lowpass",5000,0.7]}],
    solved: [
      {"wave":"sine","dur":0.7,"f0":160,"f1":1300,"gain":0.8925,"am":[28,0.5],"attack":0.35},
      {"wave":"noise","at":0.3,"dur":0.8,"gain":3.1238,"filter":["bandpass",2600,25],"attack":0.08},
      {"wave":"sine","at":0.62,"dur":0.9,"f0":1300,"gain":0.4463,"am":[9,0.4],"attack":0.02}],
  };
  // When several sounds fire from one action, only the most important plays.
  const RANK = { select: 1, deselect: 1, enter: 2, delete: 2, noteAdd: 2, noteRemove: 2, hint: 3, mistake: 4, solved: 5 };
  let ctx = null, out = null, noise = null, queued = null;
  const api = { enabled: true, play };

  // Browsers only start audio from a user gesture; "ambient" follows the iPhone silent switch and mixes with music.
  function unlock() {
    if (!api.enabled) return;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {}
      ctx = new AC();
      out = ctx.createGain();
      out.gain.value = 0.4;
      out.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  }
  ["pointerdown", "touchend", "keydown"].forEach((t) => document.addEventListener(t, unlock, { capture: true, passive: true }));

  function layer(L, t0) {
    const t = t0 + (L.at || 0), end = t + L.dur, att = L.attack ?? 0.002;
    let src;
    if (L.wave === "noise") {
      src = ctx.createBufferSource();
      src.buffer = noise;
    } else {
      src = ctx.createOscillator();
      src.type = L.wave === "saw" ? "sawtooth" : L.wave;
      src.frequency.setValueAtTime(L.f0, t);
      if (L.f1 && L.f1 !== L.f0) src.frequency.exponentialRampToValueAtTime(L.f1, end);
      if (L.fm) {
        const m = ctx.createOscillator(), mg = ctx.createGain();
        m.frequency.value = L.fm[0];
        mg.gain.value = L.fm[1];
        m.connect(mg).connect(src.frequency);
        m.start(t); m.stop(end);
      }
    }
    let node = src;
    if (L.am) {
      const a = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      a.gain.value = 1 - L.am[1];
      lfo.frequency.value = L.am[0];
      lg.gain.value = L.am[1];
      lfo.connect(lg).connect(a.gain);
      lfo.start(t); lfo.stop(end);
      node = node.connect(a);
    }
    if (L.filter) {
      const f = ctx.createBiquadFilter();
      f.type = L.filter[0];
      f.frequency.value = L.filter[1];
      // Web Audio takes bandpass Q as a ratio but lowpass Q in dB.
      f.Q.value = f.type === "bandpass" ? L.filter[2] : 20 * Math.log10(L.filter[2]);
      node = node.connect(f);
    }
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(L.gain, t + att);
    env.gain.exponentialRampToValueAtTime(L.gain * 0.001, end);
    node.connect(env).connect(out);
    src.start(t);
    src.stop(end + 0.01);
  }

  function play(name) {
    if (!api.enabled || !SOUNDS[name]) return;
    if (queued) {
      if (RANK[name] > RANK[queued]) queued = name;
      return;
    }
    queued = name;
    queueMicrotask(() => {
      const n = queued;
      queued = null;
      unlock();
      if (!ctx || document.hidden) return;
      const t0 = ctx.currentTime + 0.005;
      SOUNDS[n].forEach((L) => layer(L, t0));
    });
  }

  return api;
})();
