// A grayscale page of the grid's starting clues, or its solution, with each letter's Solat listed underneath.
(() => {
  const $ = (s) => document.querySelector(s);
  const q = new URLSearchParams(location.hash.slice(1));
  const sym = (q.get("sym") || "").split(".").filter((k) => window.SOL.glyphs[k]);
  const digits = (k) => (q.get(k) || "").split("").map(Number);
  const grid = digits("grid"), solution = digits("solution");
  const ok = sym.length === 9 && grid.length === 81;
  const glyph = (k) => `<svg class="sym" viewBox="${window.SOL.box.join(" ")}" aria-hidden="true"><path transform="scale(1,-1)" d="${window.SOL.glyphs[k]}"/></svg>`;
  // The solution shows the added letters in gray, so the starting clues still stand out.
  const show = (solved) => {
    if (!ok) return;
    $("#level").textContent = (q.get("level") || "") + (solved ? " solution" : "");
    $("#grid").innerHTML = grid.map((v, i) => {
      const d = v || (solved ? solution[i] : 0);
      return `<div${v ? "" : ' class="added"'}>${d ? glyph(sym[d - 1]) : ""}</div>`;
    }).join("");
  };
  show(false);
  if (ok) $("#key").innerHTML = sym.map((k) => `<li>${glyph(k)}<b>${k}</b><span>${solatExample(k)}</span></li>`).join("");
  $("#print-solution").hidden = solution.length !== 81;
  $("#print-grid").addEventListener("click", () => { show(false); print(); });
  $("#print-solution").addEventListener("click", () => { show(true); print(); });
  addEventListener("afterprint", () => show(false));
  // A new tab closes; a page opened in place goes back to the game.
  $("#close").addEventListener("click", () => {
    close();
    setTimeout(() => { if (history.length > 1) history.back(); else location.href = "./"; }, 100);
  });
})();
