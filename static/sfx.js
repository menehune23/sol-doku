// Synthesized console sounds ("on" for select/add, "write" for entering a value, "off" and "erase" for their reverses): each is a few short layers built with Web Audio, so there are no audio files.
window.SFX = (() => {
  // Key clacks that start key presses and write/erase: short, resonant noise bursts like a hard plastic key.
  const CLACK_ON = {"wave":"noise","at":0,"dur":0.014,"gain":0.48,"filter":["bandpass",2000,4],"attack":0.0005};
  // The taps inside key clacks: a brighter version of the button taps.
  const TAP_ON = [
    {"wave":"noise","at":0,"dur":0.008,"gain":0.4696,"filter":["bandpass",2500,3],"attack":0.0005},
    {"wave":"sine","at":0,"dur":0.02,"f0":600,"gain":0.1761,"attack":0.001}];
  const TAP_OFF = [
    {"wave":"noise","at":0,"dur":0.008,"gain":0.5486,"filter":["bandpass",1250,3],"attack":0.0005},
    {"wave":"sine","at":0,"dur":0.02,"f0":300,"gain":0.2057,"attack":0.001}];
  const CLACK_OFF = {"wave":"noise","at":0,"dur":0.016,"gain":1.08,"filter":["bandpass",1000,4],"attack":0.0005};
  const SOUNDS = {
    // Taps on buttons: a tiny muted click with a faint low body, lower for off.
    on: [
      {"wave":"noise","at":0,"dur":0.008,"gain":0.4696,"filter":["bandpass",1600,3],"attack":0.0005},
      {"wave":"sine","at":0,"dur":0.02,"f0":450,"gain":0.1761,"attack":0.001}],
    off: [
      {"wave":"noise","at":0,"dur":0.008,"gain":0.5486,"filter":["bandpass",800,3],"attack":0.0005},
      {"wave":"sine","at":0,"dur":0.02,"f0":225,"gain":0.2057,"attack":0.001}],
    // Adding notes: a pencil's soft, rounded stroke.
    noteWrite: [
      {"wave":"noise","at":0,"dur":0.09,"hold":0.025,"gain":0.28,"filter":["lowpass",2400,0.7,1600],"am":[80,0.35],"attack":0.025}],
    // Removing notes: a tiny sea lion bark, a hoarse, nasal honk that jumps up in pitch, then drops.
    noteDelete: [
      {"wave":"saw","at":0,"dur":0.045,"hold":0.02,"f0":260,"f1":380,"gain":0.3,"attack":0.01,"am":[70,0.45],"filter":["bandpass",900,2]},
      {"wave":"saw","at":0.03,"dur":0.13,"hold":0.03,"f0":380,"f1":210,"gain":0.3,"attack":0.015,"am":[70,0.45],"filter":["bandpass",1000,2,700]},
      {"wave":"noise","at":0,"dur":0.14,"hold":0.03,"gain":0.08,"attack":0.01,"am":[70,0.6],"filter":["bandpass",1600,1.5,1000]}],
    // Dialog dismissal: a low, muffled falling tone with a gentle throb.
    // Dialog open is dismissal played backwards: a low, muffled tone that swells as it rises.
    open: [
      {"wave":"sine","at":0,"dur":0.3,"f0":67.5,"f1":337.5,"gain":1.146,"attack":0.05,"rev":true,"am":[30,0.5],"filter":["lowpass",600,0.7]},
      {"wave":"triangle","at":0,"dur":0.3,"f0":37.5,"f1":168.8,"gain":0.573,"attack":0.05,"rev":true,"am":[30,0.5],"filter":["lowpass",500,0.7]}],
    dismiss: [
      {"wave":"sine","at":0,"dur":0.3,"f0":337.5,"f1":67.5,"gain":1.146,"attack":0.05,"am":[30,0.5],"filter":["lowpass",600,0.7]},
      {"wave":"triangle","at":0,"dur":0.3,"f0":168.8,"f1":37.5,"gain":0.573,"attack":0.05,"am":[30,0.5],"filter":["lowpass",500,0.7]}],
    write: [
      CLACK_ON,
      {"wave":"sine","at":0.004,"dur":0.22,"f0":230,"f1":380,"gain":1.1916,"am":[36,0.55],"attack":0.018},
      {"wave":"triangle","at":0.004,"dur":0.22,"f0":230,"f1":380,"gain":0.7944,"am":[36,0.55],"filter":["lowpass",1200,0.7],"attack":0.018}],
    erase: [
      CLACK_OFF,
      {"wave":"sine","at":0.004,"dur":0.22,"f0":230,"f1":140,"gain":1.8628,"am":[36,0.55],"attack":0.018},
      {"wave":"triangle","at":0.004,"dur":0.22,"f0":230,"f1":140,"gain":1.2416,"am":[36,0.55],"filter":["lowpass",1200,0.7],"attack":0.018}],
    // Erasing a letter: Erase's tone stretched over the collapse, with the reset's tick as the line cuts out.
    eraseVal: [
      CLACK_OFF,
      {"wave":"sine","at":0.004,"dur":0.295,"f0":230,"f1":140,"hold":0.1,"gain":1.8628,"am":[36,0.55],"attack":0.018},
      {"wave":"triangle","at":0.004,"dur":0.295,"f0":230,"f1":140,"hold":0.1,"gain":1.2416,"am":[36,0.55],"filter":["lowpass",1200,0.7],"attack":0.018},
      {"wave":"noise","at":0.295,"dur":0.006,"gain":0.0464,"filter":["bandpass",1600,1.5],"attack":0.0005}],
    mistake: [
      {"wave":"square","at":0,"dur":0.09,"f0":185,"gain":0.3917,"attack":0.001,"filter":["lowpass",1400,0.7],"am":[60,0.5]},
      {"wave":"square","at":0.11,"dur":0.13,"f0":185,"gain":0.3917,"attack":0.001,"filter":["lowpass",1400,0.7],"am":[60,0.5]}],
    // Solved: one long rising sweep that fills the 3s wait and fades out as the results dialog opens.
    solved: [
      {"wave":"sine","dur":2.8,"f0":160,"f1":1300,"gain":1.5056,"am":[28,0.5],"attack":0.9}],
    // Reset/New game power cycle: winds down into the scanline, then powers up as the grid springs open.
    reset: [
      {"wave":"sine","at":0.12,"dur":0.18,"f0":200,"f1":75,"curve":"in","hold":0.1,"gain":1.1565,"am":[20,0.4],"attack":0.02},
      {"wave":"triangle","at":0.12,"dur":0.18,"f0":200,"f1":75,"curve":"in","hold":0.1,"gain":0.694,"am":[20,0.4],"filter":["lowpass",1200,0.7],"attack":0.02},
      {"wave":"noise","at":0.47,"dur":0.006,"gain":0.058,"filter":["bandpass",1600,1.5],"attack":0.0005},
      {"wave":"sine","at":0.48,"dur":0.56,"hold":0.16,"f0":75,"f1":200,"gain":1.041,"am":[24,0.45],"attack":0.12},
      {"wave":"triangle","at":0.48,"dur":0.56,"hold":0.16,"f0":75,"f1":200,"gain":0.6245,"am":[24,0.45],"filter":["lowpass",1200,0.7],"attack":0.12}],
  };
  // A hint writes a letter without a key press, so it plays Write's tone without the clack.
  SOUNDS.hint = SOUNDS.write.filter((l) => l !== CLACK_ON);
  // When several sounds fire from one action, only the most important plays.
  // Key presses clack, then play the tap.
  SOUNDS.keyOn = [CLACK_ON, ...TAP_ON.map((l) => ({ ...l, at: l.at + 0.004 }))];
  SOUNDS.keyOff = [CLACK_OFF, ...TAP_OFF.map((l) => ({ ...l, at: l.at + 0.004 }))];
  const RANK = { on: 1, off: 1, noteWrite: 1, noteDelete: 1, keyOn: 1, keyOff: 1, open: 1.2, dismiss: 1.2, write: 1.5, hint: 1.5, erase: 1.5, eraseVal: 1.5, reset: 2.5, mistake: 3, solved: 4 };
  const LANE = { open: "sheet", dismiss: "sheet" };
  const PAIR_GAP = { open: 0, dismiss: 0.2 };
  let ctx = null, out = null, noise = null;
  const queued = {};
  // Volume is a 0–100 setting on a squared curve: 100 plays the sounds at their tuned level.
  const level = (v) => (v / 100) ** 2;
  let on = true;
  const api = {
    play,
    get enabled() { return on; },
    set enabled(v) { on = v; },
    // How long a sound takes to reach the speaker, in ms, so visuals can wait for it.
    get latency() { return ctx ? ((ctx.outputLatency || 0) + (ctx.baseLatency || 0)) * 1000 : 0; },
    // How loud a sound seems as it builds, up to its loudest moment: levels 0–1 at times in seconds.
    // Each layer's envelope is weighted by how well a phone speaker plays its pitch at that moment.
    rise(name, steps = 64) {
      const L = SOUNDS[name], end = api.shape(name).end;
      const amp = (l, t) => {
        const a = t - (l.at || 0), att = l.attack ?? 0.002, d = l.dur;
        if (a < 0 || a > d) return 0;
        if (l.rev) return a < d - att ? 0.001 ** (1 - a / (d - att)) : (d - a) / att;
        if (a < att) return a / att;
        const h = att + (l.hold || 0);
        return a < h ? 1 : 0.001 ** ((a - h) / (d - h));
      };
      const pitch = (l, t) => {
        if (l.wave === "noise") return l.filter ? l.filter[1] : 2000;
        const a = Math.min(Math.max((t - (l.at || 0)) / l.dur, 0), 1);
        return l.f1 ? l.f0 * (l.f1 / l.f0) ** a : l.f0;
      };
      const heard = (f) => (f / 600) ** 2 / (1 + (f / 600) ** 2);
      const times = [], levels = [];
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * end;
        times.push(t);
        levels.push(L.reduce((sum, l) => sum + l.gain * amp(l, t) * heard(pitch(l, t)), 0) ** 0.6);
      }
      const top = levels.indexOf(Math.max(...levels)), max = levels[top];
      return { times: times.slice(0, top + 1), levels: levels.slice(0, top + 1).map((v) => v / max) };
    },
    // A soft electric crackle under the sparks. Cheap to call every frame: it only acts when its state changes.
    crackle(play) {
      play = play && on && ctx?.state === "running" && !document.hidden;
      if (play && crk?.ctx !== ctx) {
        if (!crkBuf || crkBuf.sampleRate !== ctx.sampleRate) crkBuf = crackleBuffer(ctx);
        const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        src.buffer = crkBuf; src.loop = true;
        f.type = "bandpass"; f.frequency.value = 800; f.Q.value = 0.7;
        g.gain.setValueAtTime(0, ctx.currentTime);
        g.gain.linearRampToValueAtTime(CRACKLE_GAIN, ctx.currentTime + 0.05);
        src.connect(f).connect(g).connect(out);
        src.start();
        crk = { ctx, src, g };
      } else if (!play && crk) {
        if (crk.ctx === ctx) {
          const t = ctx.currentTime;
          crk.g.gain.setValueAtTime(crk.g.gain.value, t);
          crk.g.gain.linearRampToValueAtTime(0, t + 0.3);
          crk.src.stop(t + 0.31);
        }
        crk = null;
      }
    },
    // When a sound ends, in seconds, so visuals can follow it.
    shape(name) { return { end: Math.max(...SOUNDS[name].map((l) => (l.at || 0) + l.dur)) }; },
    get volume() { return vol; },
    set volume(v) { vol = v; if (out) out.gain.value = level(v); },
  };
  let vol = 100;
  const CRACKLE_GAIN = 1.125;
  let crk = null, crkBuf = null;
  // Two seconds of soft, rounded ticks, about 16 a second, looped.
  function crackleBuffer(c) {
    const sr = c.sampleRate, n = 2 * sr, b = c.createBuffer(1, n, sr), d = b.getChannelData(0);
    const rise = Math.round(0.003 * sr);
    for (let t = 0; ; ) {
      t += Math.round(-Math.log(1 - Math.random()) / 16 * sr);
      if (t >= n - 0.03 * sr) break;
      const a = (0.3 + 0.7 * Math.random() ** 2) * (Math.random() < 0.5 ? -1 : 1);
      const len = Math.round((0.008 + 0.010 * Math.random()) * sr);
      for (let k = 0; k < len; k++) {
        const e = Math.exp(-3.5 * k / len) * (k < rise ? Math.sin(Math.PI / 2 * k / rise) ** 2 : 1);
        d[t + k] += a * (Math.random() * 2 - 1) * e;
      }
    }
    return b;
  }

  function buildGraph() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {}
    ctx = new AC();
    out = ctx.createGain();
    out.gain.value = level(vol);
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.1;
    const halve = ctx.createGain();
    halve.gain.value = 0.5;
    const softClip = ctx.createWaveShaper();
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) {
      const x = 4 * i / (curve.length - 1) - 2, a = Math.abs(x);
      curve[i] = Math.sign(x) * (a <= 0.9 ? a : 0.9 + 0.1 * Math.tanh((a - 0.9) / 0.1));
    }
    softClip.curve = curve;
    out.connect(limiter).connect(halve).connect(softClip).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  let resuming = null;
  async function ensureAudio({ fromGesture = false } = {}) {
    if (!on) return false;
    if (!ctx && fromGesture) buildGraph();
    if (!ctx) return false;
    const live = ctx;
    if (live.state !== "running") {
      if (fromGesture || !resuming) {
        const attempt = live.resume().catch(() => {});
        resuming = attempt;
        attempt.then(() => { if (resuming === attempt) resuming = null; });
      }
      await resuming;
    }
    return ctx === live && live.state === "running";
  }
  const GESTURES = ["pointerdown", "touchend", "click", "keydown"];
  GESTURES.forEach((t) => document.addEventListener(t, () => {
    ensureAudio({ fromGesture: true });
  }, { capture: true, passive: true }));
  // iOS can leave a context silent after backgrounding, so rebuild it on the next tap.
  const drop = () => { if (ctx) { ctx.close().catch(() => {}); ctx = null; } };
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

  // Each sound shifts pitch and level by a small random amount, so repeats don't sound identical; on stays above off.
  // Its layers shift together, so they stay in tune with each other.
  const DITHER = { pitch: 0.1, level: 0.25 };
  const jitter = (amount) => 1 + (Math.random() * 2 - 1) * amount;
  function dithered(layers) {
    const pitch = jitter(DITHER.pitch), gain = jitter(DITHER.level);
    return layers.map((L) => ({
      ...L,
      gain: L.gain * gain,
      f0: L.f0 && L.f0 * pitch,
      f1: L.f1 && L.f1 * pitch,
      filter: L.filter && [L.filter[0], L.filter[1] * pitch, ...L.filter.slice(2)],
    }));
  }

  const STALE_AFTER_MS = 400;
  const SPEAKER_READY_AT = 0.2;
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
    setTimeout(async () => {
      const { main, sheet } = queued;
      queued.main = queued.sheet = null;
      const requested = performance.now();
      if (!(await ensureAudio()) || document.hidden) return;
      if (performance.now() - requested > STALE_AFTER_MS) return;
      const t0 = Math.max(ctx.currentTime + 0.005, SPEAKER_READY_AT);
      // Taps play instantly; a flutter paired with a tap waits its gap.
      const lag = main && sheet ? PAIR_GAP[sheet] : 0;
      if (main) dithered(SOUNDS[main]).forEach((L) => layer(L, t0));
      if (sheet) dithered(SOUNDS[sheet]).forEach((L) => layer(L, t0 + lag));
    }, 0);
  }

  return api;
})();
