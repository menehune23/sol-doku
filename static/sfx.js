// Synthesized console sounds ("on" for select/add, "write" for entering a value, "off" and "erase" for their reverses): each is a few short layers built with Web Audio, so there are no audio files.
window.SFX = (() => {
  // Key clacks that start write/erase and keypad taps: short, resonant noise bursts like a hard plastic key.
  const CLACK_ON = {"wave":"noise","at":0,"dur":0.014,"filter":["bandpass",2000,4],"attack":0.0005};
  const CLACK_OFF = {"wave":"noise","at":0,"dur":0.016,"filter":["bandpass",1300,4],"attack":0.0005};
  const SOUNDS = {
    on: [
      {"wave":"sine","at":0,"dur":0.06,"f0":660,"gain":0.8908,"attack":0.005,"fm":[60,110]}],
    off: [
      {"wave":"sine","at":0,"dur":0.07,"f0":495,"gain":0.8764,"attack":0.005,"fm":[45,85]}],
    keyOn: [
      {...CLACK_ON,"gain":1.4429},
      {"wave":"sine","at":0.004,"dur":0.06,"f0":660,"gain":0.9018,"attack":0.005,"fm":[60,110]}],
    keyOff: [
      {...CLACK_OFF,"gain":2.4811},
      {"wave":"sine","at":0.004,"dur":0.07,"f0":495,"gain":0.8861,"attack":0.005,"fm":[45,85]}],
    open: [
      {"wave":"sine","at":0,"dur":0.24,"f0":280,"f1":700,"gain":0.6736,"attack":0.04,"rev":true,"am":[30,0.2],"filter":["lowpass",1400,0.7]},
      {"wave":"triangle","at":0,"dur":0.24,"f0":280,"f1":700,"gain":0.3368,"attack":0.04,"rev":true,"am":[30,0.2],"filter":["lowpass",2000,0.7]}],
    dismiss: [
      {"wave":"sine","at":0,"dur":0.24,"f0":700,"f1":280,"gain":0.5898,"attack":0.04,"am":[30,0.2],"filter":["lowpass",1400,0.7]},
      {"wave":"triangle","at":0,"dur":0.24,"f0":700,"f1":280,"gain":0.2949,"attack":0.04,"am":[30,0.2],"filter":["lowpass",2000,0.7]}],
    write: [
      {...CLACK_ON,"gain":0.2737},
      {"wave":"sine","at":0.004,"dur":0.18,"f0":440,"f1":660,"gain":0.4085,"am":[36,0.25],"attack":0.012,"hold":0.04},
      {"wave":"triangle","at":0.004,"dur":0.18,"f0":440,"f1":660,"gain":0.2737,"am":[36,0.25],"filter":["lowpass",2400,0.7],"attack":0.012,"hold":0.04}],
    erase: [
      {...CLACK_OFF,"gain":0.4017},
      {"wave":"sine","at":0.004,"dur":0.18,"f0":440,"f1":294,"gain":0.4141,"am":[36,0.25],"attack":0.012,"hold":0.04},
      {"wave":"triangle","at":0.004,"dur":0.18,"f0":440,"f1":294,"gain":0.2774,"am":[36,0.25],"filter":["lowpass",2400,0.7],"attack":0.012,"hold":0.04}],
    mistake: [
      {"wave":"square","at":0,"dur":0.09,"f0":233,"gain":1.1371,"attack":0.001,"filter":["lowpass",1800,0.7],"am":[60,0.5]},
      {"wave":"square","at":0.11,"dur":0.13,"f0":233,"gain":1.1371,"attack":0.001,"filter":["lowpass",1800,0.7],"am":[60,0.5]}],
    hint: [
      {"wave":"square","at":0.0,"dur":0.025,"f0":2100,"gain":0.6201,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.03,"dur":0.025,"f0":2800,"gain":0.6201,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.06,"dur":0.025,"f0":1900,"gain":0.6201,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.09,"dur":0.025,"f0":3100,"gain":0.6201,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.12,"dur":0.025,"f0":2400,"gain":0.6201,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.15,"dur":0.025,"f0":3400,"gain":0.6201,"attack":0.001,"filter":["lowpass",5000,0.7]}],
    solved: [
      {"wave":"sine","at":0,"dur":0.5,"f0":330,"f1":1320,"gain":0.615,"attack":0.2,"hold":0.12,"am":[28,0.2]},
      {"wave":"triangle","at":0,"dur":0.5,"f0":330,"f1":1320,"gain":0.246,"attack":0.2,"hold":0.12,"am":[28,0.2],"filter":["lowpass",3000,0.7]},
      {"wave":"noise","at":0.25,"dur":0.7,"gain":0.984,"filter":["bandpass",2640,25],"attack":0.08},
      {"wave":"sine","at":0.45,"dur":0.9,"f0":1320,"gain":0.5535,"am":[9,0.3],"attack":0.01},
      {"wave":"sine","at":0.45,"dur":0.6,"f0":1980,"gain":0.1845,"attack":0.01}],
    reset: [
      {"wave":"sine","at":0.12,"dur":0.18,"f0":440,"f1":165,"curve":"in","hold":0.1,"gain":0.3411,"am":[20,0.2],"attack":0.02},
      {"wave":"triangle","at":0.12,"dur":0.18,"f0":440,"f1":165,"curve":"in","hold":0.1,"gain":0.2047,"am":[20,0.2],"filter":["lowpass",2400,0.7],"attack":0.02},
      {"wave":"noise","at":0.47,"dur":0.006,"gain":0.0171,"filter":["bandpass",2400,1.5],"attack":0.0005},
      {"wave":"sine","at":0.48,"dur":0.5,"hold":0.16,"f0":165,"f1":440,"gain":0.307,"am":[24,0.2],"attack":0.12},
      {"wave":"triangle","at":0.48,"dur":0.5,"hold":0.16,"f0":165,"f1":440,"gain":0.1842,"am":[24,0.2],"filter":["lowpass",2400,0.7],"attack":0.12}],
  };
  // When several sounds fire from one action, only the most important plays.
  const RANK = { on: 1, off: 1, keyOn: 1, keyOff: 1, open: 1.2, dismiss: 1.2, write: 1.5, erase: 1.5, hint: 2, reset: 2.5, mistake: 3, solved: 4 };
  const LANE = { open: "sheet", dismiss: "sheet" };
  const PAIR_GAP = { open: 0, dismiss: 0.2 };

  let ctx = null, out = null, noise = null;
  const queued = {};
  // Volume is a 0–100 setting on a squared curve: 100 plays the sounds at their tuned level.
  const level = (v) => (v / 100) ** 2;
  const api = {
    enabled: true, play,
    get volume() { return vol; },
    set volume(v) { vol = v; if (out) out.gain.value = level(v); },
  };
  let vol = 100;

  // Browsers only start audio from a user gesture; "ambient" follows the iPhone silent switch and mixes with music.
  function unlock() {
    if (!api.enabled) return;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {}
      ctx = new AC();
      out = ctx.createGain();
      out.gain.value = level(vol);
      // A limiter keeps loud settings from clipping when sounds overlap.
      const lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -0.5;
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
  }
  ["pointerdown", "touchend", "click", "keydown"].forEach((t) => document.addEventListener(t, unlock, { capture: true, passive: true }));
  // iOS can leave a context silent after backgrounding, so rebuild it on the next tap.
  const drop = () => { if (ctx) { ctx.close().catch(() => {}); ctx = null; } };
  document.addEventListener("visibilitychange", () => { if (document.hidden) drop(); });
  window.addEventListener("pagehide", drop);

  function layer(L, t0, dest = out) {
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
    node.connect(env).connect(dest);
    src.start(t);
    src.stop(end + 0.01);
  }

  function voice(name, t) {
    SOUNDS[name].forEach((L) => layer(L, t));
  }

  function play(name) {
    if (!api.enabled || !SOUNDS[name]) return;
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
      if (main) voice(main, t0);
      if (sheet) voice(sheet, t0 + lag);
    }, 0);
  }


  return api;
})();
