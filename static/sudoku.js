// Sudoku generator, solver and difficulty grader.
const Sudoku = (() => {
  const ALL = 0x1ff;
  const UNITS = [];
  for (let r = 0; r < 9; r++) UNITS.push([...Array(9)].map((_, c) => r * 9 + c));
  for (let c = 0; c < 9; c++) UNITS.push([...Array(9)].map((_, r) => r * 9 + c));
  for (let b = 0; b < 9; b++) {
    const r0 = Math.floor(b / 3) * 3, c0 = (b % 3) * 3;
    UNITS.push([...Array(9)].map((_, k) => (r0 + Math.floor(k / 3)) * 9 + c0 + (k % 3)));
  }
  const rowOf = (i) => Math.floor(i / 9);
  const colOf = (i) => i % 9;
  const boxOf = (i) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);
  const PEERS = [...Array(81)].map((_, i) => {
    const s = new Set([...UNITS[rowOf(i)], ...UNITS[9 + colOf(i)], ...UNITS[18 + boxOf(i)]]);
    s.delete(i);
    return [...s];
  });
  const bitCount = (m) => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
  const lowDigit = (m) => 31 - Math.clz32(m & -m) + 1;
  const digitsOf = (m) => { const d = []; for (let k = 1; k <= 9; k++) if (m & (1 << (k - 1))) d.push(k); return d; };

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Backtracking search; returns number of solutions found (up to limit). Fills `out` with the first.
  function search(grid, limit, randomize, out) {
    const g = Int8Array.from(grid);
    const rows = new Uint16Array(9), cols = new Uint16Array(9), boxes = new Uint16Array(9);
    for (let i = 0; i < 81; i++) {
      if (!g[i]) continue;
      const b = 1 << (g[i] - 1);
      if ((rows[rowOf(i)] | cols[colOf(i)] | boxes[boxOf(i)]) & b) return 0;
      rows[rowOf(i)] |= b; cols[colOf(i)] |= b; boxes[boxOf(i)] |= b;
    }
    let count = 0;
    const rec = () => {
      let best = -1, bestMask = 0, bestN = 10;
      for (let i = 0; i < 81; i++) {
        if (g[i]) continue;
        const m = ALL & ~(rows[rowOf(i)] | cols[colOf(i)] | boxes[boxOf(i)]);
        const n = bitCount(m);
        if (n < bestN) { best = i; bestMask = m; bestN = n; if (n <= 1) break; }
      }
      if (best < 0) {
        if (count === 0 && out) out.set(g);
        return ++count >= limit;
      }
      if (!bestMask) return false;
      const ds = digitsOf(bestMask);
      if (randomize) shuffle(ds);
      const r = rowOf(best), c = colOf(best), bx = boxOf(best);
      for (const d of ds) {
        const b = 1 << (d - 1);
        g[best] = d; rows[r] |= b; cols[c] |= b; boxes[bx] |= b;
        if (rec()) return true;
        g[best] = 0; rows[r] &= ~b; cols[c] &= ~b; boxes[bx] &= ~b;
      }
      return false;
    };
    rec();
    return count;
  }

  const countSolutions = (grid, limit = 2) => search(grid, limit, false, null);
  function solve(grid) {
    const out = new Int8Array(81);
    return search(grid, 1, false, out) ? Array.from(out) : null;
  }
  function randomSolution() {
    const out = new Int8Array(81);
    search(new Int8Array(81), 1, true, out);
    return Array.from(out);
  }

  const SEE = new Uint8Array(81 * 81);
  PEERS.forEach((ps, i) => ps.forEach((p) => (SEE[i * 81 + p] = 1)));
  const sees = (a, b) => SEE[a * 81 + b] === 1;
  // Cells that see every cell in cells.
  const commonPeers = (cells) => PEERS[cells[0]].filter((p) => cells.every((c) => sees(c, p)));
  function combos(a, n, from = 0, pick = [], out = []) {
    if (pick.length === n) out.push(pick.slice());
    else for (let k = from; k < a.length; k++) { pick.push(a[k]); combos(a, n, k + 1, pick, out); pick.pop(); }
    return out;
  }
  // Units where a letter has exactly two spots; one of the two must hold it.
  const strongLinks = (cand, b) => UNITS.map((u) => u.filter((i) => cand[i] & b)).filter((p) => p.length === 2);

  // Techniques by the level that adds them, easiest first. A grid may need any mix of its level's techniques and those below, and must need its own (see LEVELS).
  const LEVEL_TECHS = {
    easy: ["box"],
    medium: ["line"],
    hard: ["naked", "locked", "nakedPair"],
    expert: ["xwing", "hiddenPair", "nakedTriple", "hiddenTriple"],
    master: ["swordfish", "turbot", "ywing", "xyzwing", "wwing", "coloring"],
  };
  const TECHS = Object.values(LEVEL_TECHS).flat();
  const T = Object.fromEntries(TECHS.map((t, k) => [t, 1 << k]));
  const ANY = (1 << TECHS.length) - 1;

  // Human-style solver. Returns the set of techniques it needed, as T bits, using only those in allow, or -1 when they aren't enough.
  // It always uses the easiest technique that makes progress. steps, if given, gets each step's T bit.
  function grade(grid, allow = ANY, steps) {
    const val = Int8Array.from(grid);
    const cand = new Uint16Array(81);
    for (let i = 0; i < 81; i++) {
      if (val[i]) continue;
      let m = ALL;
      for (const p of PEERS[i]) if (val[p]) m &= ~(1 << (val[p] - 1));
      cand[i] = m;
    }
    const place = (i, d) => {
      val[i] = d; cand[i] = 0;
      const b = ~(1 << (d - 1));
      for (const p of PEERS[i]) cand[p] &= b;
    };
    let used = 0;
    for (;;) {
      let empty = 0;
      for (let i = 0; i < 81; i++) {
        if (val[i]) continue;
        if (!cand[i]) return -1;
        empty++;
      }
      if (!empty) return used;
      const t = single(val, cand, place, allow) || eliminate(cand, allow);
      if (!t) return -1;
      used |= t;
      if (steps) steps.push(t);
    }
  }

  // Places every single found by the easiest single technique in allow. Returns its T bit, or 0.
  function single(val, cand, place, allow) {
    let found = false;
    const hidden = (units) => {
      for (const u of units) {
        for (let d = 1; d <= 9; d++) {
          const b = 1 << (d - 1);
          let pos = -1, n = 0;
          for (const i of u) if (cand[i] & b) { pos = i; n++; }
          if (n === 1) { place(pos, d); found = true; }
        }
      }
      return found;
    };
    // Box: a full house (the last empty cell of a row or column), or the only spot for a letter in a box.
    for (let u = 0; u < 18; u++) {
      const e = UNITS[u].filter((i) => !val[i]);
      if (e.length === 1) { place(e[0], lowDigit(cand[e[0]])); found = true; }
    }
    if (hidden(UNITS.slice(18)) || !(allow & T.line)) return found ? T.box : 0;
    if (hidden(UNITS.slice(0, 18))) return T.line;
    if (!(allow & T.naked)) return 0;
    for (let i = 0; i < 81; i++) if (!val[i] && bitCount(cand[i]) === 1) { place(i, lowDigit(cand[i])); found = true; }
    return found ? T.naked : 0;
  }

  // Naked subset: n cells in a unit that hold only n letters between them; those letters can't be elsewhere in the unit.
  const nakedSubset = (n) => (cand, strip) => {
    for (const u of UNITS) {
      for (const set of combos(u.filter((i) => cand[i] && bitCount(cand[i]) <= n), n)) {
        const m = set.reduce((m, i) => m | cand[i], 0);
        if (bitCount(m) === n) strip(u, m, set);
      }
    }
  };
  // Hidden subset: n letters that fit in only the same n cells of a unit; those cells can't hold anything else.
  const hiddenSubset = (n) => (cand, strip) => {
    for (const u of UNITS) {
      const ds = [];
      for (let k = 0; k < 9; k++) {
        const c = u.filter((i) => cand[i] & (1 << k)).length;
        if (c >= 2 && c <= n) ds.push(k);
      }
      for (const set of combos(ds, n)) {
        const keep = set.reduce((m, k) => m | (1 << k), 0);
        const cells = u.filter((i) => cand[i] & keep);
        if (cells.length === n) strip(cells, ALL & ~keep);
      }
    }
  };
  // Fish (X-Wing for 2, Swordfish for 3): a letter whose spots in n rows lie in the same n columns can't be elsewhere in those columns. Likewise with rows and columns swapped.
  const fish = (n) => (cand, strip) => {
    for (const [lines, cross] of [[0, 9], [9, 0]]) {
      const at = lines ? rowOf : colOf;
      for (let k = 0; k < 9; k++) {
        const b = 1 << k, base = [];
        for (let l = 0; l < 9; l++) {
          const pos = UNITS[lines + l].filter((i) => cand[i] & b);
          if (pos.length >= 2 && pos.length <= n) base.push(pos);
        }
        for (const set of combos(base, n)) {
          const keep = set.flat(), xs = new Set(keep.map(at));
          if (xs.size === n) for (const x of xs) strip(UNITS[cross + x], b, keep);
        }
      }
    }
  };

  const RULES = {
    // Locked candidates (pointing and claiming).
    locked(cand, strip) {
      for (let u = 0; u < 27; u++) {
        for (let d = 1; d <= 9; d++) {
          const b = 1 << (d - 1);
          const pos = UNITS[u].filter((i) => cand[i] & b);
          if (pos.length < 2) continue;
          if (u >= 18) {
            if (pos.every((i) => rowOf(i) === rowOf(pos[0]))) strip(UNITS[rowOf(pos[0])], b, pos);
            if (pos.every((i) => colOf(i) === colOf(pos[0]))) strip(UNITS[9 + colOf(pos[0])], b, pos);
          } else if (pos.every((i) => boxOf(i) === boxOf(pos[0]))) {
            strip(UNITS[18 + boxOf(pos[0])], b, pos);
          }
        }
      }
    },
    nakedPair: nakedSubset(2),
    xwing: fish(2),
    hiddenPair: hiddenSubset(2),
    nakedTriple: nakedSubset(3),
    hiddenTriple: hiddenSubset(3),
    swordfish: fish(3),
    // Turbot fish (Skyscraper, 2-String Kite): two strong links on a letter, joined where one end of each sees the other. One of the two far ends holds the letter, so cells that see both can't.
    turbot(cand, strip) {
      for (let k = 0; k < 9; k++) {
        const b = 1 << k, links = strongLinks(cand, b);
        for (const [p, q] of combos(links, 2)) {
          for (const [a1, a2] of [p, [p[1], p[0]]]) {
            for (const [b1, b2] of [q, [q[1], q[0]]]) {
              if (new Set([a1, a2, b1, b2]).size === 4 && sees(a1, b1)) strip(commonPeers([a2, b2]), b);
            }
          }
        }
      }
    },
    // Y-Wing: a pivot with candidates AB sees one cell with AC and one with BC, so C can't be in any cell that sees both of those.
    ywing(cand, strip) {
      for (let i = 0; i < 81; i++) {
        const m = cand[i];
        if (bitCount(m) !== 2) continue;
        const wings = PEERS[i].filter((p) => bitCount(cand[p]) === 2 && bitCount(cand[p] & m) === 1);
        for (const [x, y] of combos(wings, 2)) {
          const a = cand[x], c = cand[y], z = a & c & ~m;
          if (z && (a & m) !== (c & m)) strip(commonPeers([x, y]), z, [i]);
        }
      }
    },
    // XYZ-Wing: a pivot with ABC sees cells with AC and BC, so C can't be in any cell that sees all three.
    xyzwing(cand, strip) {
      for (let i = 0; i < 81; i++) {
        const m = cand[i];
        if (bitCount(m) !== 3) continue;
        const wings = PEERS[i].filter((p) => bitCount(cand[p]) === 2 && !(cand[p] & ~m));
        for (const [x, y] of combos(wings, 2)) if (cand[x] !== cand[y]) strip(commonPeers([i, x, y]), cand[x] & cand[y]);
      }
    },
    // W-Wing: two cells with the same AB that don't see each other, where a strong link on A has one end seeing each. One of them is B, so cells that see both can't be.
    wwing(cand, strip) {
      const pairs = [];
      for (let i = 0; i < 81; i++) if (bitCount(cand[i]) === 2) pairs.push(i);
      for (const [p, q] of combos(pairs, 2)) {
        const m = cand[p];
        if (cand[q] !== m || sees(p, q)) continue;
        for (const d of digitsOf(m)) {
          const a = 1 << (d - 1);
          for (const [s, t] of strongLinks(cand, a)) {
            if ([s, t].some((i) => i === p || i === q)) continue;
            if ((sees(s, p) && sees(t, q)) || (sees(s, q) && sees(t, p))) strip(commonPeers([p, q]), m & ~a);
          }
        }
      }
    },
    // Simple coloring: a letter's strong links form chains whose cells alternate between two colors, one of which holds the letter.
    // If two cells of one color see each other, that color can't hold it. A cell that sees both colors can't hold it either.
    coloring(cand, strip) {
      for (let k = 0; k < 9; k++) {
        const b = 1 << k, adj = new Map();
        for (const [s, t] of strongLinks(cand, b)) {
          for (const [x, y] of [[s, t], [t, s]]) (adj.get(x) || adj.set(x, []).get(x)).push(y);
        }
        const color = new Map();
        for (const start of adj.keys()) {
          if (color.has(start)) continue;
          const sides = [[], []], stack = [start];
          color.set(start, 0);
          while (stack.length) {
            const i = stack.pop();
            sides[color.get(i)].push(i);
            for (const j of adj.get(i)) if (!color.has(j)) { color.set(j, 1 - color.get(i)); stack.push(j); }
          }
          for (const side of sides) if (side.some((i) => side.some((j) => sees(i, j)))) strip(side, b);
          const chain = new Set([...sides[0], ...sides[1]]);
          for (let i = 0; i < 81; i++) {
            if (!(cand[i] & b) || chain.has(i)) continue;
            if (sides.every((side) => side.some((j) => sees(i, j)))) strip([i], b);
          }
        }
      }
    },
  };

  // Removes candidates with the easiest technique in allow that can. Returns that technique's T bit, or 0.
  function eliminate(cand, allow = ANY) {
    let changed = false;
    const strip = (cells, mask, keep = []) => {
      for (const i of cells) {
        if (keep.includes(i) || !(cand[i] & mask)) continue;
        cand[i] &= ~mask; changed = true;
      }
    };
    for (const t of TECHS) {
      if (!RULES[t] || !(allow & T[t])) continue;
      RULES[t](cand, strip);
      if (changed) return T[t];
    }
    return 0;
  }

  // The cells a solver could fill next from grid: singles first, then singles after eliminations. Each step is [cell, digit].
  function nextSteps(grid) {
    const cand = new Uint16Array(81);
    for (let i = 0; i < 81; i++) {
      if (grid[i]) continue;
      let m = ALL;
      for (const p of PEERS[i]) if (grid[p]) m &= ~(1 << (grid[p] - 1));
      cand[i] = m;
    }
    for (;;) {
      const steps = new Map();
      for (let i = 0; i < 81; i++) if (!grid[i] && bitCount(cand[i]) === 1) steps.set(i, lowDigit(cand[i]));
      for (const u of UNITS) {
        for (let d = 1; d <= 9; d++) {
          const pos = u.filter((i) => !grid[i] && cand[i] & (1 << (d - 1)));
          if (pos.length === 1 && !steps.has(pos[0])) steps.set(pos[0], d);
        }
      }
      if (steps.size) return [...steps];
      if (!eliminate(cand)) return [];
    }
  }

  // Clue floors spread the drop in clues across the levels, so each is a similar step up from the one below.
  const MIN_CLUES = { easy: 40, medium: 35, hard: 32 };
  // Master grids need several of their own steps, so they're clearly harder than Expert.
  const MIN_OWN_STEPS = { master: 2 };
  // Naked singles alone don't make a grid Hard; it must also need a technique that takes notes.
  const NOT_NEEDED = T.naked;

  // allow: the techniques a grid may use. need: its level's own techniques, of which it must need minOwn steps.
  const LEVELS = {};
  let allow = 0;
  for (const [id, ts] of Object.entries(LEVEL_TECHS)) {
    const own = ts.reduce((m, t) => m | T[t], 0);
    allow |= own;
    LEVELS[id] = { allow, need: own & ~NOT_NEEDED, minClues: MIN_CLUES[id] || 0, minOwn: MIN_OWN_STEPS[id] || 1 };
  }

  function dig(solution, cfg) {
    const puzzle = solution.slice();
    let clues = 81;
    const order = shuffle([...Array(41).keys()]);
    for (const i of order) {
      const pair = i === 40 ? [40] : [i, 80 - i];
      if (clues - pair.length < cfg.minClues) continue;
      for (const p of pair) puzzle[p] = 0;
      const ok = countSolutions(puzzle, 2) === 1 && grade(puzzle, cfg.allow) >= 0;
      if (ok) clues -= pair.length;
      else for (const p of pair) puzzle[p] = solution[p];
    }
    return { puzzle, clues };
  }

  // Builds a symmetric puzzle with a unique solution whose hardest needed technique belongs to the requested level.
  function generate(level = "medium", budgetMs = 2500) {
    const cfg = LEVELS[level] || LEVELS.medium;
    const start = Date.now();
    let best = null;
    do {
      const solution = randomSolution();
      const { puzzle, clues } = dig(solution, cfg);
      const steps = [], used = grade(puzzle, cfg.allow, steps);
      const fits = steps.filter((t) => t & cfg.need).length >= cfg.minOwn;
      const score = (fits ? 1000 : 0) + (31 - Math.clz32(used)) * 100 - clues;
      if (!best || score > best.score) best = { puzzle, solution, clues, used, fits, score };
      if (fits) break;
    } while (Date.now() - start < budgetMs);
    return { level, puzzle: best.puzzle, solution: best.solution, clues: best.clues, used: best.used, fits: best.fits };
  }

  return { generate, solve, countSolutions, grade, T, LEVELS, nextSteps, PEERS, UNITS, rowOf, colOf, boxOf };
})();
if (typeof module !== "undefined") module.exports = Sudoku;
