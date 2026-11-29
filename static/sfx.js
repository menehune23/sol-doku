// Synthesized console sounds ("on" for select/add, "write" for entering a value, "off" and "erase" for their reverses): each is a few short layers built with Web Audio, so there are no audio files.
window.SFX = (() => {
  // Key clacks that start write/erase and keypad taps: short, resonant noise bursts like a hard plastic key.
  const CLACK_ON = {"wave":"noise","at":0,"dur":0.014,"gain":0.8,"filter":["bandpass",2000,4],"attack":0.0005};
  const CLACK_OFF = {"wave":"noise","at":0,"dur":0.016,"gain":1.8,"filter":["bandpass",1300,4],"attack":0.0005};
  const SOUNDS = {
    on: [
      {"wave":"sine","at":0,"dur":0.06,"f0":440,"gain":0.4996,"attack":0.006,"fm":[60,90]}],
    off: [
      {"wave":"sine","at":0,"dur":0.07,"f0":330,"gain":0.6488,"attack":0.006,"fm":[45,70]}],
    // Keypad taps: the on/off blip after the same click that starts write/erase, like a keyboard key.
    keyOn: [
      CLACK_ON,
      {"wave":"sine","at":0.004,"dur":0.06,"f0":440,"gain":0.4996,"attack":0.006,"fm":[60,90]}],
    keyOff: [
      CLACK_OFF,
      {"wave":"sine","at":0.004,"dur":0.07,"f0":330,"gain":0.6488,"attack":0.006,"fm":[45,70]}],
    // Dialog dismissal: a low, muffled falling tone with a gentle throb.
    // Dialog open is dismissal played backwards: a low, muffled tone that swells as it rises.
    open: [
      {"wave":"sine","at":0,"dur":0.3,"f0":90,"f1":450,"gain":0.9168,"attack":0.05,"rev":true,"am":[30,0.5],"filter":["lowpass",600,0.7]},
      {"wave":"triangle","at":0,"dur":0.3,"f0":50,"f1":225,"gain":0.4584,"attack":0.05,"rev":true,"am":[30,0.5],"filter":["lowpass",500,0.7]}],
    dismiss: [
      {"wave":"sine","at":0,"dur":0.3,"f0":450,"f1":90,"gain":0.9168,"attack":0.05,"am":[30,0.5],"filter":["lowpass",600,0.7]},
      {"wave":"triangle","at":0,"dur":0.3,"f0":225,"f1":50,"gain":0.4584,"attack":0.05,"am":[30,0.5],"filter":["lowpass",500,0.7]}],
    write: [
      CLACK_ON,
      {"wave":"sine","at":0.004,"dur":0.22,"f0":230,"f1":380,"gain":1.1916,"am":[36,0.55],"attack":0.018},
      {"wave":"triangle","at":0.004,"dur":0.22,"f0":230,"f1":380,"gain":0.7944,"am":[36,0.55],"filter":["lowpass",1200,0.7],"attack":0.018}],
    erase: [
      CLACK_OFF,
      {"wave":"sine","at":0.004,"dur":0.22,"f0":230,"f1":140,"gain":1.8628,"am":[36,0.55],"attack":0.018},
      {"wave":"triangle","at":0.004,"dur":0.22,"f0":230,"f1":140,"gain":1.2416,"am":[36,0.55],"filter":["lowpass",1200,0.7],"attack":0.018}],
    mistake: [
      {"wave":"square","at":0,"dur":0.09,"f0":185,"gain":0.6584,"attack":0.001,"filter":["lowpass",1400,0.7],"am":[60,0.5]},
      {"wave":"square","at":0.11,"dur":0.13,"f0":185,"gain":0.6584,"attack":0.001,"filter":["lowpass",1400,0.7],"am":[60,0.5]}],
    hint: [
      {"wave":"square","at":0.0,"dur":0.025,"f0":2100,"gain":0.13,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.03,"dur":0.025,"f0":2800,"gain":0.13,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.06,"dur":0.025,"f0":1900,"gain":0.13,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.09,"dur":0.025,"f0":3100,"gain":0.13,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.12,"dur":0.025,"f0":2400,"gain":0.13,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.15,"dur":0.025,"f0":3400,"gain":0.13,"attack":0.001,"filter":["lowpass",5000,0.7]}],
    // Solved: one long rising sweep that fills the 3s wait and fades out as the results dialog opens.
    solved: [
      {"wave":"sine","dur":2.8,"f0":160,"f1":1300,"gain":1.5056,"am":[28,0.5],"attack":0.9}],
    // Reset/New game power cycle: winds down into the scanline, then powers up as the grid springs open.
    reset: [
      {"wave":"sine","at":0.12,"dur":0.18,"f0":200,"f1":75,"curve":"in","hold":0.1,"gain":0.9252,"am":[20,0.4],"attack":0.02},
      {"wave":"triangle","at":0.12,"dur":0.18,"f0":200,"f1":75,"curve":"in","hold":0.1,"gain":0.5552,"am":[20,0.4],"filter":["lowpass",1200,0.7],"attack":0.02},
      {"wave":"noise","at":0.47,"dur":0.006,"gain":0.0464,"filter":["bandpass",1600,1.5],"attack":0.0005},
      {"wave":"sine","at":0.48,"dur":0.56,"hold":0.16,"f0":75,"f1":200,"gain":0.8328,"am":[24,0.45],"attack":0.12},
      {"wave":"triangle","at":0.48,"dur":0.56,"hold":0.16,"f0":75,"f1":200,"gain":0.4996,"am":[24,0.45],"filter":["lowpass",1200,0.7],"attack":0.12}],
  };
  // When several sounds fire from one action, only the most important plays.
  const RANK = { on: 1, off: 1, keyOn: 1, keyOff: 1, open: 1.2, dismiss: 1.2, write: 1.5, erase: 1.5, hint: 2, reset: 2.5, mistake: 3, solved: 4 };
  const LANE = { open: "sheet", dismiss: "sheet" };
  const PAIR_GAP = { open: 0, dismiss: 0.2 };
  let ctx = null, out = null, noise = null;
  const queued = {};
  // Volume is a 0–100 setting on a squared curve: 100 plays the sounds at their tuned level.
  const level = (v) => (v / 100) ** 2;
  let on = true;
  const api = {
    play, hum,
    get enabled() { return on; },
    set enabled(v) { if (v === on) return; on = v; if (on) startHum(); else stopHum(); },
    // When a sound ends, in seconds, so visuals can follow it.
    shape(name) { return { end: Math.max(...SOUNDS[name].map((l) => (l.at || 0) + l.dur)) }; },
    // When a sound started now will reach the speaker, on the performance.now() clock, so visuals can land with it.
    audibleNow() {
      const now = performance.now();
      return ctx && ctx.state === "running" ? Math.min(Math.max(perfAt(ctx.currentTime + 0.005), now), now + 500) : now;
    },
    get volume() { return vol; },
    set volume(v) { vol = v; if (out) out.gain.value = level(v); },
  };
  let vol = 100;

  // Browsers only start audio from a user gesture; "ambient" follows the iPhone silent switch and mixes with music.
  function unlock() {
    if (!on) return;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {}
      ctx = new AC();
      out = ctx.createGain();
      out.gain.value = level(vol);
      // A limiter keeps loud settings from clipping when sounds overlap.
      const lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -3;
      lim.knee.value = 0;
      lim.ratio.value = 20;
      lim.attack.value = 0.002;
      lim.release.value = 0.1;
      // The limiter takes ~2 ms to react, so a soft clipper rounds off any peak above 90% that slips past it.
      const pre = ctx.createGain();
      pre.gain.value = 0.5;
      const clip = ctx.createWaveShaper();
      const curve = new Float32Array(2049);
      for (let i = 0; i < curve.length; i++) {
        const x = 4 * i / (curve.length - 1) - 2, a = Math.abs(x);
        curve[i] = Math.sign(x) * (a <= 0.9 ? a : 0.9 + 0.1 * Math.tanh((a - 0.9) / 0.1));
      }
      clip.curve = curve;
      out.connect(lim).connect(pre).connect(clip).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== "running") {
      ctx.resume().catch(() => {});
      // iOS Safari only starts audio once a sound plays inside a touchend or click.
      const b = ctx.createBufferSource();
      b.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      b.connect(ctx.destination);
      b.start();
    }
    startHum();
  }
  // The solved hum carries on the solved sweep: the same tone and throb, held two and three octaves below its top note.
  // Its level loops through `levels` (0–1, spread over HUM_LOOP seconds) so it flickers with the solved glow.
  // Six nodes in all; it stops whenever sound or the page goes away.
  const HUM_LOOP = 6, HUM_GAIN = 0.12;
  let humWant = null, humNodes = null;
  // `at` is when the loop's start should be heard, on the performance.now() clock.
  function hum(levels, at = performance.now()) {
    stopHum();
    humWant = levels && { levels, at };
    startHum();
  }
  // Maps between the audio clock and performance.now() at the speaker, including output latency.
  function clock() {
    const ts = ctx.getOutputTimestamp?.();
    if (ts && Math.abs(ts.performanceTime - performance.now()) < 1000) return ts;
    return { contextTime: ctx.currentTime, performanceTime: performance.now() + ((ctx.outputLatency || 0) + (ctx.baseLatency || 0)) * 1000 };
  }
  function perfAt(t) { const c = clock(); return c.performanceTime + (t - c.contextTime) * 1000; }
  function startHum() {
    if (!humWant || humNodes || !on || !ctx || document.hidden) return;
    const sweep = SOUNDS.solved[0], [rateHz, depth] = sweep.am, top = sweep.f1;
    // The throb is baked into the level loop; a whole number of throbs per loop keeps it seamless.
    const throbs = Math.round(rateHz * HUM_LOOP);
    const rate = 8000, n = rate * HUM_LOOP, L = humWant.levels, buf = ctx.createBuffer(1, n, rate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) {
      const x = (i / n) * L.length, k = Math.floor(x), f = x - k;
      const throb = 1 - depth + depth * Math.sin(2 * Math.PI * throbs * i / n);
      d[i] = HUM_GAIN * throb * (L[k] + (L[(k + 1) % L.length] - L[k]) * f);
    }
    const hi = ctx.createOscillator(), lo = ctx.createOscillator(), lg = ctx.createGain();
    const g = ctx.createGain(), mod = ctx.createBufferSource(), fade = ctx.createGain();
    hi.frequency.value = top / 4;
    lo.frequency.value = top / 8;
    lg.gain.value = 0.6;
    g.gain.value = 0;
    mod.buffer = buf;
    mod.loop = true;
    mod.connect(g.gain);
    hi.connect(g);
    lo.connect(lg).connect(g);
    g.connect(fade).connect(out);
    const c = clock(), soonest = ctx.currentTime + 0.02;
    let t = c.contextTime + (humWant.at - c.performanceTime) / 1000, offset = 0;
    if (t < soonest) { offset = ((soonest - t) % HUM_LOOP); t = soonest; }
    fade.gain.setValueAtTime(0, t);
    fade.gain.linearRampToValueAtTime(1, t + 0.3);
    hi.start(t);
    lo.start(t);
    mod.start(t, offset);
    humNodes = { srcs: [hi, lo, mod], fade };
  }
  function stopHum() {
    if (!humNodes) return;
    const { srcs, fade } = humNodes;
    humNodes = null;
    if (!ctx) return;
    const t = ctx.currentTime;
    fade.gain.cancelScheduledValues(t);
    fade.gain.setValueAtTime(fade.gain.value, t);
    fade.gain.linearRampToValueAtTime(0, t + 0.15);
    srcs.forEach((x) => x.stop(t + 0.16));
  }


  ["pointerdown", "touchend", "click", "keydown"].forEach((t) => document.addEventListener(t, unlock, { capture: true, passive: true }));
  // iOS can leave a context silent after backgrounding, so rebuild it on the next tap.
  const drop = () => { humNodes = null; if (ctx) { ctx.close().catch(() => {}); ctx = null; } };
  document.addEventListener("visibilitychange", () => { if (document.hidden) drop(); });
  window.addEventListener("pagehide", drop);

  function layer(L, t0) {
    const t = t0 + (L.at || 0), end = t + L.dur, att = L.attack ?? 0.002;
    let src;
    if (L.wave === "noise") {
      src = ctx.createBufferSource();
      src.buffer = noise;
    } else {
      src = ctx.createOscillator();
      src.type = L.wave === "saw" ? "sawtooth" : L.wave;
      if (L.curve !== "in") src.frequency.setValueAtTime(L.f0, t);
      // "in" eases the glide: the pitch holds, then plunges near the end.
      if (L.f1 && L.curve === "in") src.frequency.setValueCurveAtTime(Float32Array.from({ length: 32 }, (_, i) => L.f0 * (L.f1 / L.f0) ** ((i / 31) ** 3)), t, L.dur);
      else if (L.f1 && L.f1 !== L.f0) src.frequency.exponentialRampToValueAtTime(L.f1, end);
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
      f.frequency.setValueAtTime(L.filter[1], t);
      if (L.filter[3]) f.frequency.exponentialRampToValueAtTime(L.filter[3], end);
      // Web Audio takes bandpass Q as a ratio but lowpass Q in dB.
      f.Q.value = f.type === "bandpass" ? L.filter[2] : 20 * Math.log10(L.filter[2]);
      node = node.connect(f);
    }
    const env = ctx.createGain();
    // "rev" plays the envelope backwards: it swells and stops sharply, mirroring a normal fade.
    if (L.rev) {
      env.gain.setValueAtTime(L.gain * 0.001, t);
      env.gain.exponentialRampToValueAtTime(L.gain, end - att);
      env.gain.linearRampToValueAtTime(0, end);
    } else {
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(L.gain, t + att);
      if (L.hold) env.gain.setValueAtTime(L.gain, t + att + L.hold);
      env.gain.exponentialRampToValueAtTime(L.gain * 0.001, end);
    }
    node.connect(env).connect(out);
    src.start(t);
    src.stop(end + 0.01);
  }

  function play(name) {
    if (!on || !SOUNDS[name]) return;
    // Dialog sounds have their own lane, so they layer with button taps instead of replacing them.
    const lane = LANE[name] || "main";
    if (queued.main || queued.sheet) {
      if (!queued[lane] || RANK[name] > RANK[queued[lane]]) queued[lane] = name;
      return;
    }
    queued[lane] = name;
    // A task, not a microtask, so sounds from separate click listeners still meet here.
    setTimeout(() => {
      const { main, sheet } = queued;
      queued.main = queued.sheet = null;
      unlock();
      if (!ctx || document.hidden) return;
      const t0 = ctx.currentTime + 0.005;
      // Taps play instantly; a flutter paired with a tap waits its gap.
      const lag = main && sheet ? PAIR_GAP[sheet] : 0;
      if (main) SOUNDS[main].forEach((L) => layer(L, t0));
      if (sheet) SOUNDS[sheet].forEach((L) => layer(L, t0 + lag));
    }, 0);
  }


  return api;
})();
