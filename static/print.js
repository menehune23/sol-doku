// A grayscale page of the grid's starting clues, or its solution, with each letter's Solat listed underneath.
(() => {
  const $ = (s) => document.querySelector(s);
  const q = new URLSearchParams(location.hash.slice(1));
  const sym = (q.get("sym") || "").split(".").filter((k) => window.SOL.glyphs[k]);
  const digits = (k) => (q.get(k) || "").split("").map(Number);
  const grid = digits("grid"), solution = digits("solution");
  const ok = sym.length === 9 && grid.length === 81;
  const glyph = (k) => `<svg class="sym" viewBox="${window.SOL.box.join(" ")}" aria-hidden="true"><path transform="scale(1,-1)" d="${window.SOL.glyphs[k]}"/></svg>`;
  // The solution draws the added letters as outlines, so the starting clues still stand out.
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
  // The same page as a one-page Letter PDF, drawn with the PDF's built-in fonts.
  const W = { // Helvetica and Helvetica-Bold widths for a to z and space, in thousandths of the font size.
    r: [556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 278],
    b: [556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 278],
  };
  const width = (t, f, size) => [...t].reduce((n, c) => n + (W[f][c === " " ? 26 : c.charCodeAt(0) - 97] || 556), 0) * size / 1000;
  const pdf = (solved) => {
    const out = [], n = (v) => +v.toFixed(2);
    const text = (x, y, font, size, t, gray = 0) => out.push(`${gray} g BT /${font} ${size} Tf ${n(x)} ${n(y)} Td (${t}) Tj ET`);
    // Sol glyphs are drawn in font units, then scaled to fit a box of the given height centered at x, y.
    const [bx, , bw, bh] = window.SOL.box;
    const draw = (k, x, y, h, hollow) => {
      const s = h / bh;
      const path = window.SOL.glyphs[k].replace(/([MLHVCZ])([^MLHVCZ]*)/g, (_, c, a) => {
        const v = a.trim().split(/[\s,]+/).filter(Boolean).map(Number);
        if (c === "Z") return "h ";
        // A command can repeat its numbers, and a move's extra pairs are lines.
        if (c === "H" || c === "V") return v.map((a) => (c === "H" ? (draw.x = a) : (draw.y = a), `${draw.x} ${draw.y} l `)).join("");
        const size = c === "C" ? 6 : 2;
        let r = "";
        for (let j = 0; j < v.length; j += size) {
          [draw.x, draw.y] = v.slice(j + size - 2, j + size);
          r += v.slice(j, j + size).join(" ") + (c === "C" ? " c " : c === "M" && !j ? " m " : " l ");
        }
        return r;
      });
      out.push(`q ${n(s)} 0 0 ${n(s)} ${n(x - (bx + bw / 2) * s)} ${n(y - bh / 2 * s)} cm 0 g ${hollow ? "18 w 1 j " + path + "S" : path + "f"} Q`);
    };
    const L = 107.5, R = 504.5, top = 742, cell = (R - L) / 9, gy = top - 30;
    text(L, top - 18, "HB", 18, "SOL-DOKU");
    const level = ((q.get("level") || "") + (solved ? " solution" : "")).toUpperCase();
    text(R - level.length * 6.6, top - 16, "C", 11, level, 0.27);
    grid.forEach((v, i) => {
      const d = v || (solved ? solution[i] : 0);
      if (d) draw(sym[d - 1], L + (i % 9 + 0.5) * cell, gy - (Math.floor(i / 9) + 0.5) * cell, cell * 0.58, !v);
    });
    for (let j = 1; j < 9; j++) {
      const t = j % 3 ? "0.53 G 0.57 w" : "0 G 1.42 w", x = L + j * cell, y = gy - j * cell;
      out.push(`${t} ${n(x)} ${n(gy)} m ${n(x)} ${n(gy - 9 * cell)} l S ${n(L)} ${n(y)} m ${n(R)} ${n(y)} l S`);
    }
    out.push(`0 G 2.13 w ${L} ${n(gy - 9 * cell)} ${n(9 * cell)} ${n(9 * cell)} re S`);
    sym.forEach((k, i) => {
      const y = gy - 9 * cell - 27 - i * 20.4, x = L + 42;
      draw(k, L + 7, y + 3.5, 12.8);
      text(x - 15, y, "C", 13, k);
      let ex = x + 42;
      text(ex, y, "HO", 12, "as in ", 0.53);
      ex += width("as in ", "r", 12);
      // The example word alternates plain and bracketed parts; the bracketed sound is black, bold, and underlined.
      window.SOLAT[k].split(/[[\]]/).forEach((t, j) => {
        const w = width(t, j % 2 ? "b" : "r", 12);
        if (j % 2) out.push(`0 G 0.85 w ${n(ex)} ${n(y - 2.2)} m ${n(ex + w)} ${n(y - 2.2)} l S`);
        text(ex, y, j % 2 ? "HB" : "H", 12, t, j % 2 ? 0 : 0.53);
        ex += w;
      });
    });
    const url = "menehune23.github.io/sol-doku";
    text(306 - url.length * 3, 42, "C", 10, url, 0.27);
    const body = out.join("\n");
    const fonts = { H: "Helvetica", HB: "Helvetica-Bold", HO: "Helvetica-Oblique", C: "Courier" };
    const objs = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << ${Object.keys(fonts).map((f, i) => `/${f} ${i + 5} 0 R`).join(" ")} >> >> >>`,
      `<< /Length ${body.length} >>\nstream\n${body}\nendstream`,
      ...Object.values(fonts).map((f) => `<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`),
    ];
    let doc = "%PDF-1.4\n";
    const at = objs.map((o, i) => { const p = doc.length; doc += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
    const xref = doc.length;
    doc += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((p) => String(p).padStart(10, "0") + " 00000 n \n").join("")}`;
    return doc + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  };
  // iOS can't print a page from a Home Screen app, so on iOS the buttons share a PDF instead; the share sheet can print it.
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const output = (solved) => {
    const file = new File([pdf(solved)], `sol-doku-${solved ? "solution" : "grid"}.pdf`, { type: "application/pdf" });
    if (ios && navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
    show(solved);
    print();
  };
  $("#print-grid").addEventListener("click", () => output(false));
  $("#print-solution").addEventListener("click", () => output(true));
  addEventListener("afterprint", () => show(false));
  // A new tab closes; a page opened in place goes back to the game.
  $("#close").addEventListener("click", () => {
    close();
    setTimeout(() => { if (history.length > 1) history.back(); else location.href = "./"; }, 100);
  });
})();
