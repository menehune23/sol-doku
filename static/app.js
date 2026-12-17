(() => {
  const $ = (s) => document.querySelector(s);
  const KEY = "sudoku.v1";
  // Each puzzle uses 9 random Sol letters (github.com/menehune23/sol), shown in Sol order.
  const SOL_ORDER = Object.keys(window.SOL.glyphs);
  const pickSym = () => {
    const pool = SOL_ORDER.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return [null, ...pool.slice(0, 9).sort((a, b) => SOL_ORDER.indexOf(a) - SOL_ORDER.indexOf(b))];
  };
  let SYM = [null, "h", "a", "e", "w", "o", "oo", "y", "ee", "ey"];
  const symSVG = (d) => {
    return `<svg class="sym" viewBox="${window.SOL.box.join(" ")}" aria-hidden="true"><path transform="scale(1,-1)" d="${window.SOL.glyphs[SYM[d]]}"/></svg>`;
  };
  const BEST_KEY = "sudoku.best";
  const STREAK_KEY = "sudoku.streak";
  const STREAK_BEST_KEY = "sudoku.streakBest";
  // The best streak is never below the current one, which also seeds it for streaks from before it was kept.
  const bestStreaks = () => {
    const sb = store.get(STREAK_BEST_KEY, {}), st = store.get(STREAK_KEY, {});
    for (const [k, n] of Object.entries(st)) if (n > (sb[k] || 0)) sb[k] = n;
    return sb;
  };
  const breakStreak = () => {
    const st = store.get(STREAK_KEY, {});
    if (st[S.level]) { st[S.level] = 0; store.set(STREAK_KEY, st); }
  };
  const MAX_HINTS = 3;
  const LEVELS = [
    ["easy", "Easy", 1, "Most cells filled · gentle start"],
    ["medium", "Medium", 2, "Lots of clues · singles only"],
    ["hard", "Hard", 3, "Fewer clues · hidden singles"],
    ["expert", "Expert", 4, "Needs pairs & locked candidates"],
  ];
  const COLORS = [
    ["ember", "Oxide", "#DE8A33"],
    ["sand", "Dune", "#C9B58C"],
    ["lime", "Phosphor", "#A9BA35"],
    ["patina", "Aurora", "#4FB89F"],
    ["ion", "Ion", "#5B9EE6"],
    ["nebula", "Nebula", "#A57BE8"],
    ["flare", "Flare", "#E56BAA"],
    ["steel", "Lunar", "#A1A1A1"],
  ];
  // A stored color that is no longer offered falls back to the default.
  if (!COLORS.some((c) => c[0] === document.documentElement.dataset.hue)) delete document.documentElement.dataset.hue;
  const levelName = (id) => (LEVELS.find((l) => l[0] === id) || LEVELS[1])[1];

  let S = null;
  let notesMode = false;
  let brush = 0;
  let eraser = false;
  let paused = false, ready = false, resumeId = null, unpauseTimer = 0;
  // The first grid the app makes on its own starts on READY, so the first press wakes the audio before any sound.
  const setPaused = (on, first = false) => {
    if (paused === on) return;
    paused = on;
    if (on) {
      ready = first;
      const label = document.querySelector(".pause-label");
      label.querySelector("b").textContent = first ? "Ready" : "Paused";
      label.querySelector("p").hidden = !first;
      label.querySelector("small").textContent = `Press anywhere to ${first ? "start" : "continue"}`;
    }
    const root = document.documentElement;
    clearTimeout(unpauseTimer);
    root.classList.toggle("paused", on);
    root.classList.toggle("unpausing", !on);
    holdGlow();
    if (!on) {
      unpauseTimer = setTimeout(() => root.classList.remove("unpausing"), 220);
      save();
      if (winPending) openWin();
    }
  };
  const DEFAULT_LEVEL = "easy";
  let pendingLevel = DEFAULT_LEVEL;
  const settings = { timer: true, errors: true, sol: true, autoNotes: false, sound: true, volume: 100, volumeTuned: 100 };
  const SOLAT = {
    h: "[h]ot", a: "[a]pple", e: "p[e]t", i: "s[i]t", ah: "h[o]t", u: "h[u]t", uu: "p[u]t",
    w: "[w]et", o: "n[o]", oo: "f[oo]d", y: "[y]es", ee: "m[ee]t", ey: "n[a]me", ahy: "l[i]ke", yoo: "h[u]ge",
    b: "[b]uy", p: "[p]ay", d: "[d]ay", j: "[j]am", jh: "fu[si]on", t: "[t]en", thh: "[th]is", tth: "[th]ink",
    f: "[f]ar", v: "[v]ast", g: "[g]o", k: "[k]aya[k]", l: "[l]it", m: "[m]y", n: "[n]o", r: "[r]est",
    s: "[s]ay", z: "[z]oo", sh: "[sh]oe", ch: "[ch]at",
  };

  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  // The lit key, the eraser, and Notes mode are saved with the grid, so a refresh keeps them.
  let wiped = false;
  const save = () => { if (wiped) return; if (S) S.ui = { brush, eraser, notes: notesMode, paused, ready: paused && ready }; store.set(KEY, S); };
  const savedSettings = store.get("sudoku.settings", {});
  // 50% used to be the tuned level; it's now 100%, so older saved volumes move to 100%.
  if (savedSettings.volumeTuned !== 100) Object.assign(savedSettings, { volume: 100, volumeTuned: 100 });
  // Auto-update notes used to default on; it now defaults off, so older saved settings turn it off once.
  if (savedSettings.autoNotesDefault !== false) Object.assign(savedSettings, { autoNotes: false, autoNotesDefault: false });
  Object.assign(settings, savedSettings);
  // Volume never reaches zero; the Sound switch is the off control.
  const MIN_VOLUME = 5;
  settings.volume = Math.min(100, Math.max(MIN_VOLUME, +settings.volume || 100));
  // Sounds already played by the press that started the current tap.
  const prepaid = [];
  const sfx = (name) => {
    const k = prepaid.indexOf(name);
    if (k >= 0) return void prepaid.splice(k, 1);
    SFX.enabled = settings.sound; SFX.volume = settings.volume; SFX.play(name);
  };
  // Safari has no vibrate call, but toggling a native switch plays iOS's light tap haptic.
  // The switch sits unseen in the open sheet, if any, since everything outside a modal sheet is inert, and its clicks stay to itself.
  const haptic = document.createElement("label");
  haptic.setAttribute("aria-hidden", "true");
  haptic.style.cssText = "position: fixed; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); pointer-events: none;";
  haptic.innerHTML = '<input type="checkbox" switch tabindex="-1">';
  ["click", "change"].forEach((t) => haptic.addEventListener(t, (e) => e.stopPropagation()));
  const rumble = () => {
    if (navigator.vibrate) return void navigator.vibrate(10);
    (document.querySelector("dialog[open]") || document.body).append(haptic);
    haptic.click();
  };
  const fmt = (sec) => {
    sec = Math.min(Math.floor(sec), 359999);
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    const mm = String(m).padStart(2, "0"), ss = String(s).padStart(2, "0");
    return h ? `${String(h).padStart(2, "0")}:${mm}:${ss}` : `${mm}:${ss}`;
  };

  // Board
  const boardEl = $("#board");
  const cells = [];
  for (let i = 0; i < 81; i++) {
    const r = Math.floor(i / 9), c = i % 9;
    const el = document.createElement("button");
    el.className = `cell r${r} c${c}`;
    el.type = "button";
    el.dataset.i = i;
    el.setAttribute("role", "gridcell");
    el.innerHTML = `<span class="v"></span><div class="notes" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<span>${symSVG(d)}</span>`).join("")}</div>`;
    el.addEventListener("click", () => tapCell(i));
    boardEl.appendChild(el);
    cells.push(el);
  }

  // Pad
  const padEl = $("#pad");
  const keys = [];
  for (let d = 1; d <= 9; d++) {
    const k = document.createElement("button");
    k.className = "key";
    k.type = "button";
    k.innerHTML = `<b>${symSVG(d)}</b>`;
    k.setAttribute("aria-label", `Enter ${SYM[d]}`);
    k.addEventListener("click", () => keyTap(d));
    padEl.appendChild(k);
    keys.push(k);
  }
  const eraseKey = document.createElement("button");
  eraseKey.className = "key";
  eraseKey.type = "button";
  eraseKey.id = "erase";
  // An eraser, cropped to the icon so it matches the letters' width.
  eraseKey.innerHTML = `<b><svg viewBox="0.65 2.15 22.7 22.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"><path d="M8 21L3 16L13 6L20 13L12 21Z"/><path d="M7 12L14 19M12 21H21"/></svg></b><span>Delete</span>`;
  eraseKey.setAttribute("aria-label", "Delete");
  eraseKey.addEventListener("click", toggleEraser);
  padEl.appendChild(eraseKey);
  // Key symbols draw at the grid's symbol size. Computed width ignores the board's blip transforms.
  new ResizeObserver(() => {
    const v = boardEl.querySelector(".cell .v");
    if (v) document.documentElement.style.setProperty("--sym", getComputedStyle(v).width);
  }).observe(boardEl);

  let paintedSym = null;
  function paintSymbols() {
    SYM = S.sym;
    paintedSym = S.sym;
    for (const el of cells) {
      el.firstChild.dataset.v = "";
      [...el.lastChild.children].forEach((n, idx) => { n.innerHTML = symSVG(idx + 1); });
    }
    keys.forEach((k, idx) => { k.firstChild.innerHTML = symSVG(idx + 1); });
  }

  function render() {
    if (!S) return;
    if (!Array.isArray(S.sym) || S.sym.length !== 10 || S.sym.slice(1).some((s) => !window.SOL.glyphs[s])) S.sym = SYM;
    if (paintedSym !== S.sym) paintSymbols();
    const { puzzle, solution, values, notes } = S;
    const hiVal = brush;
    for (let i = 0; i < 81; i++) {
      const el = cells[i], v = values[i];
      const given = fixed(i);
      el.classList.toggle("given", given);
      el.classList.toggle("wrong", settings.errors && !given && v !== 0 && v !== solution[i]);
      el.classList.toggle("hint", given && !puzzle[i]);
      el.classList.toggle("empty", !v);
      el.classList.toggle("noted", !v && Boolean(notes[i]));
      el.classList.toggle("same", hiVal !== 0 && v === hiVal);
      el.classList.toggle("note-match", hiVal !== 0 && !v && Boolean(notes[i] & (1 << (hiVal - 1))));
      if (el.firstChild.dataset.v !== String(v)) {
        el.firstChild.dataset.v = v;
        el.firstChild.innerHTML = v ? symSVG(v) : "";
        el.firstChild.classList.remove("fade-out", "write-in");
      }
      const noteEls = el.lastChild.children;
      for (let d = 1; d <= 9; d++) {
        const on = !v && (notes[i] & (1 << (d - 1)));
        noteEls[d - 1].classList.toggle("on", Boolean(on));
        noteEls[d - 1].classList.toggle("match", Boolean(on) && d === hiVal);
      }
      const r = Math.floor(i / 9) + 1, c = (i % 9) + 1;
      el.setAttribute("aria-label", `Row ${r}, column ${c}, ${v ? SYM[v] : "empty"}${given ? ", given" : ""}`);
    }
    const counts = Array(10).fill(0);
    for (let i = 0; i < 81; i++) if (values[i] && (!settings.errors || values[i] === solution[i])) counts[values[i]]++;
    keys.forEach((k, idx) => {
      const left = 9 - counts[idx + 1];
      k.classList.toggle("complete", left === 0);
    });
    $("#stat-level").textContent = levelName(S.level);
    const mEl = $("#stat-mistakes");
    mEl.textContent = S.mistakes;
    mEl.classList.toggle("bad", S.mistakes > 0);
    const best = store.get(BEST_KEY, {})[S.level];
    $("#stat-best").textContent = "Best " + (best ? fmt(best) : "—");
    $("#stat-streak").textContent = `Flawless ${store.get(STREAK_KEY, {})[S.level] || 0} / best ${bestStreaks()[S.level] || 0}`;
    $("#time-block").hidden = !settings.timer;
    $("#err-block").hidden = !settings.errors;
    $(".status").hidden = !settings.timer && !settings.errors;
    const solKey = settings.sol && hiVal ? S.sym[hiVal] : null;
    $("#sol-block").hidden = !settings.sol;
    $("#info-text").hidden = settings.sol;
    $("#stat-sol").textContent = solKey || "—";
    $("#stat-sol-ex").innerHTML = solKey ? "<i>as in</i> " + SOLAT[solKey].replace(/\[([^\]]+)\]/g, "<b>$1</b>") : "";
    $("#undo").disabled = !S.history.length || S.done;
    $("#app").classList.toggle("solved", S.done);
    $(".control-keys").inert = S.done;
    boardEl.classList.toggle("notes-shown", notesMode);
    boardEl.classList.toggle("matching", hiVal !== 0);
    syncPeak();
    if (S.done) {
      const copies = boardEl.nextElementSibling.children;
      // The copy mirrors each cell's state, except the hint flash, which would replay on the copy.
      for (let i = 0; i < 81; i++) {
        copies[i].className = cells[i].className;
        copies[i].classList.remove("flash");
      }
    }
    $("#hint").disabled = S.done || S.hints >= MAX_HINTS;
    $("#hint").setAttribute("aria-label", `Hint, ${MAX_HINTS - Math.min(S.hints, MAX_HINTS)} of ${MAX_HINTS} left`);
    document.querySelectorAll("#hint .hint-dots b").forEach((d, k) => d.classList.toggle("used", k < S.hints));
    padEl.classList.toggle("notes-on", notesMode);
    // The eraser is off while there's nothing it could clear in this mode.
    const erasable = canErase();
    if (eraser && !erasable) { eraser = false; save(); }
    eraseKey.disabled = !erasable;
    eraseKey.classList.toggle("preview", eraser);
    eraseKey.setAttribute("aria-pressed", String(eraser));
    $("#notes").disabled = S.done;
    keys.forEach((k, idx) => {
      const on = brush === idx + 1;
      k.classList.toggle("preview", on);
      k.setAttribute("aria-pressed", String(on));
      k.setAttribute("aria-label", `${notesMode ? "Note" : "Enter"} ${SYM[idx + 1]}`);
    });
    renderTime();
  }

  function renderTime() {
    if (!S) return;
    const t = $("#stat-time"), text = fmt(S.elapsed);
    t.textContent = text;
    t.classList.toggle("hours", text.length > 5);
  }

  // One brush at a time, a letter or the eraser, paints cells: values, or notes in Notes mode.
  // Tapping a filled cell picks up its letter as the brush, and the brush's matches stay lit.
  // Hinted cells count as starting cells while they keep the hinted letter.
  const fixed = (i) => Boolean(S.puzzle[i]) || (S.hinted.includes(i) && S.values[i] === S.solution[i]);

  // Keys still light on a solved grid, to show where each letter sits.
  function keyTap(d) {
    if (!S) return;
    eraser = false;
    brush = brush === d ? 0 : d;
    sfx(brush ? "keyOn" : "keyOff");
    save();
    render();
  }

  // Letters you wrote, and notes in Notes mode, are what the eraser clears.
  function canErase() {
    if (!S || S.done) return false;
    return S.values.some((v, i) => (v ? !fixed(i) : notesMode && S.notes[i]));
  }

  function toggleEraser() {
    if (!S || (!eraser && !canErase())) return;
    eraser = !eraser;
    brush = 0;
    sfx(eraser ? "on" : "off");
    save();
    render();
  }

  function drop() {
    if (!brush && !eraser) return;
    // Same sound as turning the key or the eraser off by hand.
    sfx(eraser ? "off" : "keyOff");
    brush = 0;
    eraser = false;
    save();
    render();
  }

  // Older saves can hold a letter still pending from when cells could be selected; count it as placed.
  function commit() {
    const i = S ? S.pending : -1;
    delete S.pending;
    delete S.pendingBase;
    if (i == null || i < 0) return;
    const d = S.values[i];
    if (d && d !== S.solution[i]) S.mistakes++;
  }

  // Erased letters collapse like the grid on reset, then clear; written letters open the same way in reverse.
  function writeIn(i) {
    const el = cells[i].firstChild;
    cells[i].classList.remove("was-wrong");
    el.classList.remove("fade-out", "write-in");
    clearTimeout(el.fadeTimer);
    void el.offsetWidth;
    el.classList.add("write-in");
    el.fadeTimer = setTimeout(() => el.classList.remove("write-in"), 300);
  }
  function fadeOut(el) {
    const cell = el.parentElement;
    cell.classList.toggle("was-wrong", cell.classList.contains("wrong"));
    el.classList.remove("write-in");
    el.classList.add("fade-out");
    clearTimeout(el.fadeTimer);
    el.fadeTimer = setTimeout(() => {
      el.classList.remove("fade-out");
      cell.classList.remove("was-wrong");
      if (el.dataset.v === "0") el.innerHTML = "";
    }, 325);
  }

  function clearCell(i) {
    const hadValue = Boolean(S.values[i]);
    if (hadValue) {
      const v = cells[i].firstChild;
      v.dataset.v = "0";
      fadeOut(v);
    }
    pushHistory();
    S.values[i] = 0;
    S.notes[i] = 0;
    sfx(hadValue ? "eraseVal" : "noteDelete");
    afterMove();
  }

  // The sounds tapCell(i) will make, so a press can play them ahead of the release.
  function cellSounds(i) {
    if (!S) return [];
    const v = S.values[i];
    if (!S.done && v && !fixed(i) && brush === v && !notesMode) return ["eraseVal"];
    if (S.done) return v ? [brush === v ? "keyOff" : "keyOn"] : [];
    if (v && brush) return ["off"];
    const own = v && !fixed(i);
    if (eraser) return [own ? "eraseVal" : !v && S.notes[i] && notesMode ? "noteDelete" : "off"];
    if (v) return ["keyOn"];
    if (!brush) return ["off"];
    if (notesMode) return [S.notes[i] & (1 << (brush - 1)) ? "noteDelete" : "noteWrite"];
    return brush !== S.solution[i] && settings.errors ? ["write", "mistake"] : ["write"];
  }

  function tapCell(i) {
    if (!S) return;
    const v = S.values[i];
    // While a key is selected, cells holding a letter ignore taps, except that tapping your own letter with its key erases it.
    if (!S.done && v && !fixed(i) && brush === v && !notesMode) { clearCell(i); return; }
    // On a solved grid, with no keypad, tapping a letter highlights its matches; tapping one of them again clears that.
    if (S.done) {
      if (v) { eraser = false; brush = brush === v ? 0 : v; sfx(brush ? "keyOn" : "keyOff"); save(); render(); }
      return;
    }
    if (v && brush) { sfx("off"); return; }
    const own = v && !fixed(i);
    if (eraser) {
      if (own || (!v && S.notes[i] && notesMode)) clearCell(i);
      else sfx("off");
      return;
    }
    if (v) {
      brush = v;
      sfx("keyOn");
      save();
      render();
      return;
    }
    if (!brush) { sfx("off"); return; }
    if (notesMode) {
      pushHistory();
      S.notes[i] ^= 1 << (brush - 1);
      sfx(S.notes[i] & (1 << (brush - 1)) ? "noteWrite" : "noteDelete");
      afterMove();
      return;
    }
    pushHistory();
    S.values[i] = brush;
    S.notes[i] = 0;
    clearPeerNotes(i, brush);
    sfx("write");
    if (brush !== S.solution[i]) { S.mistakes++; if (settings.errors) sfx("mistake"); }
    afterMove();
    writeIn(i);
  }

  // A step saves only the cells it changed, as [cell, letter, notes] from before, so a long game's history stays small.
  let before = null;
  function pushHistory() {
    before = { v: S.values.slice(), n: S.notes.slice() };
  }
  function commitHistory() {
    if (!before) return;
    const c = [];
    for (let k = 0; k < 81; k++) if (S.values[k] !== before.v[k] || S.notes[k] !== before.n[k]) c.push([k, before.v[k], before.n[k]]);
    if (c.length) S.history.push({ c });
    before = null;
  }

  function clearPeerNotes(i, d) {
    if (!settings.autoNotes) return;
    const b = ~(1 << (d - 1));
    for (const p of Sudoku.PEERS[i]) S.notes[p] &= b;
  }

  function undo() {
    if (!S || S.done || !S.history.length) return;
    const step = S.history.pop();
    // Grids saved before steps held only their changes keep whole copies of the letters and notes.
    const h = step.c ? { v: S.values.slice(), n: S.notes.slice() } : step;
    if (step.c) for (const [k, v, n] of step.c) { h.v[k] = v; h.n[k] = n; }
    // Undo glows like a hint on the cells whose letter it changed, or on the cells whose notes it changed when no letter did.
    const range = [...Array(81).keys()];
    let changed = range.filter((k) => S.values[k] !== h.v[k]);
    if (!changed.length) changed = range.filter((k) => S.notes[k] !== h.n[k]);
    // Undo lights the key of the letter or note it puts back or takes away, so you can see what changed even when it leaves the grid.
    // Erasing a cell's several notes has no one letter, so undo leaves every key unlit.
    const notesOnly = !range.some((k) => S.values[k] !== h.v[k]);
    const letters = new Set();
    for (const k of changed) {
      if (notesOnly) for (let d = 1; d <= 9; d++) { if ((S.notes[k] ^ h.n[k]) & (1 << (d - 1))) letters.add(d); }
      else letters.add(h.v[k] || S.values[k]);
    }
    brush = letters.size === 1 ? [...letters][0] : 0;
    eraser = false;
    notesMode = notesOnly;
    $("#notes").setAttribute("aria-pressed", String(notesMode));
    S.values = h.v;
    S.notes = h.n;
    sfx("erase");
    flash(changed);
    afterMove();
  }

  function flash(list) {
    for (const k of list) cells[k].classList.remove("flash");
    void boardEl.offsetWidth;
    for (const k of list) cells[k].classList.add("flash");
  }

  function hint() {
    if (!S || S.done || S.hints >= MAX_HINTS) return;
    const open = [];
    for (let k = 0; k < 81; k++) if (S.values[k] !== S.solution[k]) open.push(k);
    if (!open.length) return;
    // A wrong letter is corrected first, since logic can't build on it. Otherwise the hint is a cell the solver could fill next from the correct letters.
    // A brush asks for one of its own letters when one fits; failing any logical step, the most constrained open cell is a useful foothold.
    const wrong = open.filter((k) => S.values[k]);
    const correct = S.values.map((v, k) => (v === S.solution[k] ? v : 0));
    const steps = wrong.length ? [] : Sudoku.nextSteps(correct).filter(([k, d]) => d === S.solution[k]).map(([k]) => k);
    const candidates = wrong.length ? wrong : steps.length ? steps : open;
    const mine = candidates.filter((k) => S.solution[k] === brush);
    const pool = mine.length ? mine : candidates;
    const score = (k) => Sudoku.PEERS[k].filter((p) => correct[p]).length;
    const max = Math.max(...pool.map(score));
    const top = pool.filter((k) => score(k) === max);
    const i = top[Math.floor(Math.random() * top.length)];
    pushHistory();
    S.values[i] = S.solution[i];
    S.notes[i] = 0;
    clearPeerNotes(i, S.solution[i]);
    S.hints++;
    sfx("hint");
    if (!S.hinted.includes(i)) S.hinted.push(i);
    brush = S.solution[i];
    eraser = false;
    flash([i]);
    afterMove();
    writeIn(i);
  }

  // Pausing freezes the solved glow and its pulse where they are; continuing picks them up from there.
  function holdGlow() {
    const peak = boardEl.nextElementSibling?.classList.contains("peak") ? boardEl.nextElementSibling : null, marks = [...document.querySelectorAll("#solved-btn i")];
    document.getAnimations().filter((a) => a.effect && (a.effect.target === peak || marks.includes(a.effect.target))).forEach((a) => {
      if (paused && a.playState === "running") a.pause();
      else if (!paused && a.playState === "paused") a.play();
    });
  }
  // The solved pulse crossfades a static peak-state copy of the board, so only compositor opacity animates.
  function syncPeak() {
    const peak = boardEl.nextElementSibling?.classList.contains("peak") ? boardEl.nextElementSibling : null;
    if (S.done && !peak) {
      const copy = boardEl.cloneNode(true);
      copy.removeAttribute("id");
      copy.removeAttribute("role");
      copy.removeAttribute("aria-label");
      copy.classList.add("peak");
      copy.setAttribute("aria-hidden", "true");
      copy.inert = true;
      boardEl.after(copy);
      if (revUp) glowUp(copy);
      else flicker(copy);
      holdGlow();
    } else if (!S.done && peak) {
      peak.remove();
      document.querySelectorAll("#solved-btn i").forEach((m) => m.getAnimations().forEach((a) => a.cancel()));
    }
  }

  function afterMove() {
    commitHistory();
    if (S.values.every((v, i) => v === S.solution[i])) win();
    save();
    render();
  }

  // A slow pulse between the normal board, where added and starting letters differ, and the uniform bright peak.
  function flicker(peak, at = performance.now()) {
    const marks = [...document.querySelectorAll("#solved-btn i")];
    [peak, ...marks].forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) return 1;
    const frames = (low) => [1, low, 1].map((opacity) => ({ opacity, easing: "ease-in-out" }));
    const o = { duration: 4000, iterations: Infinity, fill: "backwards" };
    const loop = (anim) => { anim.startTime = at; return anim; };
    loop(peak.animate(frames(0), o));
    // The overlay's brackets are fully out at the pulse's peak and touch the controls at its low.
    marks.forEach((m, k) => {
      const inward = k ? "translate(0.3125rem, -0.3125rem)" : "translate(-0.3125rem, 0.3125rem)";
      loop(m.animate(["none", inward, "none"].map((transform) => ({ transform, easing: "ease-in-out" })), o));
    });
    return 1;
  }


  // The solved glow builds up over the solved sound, then stays at full.
  let revUp = false;
  // The glow builds with the solved sound as it's heard, reaching full at its loudest moment.
  function glowUp(peak) {
    revUp = false;
    const { times, levels } = SFX.rise("solved"), ms = times.at(-1) * 1000;
    // The pulse starts at its peak as the solved sound ends; the glow holds at full until then.
    const start = performance.now() + SFX.latency, top = flicker(peak, start + SFX.shape("solved").end * 1000);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const frames = levels.map((l, i) => ({ opacity: l * top, offset: times[i] * 1000 / ms }));
    const o = { duration: ms, fill: "backwards" };
    peak.animate(frames, o).startTime = start;
  }




  const starSVG = (label) =>
    `<svg class="star" viewBox="0 0 24 24" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><path d="M12 1.5l3.1 6.9 7.4.8-5.5 5 1.6 7.3L12 17.7l-6.6 3.8 1.6-7.3-5.5-5 7.4-.8z"/></svg>`;

  function fillResults() {
    const prev = S.prevBest;
    const record = !S.hints && (!prev || Math.floor(S.elapsed) < prev);
    const flawless = !S.hints && !S.mistakes;
    const streak = flawless && S.streak;
    const bestStreak = bestStreaks()[S.level] || 0;
    const newBestStreak = streak && S.prevBestStreak != null && streak > S.prevBestStreak;
    const row = ([k, v, hl, pulse]) => `<div class="stat${hl ? " starred" : pulse ? " pulsed" : ""}"><dt>${k}</dt><dd class="${hl || pulse ? "record" : ""}"><span>${v}</span>${hl ? starSVG(hl) : ""}</dd></div>`;
    $("#win-stats").innerHTML = [
      [["Level", levelName(S.level)]],
      [[record ? "Time • new best" : "Time", fmt(S.elapsed), record && "new record"], ["Previous best", prev ? fmt(prev) : "—"]],
      [["Hints used", S.hints], ["Errors", S.mistakes, null, !S.mistakes], streak && [newBestStreak ? "Flawless streak • new best" : "Flawless streak", streak, newBestStreak && "new best streak"], !newBestStreak && ["Best flawless streak", bestStreak]],
    ]
      .map((group) => group.filter(Boolean).map(row).join(""))
      .join('<div class="stat-div" role="separator"></div>');
    $("#win-note").hidden = !S.hints;
  }

  function win() {
    S.done = true;
    notesMode = false;
    $("#notes").setAttribute("aria-pressed", "false");
    sfx("solved");
    revUp = true;
    S.history = [];
    const best = store.get(BEST_KEY, {});
    const prev = best[S.level];
    S.prevBest = prev ?? null;
    const t = Math.floor(S.elapsed);
    if (!S.hints && (!prev || t < prev)) {
      best[S.level] = t;
      store.set(BEST_KEY, best);
    }
    if (!S.hints && !S.mistakes) {
      const st = store.get(STREAK_KEY, {});
      const sb = bestStreaks();
      S.prevBestStreak = sb[S.level] || 0;
      S.streak = st[S.level] = (st[S.level] || 0) + 1;
      store.set(STREAK_KEY, st);
      if (S.streak > S.prevBestStreak) { sb[S.level] = S.streak; store.set(STREAK_BEST_KEY, sb); }
    } else {
      // Errors and hints end the streak only once the grid is solved with them, so Reset grid can still save it.
      breakStreak();
    }
    fillResults();
    clearUi();
    clearTimeout(winTimer);
    winTimer = setTimeout(openWin, 3000);
  }
  // If the app was left before the results came up, they come up once play continues.
  let winPending = false;
  function openWin() {
    winPending = paused;
    if (paused || !S.done || document.querySelector("dialog[open]")) return;
    sfx("open");
    $("#win-sheet").showModal();
    sparks($("#win-sheet"), !S.hints && !S.mistakes);
  }

  let winTimer = 0;
  // Sparks in flight carry over between runs, so reopening the results never cuts them off.
  let sparkRun = 0, sparkWait = 0;
  const ps = [];
  function sparks(sheet, continuous) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cv = $("#sparks");
    if (!cv.showPopover) return;
    // Lift sparks still in flight above the newly opened sheet, so its backdrop doesn't blur them.
    if (cv.matches(":popover-open")) { cv.hidePopover(); cv.showPopover(); }
    // Wait for the sheet's opening slide, so sparks leave its resting top edge.
    const anims = sheet.getAnimations();
    if (anims.length) {
      const wait = ++sparkWait;
      Promise.all(anims.map((x) => x.finished)).then(() => {
        if (wait === sparkWait && sheet.open) sparks(sheet, continuous);
      }, () => {});
      return;
    }
    const run = ++sparkRun;
    const dpr = devicePixelRatio || 1;
    if (!cv.matches(":popover-open")) cv.showPopover();
    // Size and place the drawing from the canvas's real box; on iOS, 100vh can differ from innerHeight.
    const box = cv.getBoundingClientRect();
    const W = box.width, H = box.height;
    cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext("2d");
    ctx.scale(dpr, dpr);
    const color = getComputedStyle(sheet).getPropertyValue("--accent").trim();
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const emit = (n) => {
      const r = sheet.getBoundingClientRect();
      for (let k = 0; k < n; k++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
        const v = (0.45 + Math.random() * 0.7) * rem;
        ps.push({
          x: r.left - box.left + Math.random() * r.width, y: r.top - box.top,
          vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          life: 0, max: 70 + Math.random() * 50, w: 0.035 + Math.random() * 0.035,
        });
        // Sparks drawn in one frame tick across that frame, or across 60 ms for the opening burst.
        if (sheet.open) SFX.spark((ps.at(-1).x) / W, Math.random() * (n > 2 ? 0.06 : 0.016));
      }
    };
    const burstMs = 1000, rate = continuous ? 15 : 22;
    const g = 0.018 * rem;
    let t0 = 0, last = 0, next = 0, edge = 0, btns = 0, ended = false;
    // Once the sheet starts closing, no new sparks launch, but those in flight finish.
    const showing = () => !ended && sheet.open && !sheet.classList.contains("closing");
    emit(8);
    const tick = (now) => {
      if (run !== sparkRun) return;
      t0 ||= now;
      // After a pause (tab hidden), pick up where it left off instead of catching up.
      if (last && now - last > 100) {
        const gap = now - last - 1000 / 60;
        t0 += gap; if (next) next += gap; last = now - 1000 / 60;
      }
      const dt = last ? Math.min((now - last) / (1000 / 60), 3) : 1;
      const live = showing();
      ended = !live;
      const emitting = live && (continuous || now - t0 < burstMs);
      if (emitting && last) {
        // Sparks leave at random moments, averaging rate a second.
        next ||= now;
        let n = 0;
        for (; next <= now; n++) next += -Math.log(1 - Math.random()) / rate * 1000;
        emit(n);
      }
      last = now;
      ctx.clearRect(0, 0, W, H);
      // Rising sparks show only above the sheet's top edge, so they come out of it exactly.
      // Falling ones drop in front of it, fading out within 8rem and before the buttons.
      // After closing starts, keep the last edge; with the sheet gone, nothing hides rising sparks.
      if (live) {
        edge = sheet.getBoundingClientRect().top - box.top;
        btns = sheet.querySelector(".sheet-actions")?.getBoundingClientRect().top - box.top;
      }
      const above = new Path2D();
      above.rect(0, 0, W, edge);
      const fadeBelow = Math.max(rem, Math.min(8 * rem, (btns || Infinity) - edge - rem));
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      for (const q of ps) {
        const px = q.x, py = q.y;
        const drag = 0.985 ** dt;
        q.vy += g * dt; q.vx *= drag; q.vy *= drag;
        q.x += q.vx * dt; q.y += q.vy * dt; q.life += dt;
        const rising = q.vy < 0;
        const f = (1 - q.life / q.max) * (rising ? 1 : Math.min(1, 1 - (q.y - edge) / fadeBelow));
        if (f <= 0) { if (!rising && q.y > edge) q.life = q.max; continue; }
        const clip = rising && live;
        if (clip) { ctx.save(); ctx.clip(above); }
        ctx.globalAlpha = f;
        ctx.strokeStyle = color;
        ctx.lineWidth = q.w * rem * 3;
        ctx.beginPath(); ctx.moveTo(px - q.vx * 0.8, py - q.vy * 0.8); ctx.lineTo(q.x, q.y); ctx.stroke();
        ctx.strokeStyle = "#fff";
        ctx.globalAlpha = f * f;
        ctx.lineWidth = q.w * rem;
        ctx.stroke();
        // A white flash at the head for its first 6 frames, so each spark pops as it appears.
        if (q.life < 6) {
          ctx.globalAlpha = 1 - q.life / 6;
          ctx.fillStyle = "#fff";
          ctx.beginPath(); ctx.arc(q.x, q.y, q.w * rem * 3.5, 0, 2 * Math.PI); ctx.fill();
        }
        if (clip) ctx.restore();
      }
      for (let k = ps.length - 1; k >= 0; k--) if (ps[k].life >= ps[k].max) ps.splice(k, 1);
      if (ps.length || emitting) requestAnimationFrame(tick);
      else { ctx.clearRect(0, 0, W, H); cv.hidePopover(); }
    };
    requestAnimationFrame(tick);
  }

  // Reset and New game start from a clean slate: no brush, eraser, or Notes mode.
  function clearUi() {
    brush = 0;
    eraser = false;
    notesMode = false;
    $("#notes").setAttribute("aria-pressed", "false");
  }

  function makeGame(level) {
    const g = Sudoku.generate(level);
    return {
      level,
      puzzle: g.puzzle,
      solution: g.solution,
      clues: g.clues,
      sym: pickSym(),
      values: g.puzzle.slice(),
      notes: Array(81).fill(0),
      hinted: [],
      history: [],
      mistakes: 0,
      hints: 0,
      elapsed: 0,
      done: false,
    };
  }
  function startGame(game) {
    clearTimeout(winTimer); winPending = false;
    S = game;
    store.set("sudoku.level", game.level);
    clearUi();
    save();
    render();
  }
  function newGame(level, first = false) {
    $("#loading").hidden = false;
    setTimeout(() => {
      startGame(makeGame(level));
      $("#loading").hidden = true;
      if (first) { setPaused(true, true); save(); }
    }, 60);
  }

  // Timer
  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    const idle = paused || document.hidden || document.querySelector("dialog[open]") || !$("#loading").hidden;
    if (!S || S.done || idle) return;
    S.elapsed += Math.min(dt, 2);
    renderTime();
    if (Math.floor(S.elapsed) % 5 === 0) save();
  }, 500);
  // Leaving closes any open sheet at once and pauses the game, solved or not; the grid stays hidden until a press anywhere continues,
  // and that press also wakes the audio. Results that were showing come back up after it.
  const leave = () => {
    document.querySelectorAll("dialog[open]").forEach((dlg) => {
      if (dlg.id === "win-sheet" && !dlg.classList.contains("closing")) winPending = true;
      dlg.querySelector(".sheet-body").scrollTop = 0;
      dlg.close();
      dlg.classList.remove("closing");
    });
    if (S && $("#loading").hidden) setPaused(true);
    if (S) save();
  };
  document.addEventListener("visibilitychange", () => { last = performance.now(); if (document.hidden) leave(); });
  window.addEventListener("pagehide", leave);

  // Home Screen apps resume instead of reloading, so on launch and on each return, reload in place if the server has a newer version.
  // The service worker keeps the app on the device for offline play; offline, the check just fails and play goes on.
  const running = $("#version").textContent.trim().replace(/^v/, "");
  const sw = navigator.serviceWorker;
  if (sw) sw.register("sw.js").catch(() => {});
  async function fetchUpdate() {
    const reg = sw && (await sw.getRegistration().catch(() => null));
    if (!reg) return fetch(location.pathname, { cache: "reload" }).catch(() => {});
    await reg.update();
    const next = reg.installing || reg.waiting;
    if (!next) return;
    await new Promise((done) => {
      const check = () => { if (next.state === "activated" || next.state === "redundant") done(); };
      next.addEventListener("statechange", check);
      setTimeout(done, 15000);
      check();
    });
  }
  let checking = false;
  async function checkUpdate() {
    if (checking || document.hidden) return;
    checking = true;
    try {
      const { v } = await (await fetch("version.json", { cache: "no-store" })).json();
      const [tried, at] = (sessionStorage.getItem("sudoku.update") || "").split("@");
      if (v && v !== running && !(tried === v && Date.now() - at < 300000)) {
        sessionStorage.setItem("sudoku.update", v + "@" + Date.now());
        await fetchUpdate();
        save();
        location.reload();
      }
    } catch {} finally { checking = false; }
  }
  document.addEventListener("visibilitychange", checkUpdate);
  window.addEventListener("pageshow", (e) => { if (e.persisted) checkUpdate(); });
  checkUpdate();

  // Sheets
  function closeSheet(dlg, after) {
    if (!dlg.open || dlg.classList.contains("closing")) return;
    sfx("dismiss");
    dlg.classList.add("closing");
    setTimeout(() => {
      dlg.querySelector(".sheet-body").scrollTop = 0;
      dlg.close();
      dlg.classList.remove("closing");
      if (after) after();
    }, 200);
  }
  // Top buttons and dialog buttons click on, dismiss buttons click off, and toggles follow their state.
  document.querySelectorAll(".icon-btn, #solved-btn").forEach((b) => b.addEventListener("click", () => sfx("on")));
  document.querySelectorAll("dialog").forEach((dlg) => {
    dlg.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (b) sfx(b.matches("[data-close]") ? "off" : "on");
    });
    dlg.addEventListener("change", (e) => {
      if (e.target.type === "checkbox") sfx(e.target.checked ? "on" : "off");
    });
    // Swiping down or tapping outside closes the sheet, which plays the flutter down.
    const dismiss = () => {
      closeSheet(dlg);
    };
    // Only a press that also began outside the sheet closes it; sliding off a button does not.
    let downOutside = false;
    // The release closes it directly, without waiting for the browser's click, which touch handling may withhold.
    const outside = (e) => { const r = dlg.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
    dlg.addEventListener("pointerdown", (e) => { downOutside = e.isPrimary && e.button === 0 && outside(e); });
    window.addEventListener("pointerup", (e) => {
      const was = downOutside;
      downOutside = false;
      if (was && dlg.open && outside(e)) dismiss();
    });
    window.addEventListener("pointercancel", () => { downOutside = false; });
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) { if (!e.detail) dismiss(); }
      else if (e.target.closest("[data-close]")) closeSheet(dlg);
    });
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); closeSheet(dlg); });
    const body = document.createElement("div");
    body.className = "sheet-body";
    // Opening a sheet focuses its list, not its first button, which Safari would outline and scroll to.
    body.tabIndex = -1;
    body.autofocus = true;
    dlg.querySelector(".sheet-head").after(body);
    while (body.nextElementSibling && !body.nextElementSibling.matches(".sheet-actions")) body.append(body.nextElementSibling);
    const fit = () => {
      const max = body.scrollHeight - body.clientHeight;
      dlg.classList.toggle("scrolls", max > 1);
      dlg.classList.toggle("scrolled", max > 1 && body.scrollTop > 1);
      dlg.classList.toggle("more", max > 1 && body.scrollTop < max - 1);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(body);
    [...body.children].forEach((c) => ro.observe(c));
    body.addEventListener("scroll", fit, { passive: true });
    let drag = null;
    dlg.addEventListener("pointerdown", (e) => {
      if (e.button > 0 || !e.target.closest(".sheet-head")) return;
      drag = { id: e.pointerId, y: e.clientY, t: e.timeStamp, dy: 0, h: dlg.offsetHeight, raf: 0 };
      dlg.style.transition = "none";
      dlg.style.willChange = "transform";
    });
    window.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag.dy = Math.max(0, e.clientY - drag.y);
      const d = drag;
      d.raf ||= requestAnimationFrame(() => {
        d.raf = 0;
        if (drag !== d) return;
        dlg.style.transform = `translateY(${d.dy}px)`;
        dlg.style.setProperty("--scrim", String(1 - Math.min(d.dy / d.h, 1)));
      });
    });
    const endDrag = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { dy, t } = drag;
      drag = null;
      dlg.style.transition = "";
      dlg.style.willChange = "";
      dlg.style.transform = "";
      dlg.style.removeProperty("--scrim");
      const flick = dy > 30 && dy / Math.max(e.timeStamp - t, 1) > 0.5;
      if (dy > 90 || flick || (dy < 6 && e.target.closest(".grabber"))) dismiss();
    };
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
  });

  function renderLevels() {
    const best = store.get(BEST_KEY, {});
    const streaks = store.get(STREAK_KEY, {});
    const bests = bestStreaks();
    $("#levels").innerHTML = LEVELS.map(
      ([id, name, pips, desc]) => `<button type="button" class="level-option" role="radio" data-level="${id}" aria-checked="${id === pendingLevel}">
        <span class="pips">${[1, 2, 3, 4].map((n) => `<i class="${n <= pips ? "on" : ""}"></i>`).join("")}</span>
        <span><strong>${name}</strong><small>${desc}</small></span>
        <dl class="best"><dt>Best time</dt><dd>${best[id] ? fmt(best[id]) : "—"}</dd><dt>Flawless streak</dt><dd>${streaks[id] || 0} / best ${bests[id] || 0}</dd></dl>
      </button>`
    ).join("");
    $("#levels").querySelectorAll(".level-option").forEach((b) =>
      b.addEventListener("click", () => { pendingLevel = b.dataset.level; renderLevels(); })
    );
  }
  function openNew() {
    pendingLevel = S ? S.level : store.get("sudoku.level", DEFAULT_LEVEL);
    renderLevels();
    sfx("open");
    $("#new-sheet").showModal();
    // The current level starts selected, so scroll it fully into view, clear of the fade at the list's edges.
    const body = $("#new-sheet .sheet-body"), fade = parseFloat(getComputedStyle(body).paddingTop);
    const r = $("#levels [aria-checked=true]").getBoundingClientRect(), q = body.getBoundingClientRect();
    if (r.bottom > q.bottom - fade) body.scrollTop += r.bottom - q.bottom + fade;
    else if (r.top < q.top + fade) body.scrollTop -= q.top + fade - r.top;
  }
  $("#open-new").addEventListener("click", openNew);
  $("#pause").addEventListener("click", () => { if (S && $("#loading").hidden) { setPaused(true); save(); } });
  // The grid collapses to a scanline, swaps, and powers back on, in time with the reset sound.
  // Any slow work (building a new grid) runs during the collapse so the swap stays on time.
  function powerCycle(swap, prep) {
    const area = $(".board-area");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return void swap(prep && prep());
    const t0 = performance.now();
    area.classList.remove("blip-in");
    area.classList.add("blip-out");
    requestAnimationFrame(() => setTimeout(() => {
      const next = prep && prep();
      setTimeout(() => {
        swap(next);
        area.classList.replace("blip-out", "blip-in");
        setTimeout(() => area.classList.remove("blip-in"), 640);
      }, Math.max(0, 340 - (performance.now() - t0)));
    }));
  }
  $("#start").addEventListener("click", () => {
    sfx("reset");
    closeSheet($("#new-sheet"));
    powerCycle(startGame, () => makeGame(pendingLevel));
  });
  $("#solved-btn").addEventListener("click", () => { fillResults(); sfx("open"); $("#win-sheet").showModal(); sparks($("#win-sheet"), !S.hints && !S.mistakes); });
  $("#win-new").addEventListener("click", () => closeSheet($("#win-sheet"), openNew));

  function resetGame() {
    Object.assign(S, {
      values: S.puzzle.slice(),
      notes: Array(81).fill(0),
      hinted: [],
      history: [],
      mistakes: 0,
      hints: 0,
      elapsed: 0,
      done: false,
    });
    clearUi();
    save();
    render();
    renderTime();
  }
  $("#open-reset").addEventListener("click", () => { if (S) { sfx("open"); $("#reset-sheet").showModal(); } });
  $("#do-reset").addEventListener("click", () => { sfx("reset"); closeSheet($("#reset-sheet")); powerCycle(resetGame); });

  function setHue(id) {
    document.documentElement.dataset.hue = id;
    store.set("sudoku.hue", id);
    try { localStorage.setItem("sudoku.hue", id); } catch {}
    renderHues();
  }
  function renderHues() {
    const cur = document.documentElement.dataset.hue || "ember";
    $("#hues").innerHTML = COLORS.map(
      ([id, name, hex]) => `<button type="button" class="hue" role="radio" data-color="${id}" aria-label="${name}" title="${name}" aria-checked="${id === cur}" style="--swatch:${hex}"></button>`
    ).join("");
    $("#hue-name").textContent = (COLORS.find((c) => c[0] === cur) || COLORS[0])[1];
    $("#hues").querySelectorAll(".hue").forEach((b) => b.addEventListener("click", () => setHue(b.dataset.color)));
  }
  $("#open-hue").addEventListener("click", () => {
    renderHues();
    $("#set-timer").checked = settings.timer;
    $("#set-errors").checked = settings.errors;
    $("#set-sol").checked = settings.sol;
    $("#set-autonotes").checked = settings.autoNotes;
    $("#set-sound").checked = settings.sound;
    showVolume();
    disarmClear();
    sfx("open");
    $("#hue-sheet").showModal();
  });
  // Clearing settings and data takes two presses: the first arms the button for 3 s, the second erases and restarts.
  let clearTimer = 0;
  const clearBtn = $("#clear-data");
  const disarmClear = () => { clearTimeout(clearTimer); clearBtn.classList.remove("armed"); clearBtn.textContent = "Clear settings / data"; };
  clearBtn.addEventListener("click", () => {
    if (!clearBtn.classList.contains("armed")) {
      clearBtn.classList.add("armed");
      clearBtn.textContent = "Press again to clear";
      clearTimer = setTimeout(disarmClear, 3000);
      return;
    }
    wiped = true;
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith("sudoku.")) localStorage.removeItem(k);
    } catch {}
    location.reload();
  });
  [["#set-timer", "timer"], ["#set-errors", "errors"], ["#set-sol", "sol"], ["#set-autonotes", "autoNotes"], ["#set-sound", "sound"]].forEach(([sel, key]) =>
    $(sel).addEventListener("change", (e) => {
      settings[key] = e.target.checked;
      store.set("sudoku.settings", settings);
      SFX.enabled = settings.sound;
      showVolume();
      render();
    })
  );
  function showVolume() {
    const r = $("#set-volume");
    r.value = settings.volume;
    r.disabled = !settings.sound;
    r.style.setProperty("--fill", `${settings.volume}%`);
    $("#vol-val").textContent = `${settings.volume}%`;
  }
  $("#set-volume").addEventListener("input", (e) => {
    settings.volume = Math.max(MIN_VOLUME, +e.target.value);
    store.set("sudoku.settings", settings);
    showVolume();
  });
  $("#set-volume").addEventListener("change", () => sfx("on"));
  // iOS only drags a range input from its small thumb, which is hard to catch at the ends,
  // so the whole Volume row takes the touch and the thumb jumps to the finger.
  {
    const r = $("#set-volume");
    const row = r.closest(".volume");
    const at = (x) => {
      const box = r.getBoundingClientRect();
      const thumb = parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.125;
      const f = Math.min(1, Math.max(0, (x - box.left - thumb / 2) / (box.width - thumb)));
      const v = Math.max(MIN_VOLUME, Math.round(f * r.max / r.step) * r.step);
      if (v !== +r.value) { r.value = v; r.dispatchEvent(new Event("input")); }
    };
    let id = null;
    row.addEventListener("pointerdown", (e) => {
      if (r.disabled || e.button > 0 || e.clientX < r.getBoundingClientRect().left - 16) return;
      e.preventDefault();
      id = e.pointerId;
      row.setPointerCapture(id);
      at(e.clientX);
    });
    row.addEventListener("pointermove", (e) => { if (e.pointerId === id) at(e.clientX); });
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      r.dispatchEvent(new Event("change"));
    };
    row.addEventListener("pointerup", end);
    row.addEventListener("pointercancel", end);
    ["mousedown", "touchstart", "click"].forEach((t) => row.addEventListener(t, (e) => { if (e.target === r || id !== null || t === "click") e.preventDefault(); }, { passive: false }));
  }

  // Tools
  $("#undo").addEventListener("click", undo);
  // A hint takes two taps, like Reset grid: the Hint button asks first.
  function askHint() {
    if (!S || S.done || S.hints >= MAX_HINTS || S.values.every((v, k) => v === S.solution[k])) return;
    $("#hint-left").textContent = `${MAX_HINTS - S.hints} of ${MAX_HINTS}`;
    sfx("open");
    $("#hint-sheet").showModal();
  }
  $("#hint").addEventListener("click", () => { sfx("on"); askHint(); });
  $("#do-hint").addEventListener("click", () => closeSheet($("#hint-sheet"), hint));
  // On desktop, a secondary click anywhere toggles Notes mode.
  document.addEventListener("pointerdown", (e) => {
    if (e.button === 2 && e.pointerType !== "touch" && !paused && !document.querySelector("dialog[open]") && !$("#notes").disabled) toggleNotes();
  });
  // Drop the hint flash once it plays, so a later copy of the board (the solved glow) doesn't replay it.
  boardEl.addEventListener("animationend", (e) => { if (e.animationName === "hint-glow") e.target.classList.remove("flash"); });
  const toggleNotes = () => {
    if ($("#notes").disabled) return;
    notesMode = !notesMode;
    sfx(notesMode ? "on" : "off");
    $("#notes").setAttribute("aria-pressed", String(notesMode));
    save();
    render();
  };
  $("#notes").addEventListener("click", toggleNotes);

  document.addEventListener("keydown", (e) => {
    if (paused) { if (!e.repeat && !["Meta", "Control", "Alt", "Shift"].includes(e.key)) { e.preventDefault(); setPaused(false); } return; }
    if (document.querySelector("dialog[open]") || !S) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key)) { keyTap(Number(e.key)); return; }
    if (e.key === "Escape") { drop(); return; }
    if (["Backspace", "Delete", "0"].includes(e.key)) { toggleEraser(); return; }
    if (e.key.toLowerCase() === "n") { toggleNotes(); return; }
    if (e.key.toLowerCase() === "h") { askHint(); return; }
  });

  // A press plays the sound its release will make, and the release then acts in silence, so sounds are never late.
  // While held, keys and Notes show an in-between look and only switch on release.
  // Exceptions: Start and Reset click on press but keep the reset sound with the power cycle; touches inside a sheet that scrolls stay silent until release, since a press there may start a scroll. Tapping outside a sheet plays its dismiss sound on release, as it closes.
  function pressSounds(t, open) {
    const el = t.closest("button, label.toggle");
    if (!el) return [];
    if (el.disabled) return [];
    if (el.id === "erase") return S ? [eraser ? "off" : "on"] : [];
    if (el.matches(".key")) return S ? [brush === keys.indexOf(el) + 1 ? "keyOff" : "keyOn"] : [];
    if (el.id === "notes") return [notesMode ? "off" : "on"];
    if (el.matches(".cell")) return cellSounds(+el.dataset.i);
    if (el.id === "undo") return S && !S.done && S.history.length ? ["erase"] : [];
    if (el.id === "hint") return S && !S.done && S.values.some((v, k) => v !== S.solution[k]) ? ["on"] : [];
    if (el.matches("label")) { const c = el.querySelector("input"); return c.disabled ? [] : [c.checked ? "off" : "on"]; }
    if (el.matches("#start, #do-reset")) return ["on"];
    // Buttons only click on press; a dialog plays its open or close sound as it actually opens or closes, on release.
    if (el.matches("[data-close]")) return ["off"];
    if (el.matches("#win-new, .icon-btn, #solved-btn")) return ["on"];
    return open ? ["on"] : [];
  }
  let clearPaid = 0;
  const settle = (ms) => { clearTimeout(clearPaid); clearPaid = setTimeout(() => { prepaid.length = 0; }, ms); };
  document.addEventListener("pointerdown", (e) => {
    flush();
    buzz = false;
    away = null;
    clearTimeout(clearPaid);
    prepaid.length = 0;
    unhold();
    unpress();
    if (paused) { if (e.isPrimary) resumeId = e.pointerId; return; }
    if (e.button !== 0 || !e.isPrimary) return;
    const t = e.target, open = document.querySelector("dialog[open]");
    // Tapping away deselects on release, so a drag or scroll doesn't count.
    if (!open && !t.closest("button, a, input, label, dialog, #board, .controls")) { away = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; }
    pressed = t.closest("button:not(:disabled)");
    pressId = e.pointerId;
    // Debounce: a second press on the same control right after its release is contact bounce, not a tap.
    if (pressed && lastAct.el === pressed && performance.now() - lastAct.at < BOUNCE_MS) { acted = { el: pressed, until: performance.now() + 700 }; pressed = null; return; }
    t.closest("button, label.toggle")?.classList.add("pressing");
    const hold = t.closest(".key:not(:disabled), #notes:not(:disabled)");
    if (hold) { hold.classList.toggle("was-on", hold.getAttribute("aria-pressed") === "true"); hold.classList.add("held"); heldAt = performance.now(); }
    const names = pressSounds(t, open);
    buzz = names.length > 0;
    const body = e.pointerType === "touch" && t.closest(".sheet-body");
    if (body && body.scrollHeight > body.clientHeight + 1) return;
    names.forEach(sfx);
    prepaid.push(...names);
  }, true);
  // The click follows the release; if none comes (the finger slid off), the paid-for sounds lapse.
  // The held look stays until the click has switched the control, so the old state never shows for a frame in between.
  // It also stays for a minimum time and remembers whether the control was on when pressed, so a quick tap still shows it.
  const HOLD_MIN_MS = 110;
  let unholdTimer = 0, heldAt = 0;
  const unhold = () => { clearTimeout(unholdTimer); document.querySelectorAll(".held").forEach((el) => el.classList.remove("held", "was-on")); };
  const unholdSoon = (ms) => { clearTimeout(unholdTimer); unholdTimer = setTimeout(unhold, Math.max(ms, HOLD_MIN_MS - (performance.now() - heldAt))); };
  // A release on the pressed button acts right there, instead of waiting for the browser's click, which a slightly shifted or long touch never sends. The browser's own click, if it does come, is dropped.
  const SLOP = 10;
  const BOUNCE_MS = 120;
  let pressed = null, pressId = -1, acted = null, pending = null, lastAct = { el: null, at: 0 }, away = null;
  window.addEventListener("pointermove", (e) => { if (away && e.pointerId === away.id && Math.hypot(e.clientX - away.x, e.clientY - away.y) > SLOP) away = null; }, true);
  // A release still waiting out the held look's minimum time acts at once when the next press lands.
  function flush() { if (pending) { clearTimeout(pending.timer); pending.fire(); } }
  window.addEventListener("click", (e) => {
    if (!e.isTrusted || !acted) return;
    const mine = acted.el.contains(e.target) && performance.now() < acted.until;
    acted = null;
    if (mine) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  // The pressed look is a class rather than :active, so it clears the moment a press turns into a scroll.
  const unpress = () => document.querySelectorAll(".pressing").forEach((el) => el.classList.remove("pressing"));
  // A press that turns into a scroll is dropped: its pressed look clears, its release does nothing, and its sounds lapse.
  const dropPress = () => { pressed = null; acted = null; away = null; buzz = false; unpress(); unhold(); settle(0); };
  document.addEventListener("scroll", () => { if (pressed || away || document.querySelector(".pressing")) dropPress(); }, true);
  window.addEventListener("pointerup", (e) => {
    if (paused) { if (e.pointerId === resumeId) setPaused(false); resumeId = null; return; }
    const a = away;
    away = null;
    if (a && e.pointerId === a.id && Math.hypot(e.clientX - a.x, e.clientY - a.y) <= SLOP) drop();
    unpress();
    unholdSoon(120); settle(120);
    const el = pressed;
    pressed = null;
    if (!el || e.pointerId !== pressId || el.disabled || !el.isConnected) return;
    const r = el.getBoundingClientRect();
    if (e.clientX < r.left - SLOP || e.clientX > r.right + SLOP || e.clientY < r.top - SLOP || e.clientY > r.bottom + SLOP) return;
    acted = { el, until: performance.now() + 700 };
    // A held control switches and drops its held look in the same step, once the held look has shown for its minimum time, so no in-between frame is painted.
    lastAct = { el, at: performance.now() };
    const fire = () => { pending = null; if (!el.disabled && el.isConnected) el.click(); unhold(); };
    const wait = el.classList.contains("held") ? HOLD_MIN_MS - (performance.now() - heldAt) : 0;
    if (wait > 0) { clearTimeout(unholdTimer); settle(wait + 120); pending = { fire, timer: setTimeout(fire, wait) }; } else fire();
  }, true);
  window.addEventListener("pointercancel", () => { pressed = null; away = null; buzz = false; unpress(); unholdSoon(0); settle(120); }, true);
  // A press that made a sound buzzes as the finger lifts, since iOS only allows the haptic then.
  let buzz = false;
  window.addEventListener("touchend", () => { if (buzz) { buzz = false; rumble(); } }, true);
  window.addEventListener("click", (e) => { if (!haptic.contains(e.target)) settle(0); }, true);
  window.addEventListener("click", (e) => { if (!haptic.contains(e.target)) unhold(); });

  // Boot
  const saved = store.get(KEY, null);
  if (saved && Array.isArray(saved.puzzle) && saved.puzzle.length === 81) {
    S = { hinted: [], history: [], hints: 0, mistakes: 0, ...saved };
    S.values.forEach((v, i) => { if (v || S.puzzle[i]) S.notes[i] = 0; });
    if (S.done && S.prevBest === undefined) {
      const best = store.get(BEST_KEY, {})[S.level];
      S.prevBest = !S.hints && S.record !== false && best === Math.floor(S.elapsed) ? null : best ?? null;
    }
    delete S.record;
    const ui = S.ui || {};
    eraser = ui.eraser === true;
    brush = !eraser && ui.brush >= 1 && ui.brush <= 9 ? Math.floor(ui.brush) : 0;
    notesMode = ui.notes === true && !S.done;
    setPaused(ui.paused === true, ui.ready === true);
    $("#notes").setAttribute("aria-pressed", String(notesMode));
    commit();
    render();
  } else {
    newGame(store.get("sudoku.level", DEFAULT_LEVEL), true);
  }

  // Staging only: Solve fills the whole grid with its answers, keeping any errors or hints already made, and solves it.
  if (!location.hostname.endsWith("github.io")) {
    const btn = $("#debug-solve");
    btn.hidden = false;
    btn.addEventListener("click", () => {
      if (!S || S.done || paused || !$("#loading").hidden) return;
      for (let k = 0; k < 81; k++) { S.values[k] = S.solution[k]; S.notes[k] = 0; }
      S.history = [];
      eraser = false;
      win();
      save();
      render();
    });
  }
})();


// Behave like an app, not a page: no double-tap magnifier or zoom, text selection, callout menu, or dragging.
// Ending a touch without its default stops iOS treating two taps as a double tap; buttons act on release themselves, so only links, toggles, and the slider still need the browser's tap.
document.addEventListener("touchend", (e) => {
  if (e.cancelable && !e.target.closest?.("a, input, label")) e.preventDefault();
}, { passive: false });
["dblclick", "contextmenu", "selectstart", "dragstart"].forEach((t) => document.addEventListener(t, (e) => e.preventDefault()));

document.addEventListener("touchmove", (e) => {
  const dlg = document.querySelector("dialog[open]");
  if (!dlg) return;
  const body = e.target.closest?.(".sheet-body");
  if (body && dlg.contains(body) && body.scrollHeight > body.clientHeight) return;
  e.preventDefault();
}, { passive: false });
