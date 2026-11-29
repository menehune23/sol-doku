// Synthesized console sounds ("on" for select/add, "write" for entering a value, "off" and "erase" for their reverses): each is a few short layers built with Web Audio, so there are no audio files.
window.SFX = (() => {
  // Key clacks that start write/erase and keypad taps: short, resonant noise bursts like a hard plastic key.
  const CLACK_ON = {"wave":"noise","at":0,"dur":0.014,"gain":0.3584,"filter":["bandpass",2000,4],"attack":0.0005};
  const CLACK_OFF = {"wave":"noise","at":0,"dur":0.016,"gain":0.8064,"filter":["bandpass",1300,4],"attack":0.0005};
  const SOUNDS = {
    on: [
      {"wave":"sine","at":0,"dur":0.06,"f0":440,"gain":0.2238,"attack":0.006,"fm":[60,90]}],
    off: [
      {"wave":"sine","at":0,"dur":0.07,"f0":330,"gain":0.2907,"attack":0.006,"fm":[45,70]}],
    // Keypad taps: the on/off blip after the same click that starts write/erase, like a keyboard key.
    keyOn: [
      CLACK_ON,
      {"wave":"sine","at":0.004,"dur":0.06,"f0":440,"gain":0.2238,"attack":0.006,"fm":[60,90]}],
    keyOff: [
      CLACK_OFF,
      {"wave":"sine","at":0.004,"dur":0.07,"f0":330,"gain":0.2907,"attack":0.006,"fm":[45,70]}],
    // Dialog dismissal: a low, muffled falling tone with a gentle throb.
    // Dialog open is dismissal played backwards: a low, muffled tone that swells as it rises.
    open: [
      {"wave":"sine","at":0,"dur":0.3,"f0":90,"f1":450,"gain":0.4107,"attack":0.05,"rev":true,"am":[30,0.5],"filter":["lowpass",600,0.7]},
      {"wave":"triangle","at":0,"dur":0.3,"f0":50,"f1":225,"gain":0.2054,"attack":0.05,"rev":true,"am":[30,0.5],"filter":["lowpass",500,0.7]}],
    dismiss: [
      {"wave":"sine","at":0,"dur":0.3,"f0":450,"f1":90,"gain":0.4107,"attack":0.05,"am":[30,0.5],"filter":["lowpass",600,0.7]},
      {"wave":"triangle","at":0,"dur":0.3,"f0":225,"f1":50,"gain":0.2054,"attack":0.05,"am":[30,0.5],"filter":["lowpass",500,0.7]}],
    write: [
      CLACK_ON,
      {"wave":"sine","at":0.004,"dur":0.22,"f0":230,"f1":380,"gain":0.5338,"am":[36,0.55],"attack":0.018},
      {"wave":"triangle","at":0.004,"dur":0.22,"f0":230,"f1":380,"gain":0.3559,"am":[36,0.55],"filter":["lowpass",1200,0.7],"attack":0.018}],
    erase: [
      CLACK_OFF,
      {"wave":"sine","at":0.004,"dur":0.22,"f0":230,"f1":140,"gain":0.8345,"am":[36,0.55],"attack":0.018},
      {"wave":"triangle","at":0.004,"dur":0.22,"f0":230,"f1":140,"gain":0.5562,"am":[36,0.55],"filter":["lowpass",1200,0.7],"attack":0.018}],
    mistake: [
      {"wave":"square","at":0,"dur":0.09,"f0":185,"gain":0.295,"attack":0.001,"filter":["lowpass",1400,0.7],"am":[60,0.5]},
      {"wave":"square","at":0.11,"dur":0.13,"f0":185,"gain":0.295,"attack":0.001,"filter":["lowpass",1400,0.7],"am":[60,0.5]}],
    hint: [
      {"wave":"square","at":0.0,"dur":0.025,"f0":2100,"gain":0.1165,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.03,"dur":0.025,"f0":2800,"gain":0.1165,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.06,"dur":0.025,"f0":1900,"gain":0.1165,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.09,"dur":0.025,"f0":3100,"gain":0.1165,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.12,"dur":0.025,"f0":2400,"gain":0.1165,"attack":0.001,"filter":["lowpass",5000,0.7]},
      {"wave":"square","at":0.15,"dur":0.025,"f0":3400,"gain":0.1165,"attack":0.001,"filter":["lowpass",5000,0.7]}],
    solved: [
      {"wave":"sine","dur":0.7,"f0":160,"f1":1300,"gain":0.6745,"am":[28,0.5],"attack":0.35},
      {"wave":"noise","at":0.3,"dur":0.8,"gain":2.361,"filter":["bandpass",2600,25],"attack":0.08},
      {"wave":"sine","at":0.62,"dur":0.9,"f0":1300,"gain":0.3373,"am":[9,0.4],"attack":0.02}],
    // Reset/New game power cycle: winds down into the scanline, then powers up as the grid springs open.
    reset: [
      {"wave":"sine","at":0.12,"dur":0.18,"f0":200,"f1":75,"curve":"in","hold":0.1,"gain":0.4145,"am":[20,0.4],"attack":0.02},
      {"wave":"triangle","at":0.12,"dur":0.18,"f0":200,"f1":75,"curve":"in","hold":0.1,"gain":0.2487,"am":[20,0.4],"filter":["lowpass",1200,0.7],"attack":0.02},
      {"wave":"noise","at":0.47,"dur":0.006,"gain":0.02079,"filter":["bandpass",1600,1.5],"attack":0.0005},
      {"wave":"sine","at":0.48,"dur":0.56,"hold":0.16,"f0":75,"f1":200,"gain":0.3731,"am":[24,0.45],"attack":0.12},
      {"wave":"triangle","at":0.48,"dur":0.56,"hold":0.16,"f0":75,"f1":200,"gain":0.2238,"am":[24,0.45],"filter":["lowpass",1200,0.7],"attack":0.12}],
  };
  // When several sounds fire from one action, only the most important plays.
  const RANK = { on: 1, off: 1, keyOn: 1, keyOff: 1, open: 1.2, dismiss: 1.2, write: 1.5, erase: 1.5, hint: 2, reset: 2.5, mistake: 3, solved: 4 };
  const LANE = { open: "sheet", dismiss: "sheet" };
  const PAIR_GAP = { open: 0, dismiss: 0.2 };
  // Baked-in compression: volume curves in 5 ms steps, worked out offline, that pull each loud sound's peaks
  // closer to its average and keep it under the maximum.
  const GAIN_STEP = 0.005;
  const GAIN = {
    write: [6.692,1.818,0.97,0.965,0.965,2.814,1.025,0.828,0.828,0.987,2.125,3.479,1.992,1.955,1.955,2.836,6.692,5.908,4.631,4.631,5.156,6.692,6.692,6.692,6.692,6.692,6.692,6.692,6.692,6.692,6.692,6.692,6.692,6.692,6.692,6.692,6.692,6.692,6.692,6.692,6.692,6.692,6.692,6.692],
    erase: [4.277,1.15,0.625,0.622,0.622,1.578,0.667,0.528,0.528,0.586,1.193,1.979,1.237,1.237,1.291,1.708,4.277,3.968,2.889,2.889,3.15,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277,4.277],
    solved: [4.264,4.264,4.264,4.264,4.264,4.264,4.264,3.868,2.788,2.788,2.794,3.128,4.264,4.264,2.511,1.721,1.639,1.639,1.923,3.462,3.931,1.774,1.255,1.184,1.184,1.296,2.468,4.019,1.668,0.977,0.931,0.931,0.997,1.78,3.939,1.22,0.87,0.769,0.769,0.814,1.287,4.101,1.203,0.734,0.658,0.658,0.683,0.965,2.283,1.326,0.656,0.574,0.574,0.582,0.759,1.744,1.313,0.632,0.511,0.511,0.515,0.678,1.309,1.004,0.607,0.438,0.423,0.423,0.484,0.957,0.854,0.577,0.447,0.447,0.479,0.538,1.069,0.931,0.671,0.671,0.632,0.632,0.86,1.065,1.486,1.164,1.164,1.099,1.099,1.222,1.908,1.731,1.731,1.78,1.758,1.758,1.803,2.822,2.656,2.656,3.218,2.883,2.883,2.915,3.959,3.959,4.264,3.277,3.277,3.738,4.131,4.131,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.056,1.737,1.104,0.851,0.816,0.816,0.825,0.886,0.921,1.012,1.166,1.337,1.548,2.058,2.49,3.014,3.807,4.062,3.956,3.389,2.827,2.418,2.173,2,1.891,1.852,1.815,1.815,1.843,1.903,2.026,2.214,2.444,2.789,3.412,4.156,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.093,3.963,3.963,3.973,4.166,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264,4.264],
    reset: [4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,3.797,1.425,0.899,0.747,0.747,0.772,1.071,1.713,1.799,1.108,0.784,0.652,0.63,0.63,0.661,0.817,1.055,1.568,1.698,0.997,0.817,0.647,0.624,0.624,0.638,0.99,1.774,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,3.119,1.829,1.422,1.422,1.582,2.353,2.826,4.016,1.832,1.044,0.847,0.847,0.929,1.076,1.432,3.242,1.909,0.98,0.717,0.689,0.689,0.859,1.443,3.442,1.942,1.024,0.739,0.681,0.681,0.783,1.147,2.27,3.059,1.311,0.819,0.695,0.686,0.686,0.868,1.709,4.015,1.642,0.826,0.684,0.684,0.716,0.889,1.343,2.571,2.185,1.425,1.146,1.089,1.089,1.516,2.252,4.016,4.016,3.426,2.862,2.753,2.753,3.001,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016,4.016],
  };

  let ctx = null, out = null, noise = null;
  const queued = {};
  // Volume is a 0–100 setting: 50 plays the sounds at their tuned level and 100 at 2×, which still fits under the maximum.
  const level = (v) => v / 50;
  const api = {
    enabled: true, play,
    get volume() { return vol; },
    set volume(v) { vol = v; if (out) out.gain.value = level(v); },
  };
  let vol = 50;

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
    let dest = out;
    const g = GAIN[name];
    if (g) {
      dest = ctx.createGain();
      dest.gain.setValueCurveAtTime(g, t, (g.length - 1) * GAIN_STEP);
      dest.connect(out);
    }
    SOUNDS[name].forEach((L) => layer(L, t, dest));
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
