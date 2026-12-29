// A grayscale page of the grid's starting clues, with each letter's Solat listed underneath.
(() => {
  const $ = (s) => document.querySelector(s);
  const q = new URLSearchParams(location.hash.slice(1));
  const sym = (q.get("sym") || "").split(".").filter((k) => window.SOL.glyphs[k]);
  const grid = (q.get("grid") || "").split("").map(Number);
  const glyph = (k) => `<svg class="sym" viewBox="${window.SOL.box.join(" ")}" aria-hidden="true"><path transform="scale(1,-1)" d="${window.SOL.glyphs[k]}"/></svg>`;
  if (sym.length === 9 && grid.length === 81) {
    $("#level").textContent = q.get("level") || "";
    $("#grid").innerHTML = grid.map((v) => `<div>${v ? glyph(sym[v - 1]) : ""}</div>`).join("");
    $("#key").innerHTML = sym.map((k) => `<li>${glyph(k)}<b>${k}</b><span>${solatExample(k)}</span></li>`).join("");
  }
  $("#do-print").addEventListener("click", () => print());
  // A new tab closes; a page opened in place goes back to the game.
  $("#done").addEventListener("click", () => {
    close();
    setTimeout(() => { if (history.length > 1) history.back(); else location.href = "./"; }, 100);
  });
})();
