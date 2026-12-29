// A grayscale page of the grid's starting clues, with each letter's Solat listed underneath, that opens as a PDF of the grid or its solution.
(() => {
  const $ = (s) => document.querySelector(s);
  const q = new URLSearchParams(location.hash.slice(1));
  const sym = (q.get("sym") || "").split(".").filter((k) => window.SOL.glyphs[k]);
  const digits = (k) => (q.get(k) || "").split("").map(Number);
  const grid = digits("grid"), solution = digits("solution");
  const ok = sym.length === 9 && grid.length === 81;
  const [, , bw, bh] = window.SOL.box;
  // Each glyph's ink is centered on its spot, measured once in a hidden SVG.
  const ns = "http://www.w3.org/2000/svg", probe = document.body.appendChild(document.createElementNS(ns, "svg")), mid = {};
  probe.style.cssText = "position: absolute; width: 0; height: 0";
  const center = (k) => mid[k] ||= (() => {
    const p = probe.appendChild(document.createElementNS(ns, "path"));
    p.setAttribute("d", window.SOL.glyphs[k]);
    const b = p.getBBox();
    p.remove();
    return [b.x + b.width / 2, b.y + b.height / 2];
  })();
  const glyph = (k) => {
    const [cx, cy] = center(k);
    return `<svg class="sym" viewBox="${cx - bw / 2} ${-cy - bh / 2} ${bw} ${bh}" aria-hidden="true"><path transform="scale(1,-1)" d="${window.SOL.glyphs[k]}"/></svg>`;
  };
  if (ok) {
    $("#level").textContent = q.get("level") || "";
    $("#grid").innerHTML = grid.map((v) => `<div>${v ? glyph(sym[v - 1]) : ""}</div>`).join("");
    $("#key").innerHTML = sym.map((k) => `<li>${glyph(k)}<b>${k}</b><span>${solatExample(k)}</span></li>`).join("");
  }
  $("#print-solution").hidden = solution.length !== 81;
  // The page as a one-page Letter PDF, written here with the game's fonts embedded.
  const F = window.PDF_FONTS;
  const width = (t, f, size, spacing = 0) => [...t].reduce((n, c) => n + F[f].widths[c.charCodeAt(0) - 32], 0) * size / 1000 + t.length * spacing;
  const pdf = (solved) => {
    const out = [], n = (v) => +v.toFixed(2);
    // Text starts at x, y; a slant draws a sloped version, as the game does for italics.
    const text = (x, y, f, size, t, { gray = 0, spacing = 0, slant = 0 } = {}) =>
      out.push(`${gray} g BT /${f} ${size} Tf ${n(spacing)} Tc 1 0 ${slant} 1 ${n(x)} ${n(y)} Tm (${t.replace(/[\\()]/g, "\\$&")}) Tj ET`);
    // Sol glyphs are drawn in font units, scaled to fit a box of the given height, with their ink centered at x, y.
    const draw = (k, x, y, h, gray = 0) => {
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
      out.push(`q ${n(s)} 0 0 ${n(s)} ${n(x - center(k)[0] * s)} ${n(y - center(k)[1] * s)} cm ${gray} g ${path}f Q`);
    };
    const L = 107.5, R = 504.5, top = 742, cell = (R - L) / 9, gy = top - 30;
    text(L, top - 18, "T", 18, "SOL-DOKU", { spacing: 1.08 });
    const level = ((q.get("level") || "") + (solved ? " solution" : "")).toUpperCase();
    text(R - width(level, "T", 12, 0.72) + 0.72, top - 17, "T", 12, level, { gray: 0.27, spacing: 0.72 });
    // The solution draws the added letters in light gray, so the starting clues still stand out.
    grid.forEach((v, i) => {
      const d = v || (solved ? solution[i] : 0);
      if (d) draw(sym[d - 1], L + (i % 9 + 0.5) * cell, gy - (Math.floor(i / 9) + 0.5) * cell, cell * 0.44, v ? 0 : 0.6);
    });
    for (let j = 1; j < 9; j++) {
      const t = j % 3 ? "0.53 G 0.57 w" : "0 G 1.42 w", x = L + j * cell, y = gy - j * cell;
      out.push(`${t} ${n(x)} ${n(gy)} m ${n(x)} ${n(gy - 9 * cell)} l S ${n(L)} ${n(y)} m ${n(R)} ${n(y)} l S`);
    }
    out.push(`0 G 2.13 w ${L} ${n(gy - 9 * cell)} ${n(9 * cell)} ${n(9 * cell)} re S`);
    sym.forEach((k, i) => {
      const y = gy - 9 * cell - 32 - i * 25.5;
      draw(k, L + 9, y + 4.4, 16);
      text(L + 34, y, "M", 16, k);
      let x = L + 105;
      text(x, y, "T", 15, "as in ", { gray: 0.53, slant: 0.2 });
      x += width("as in ", "T", 15);
      // The example word alternates plain and bracketed parts; the bracketed sound is black and bold.
      window.SOLAT[k].split(/[[\]]/).forEach((t, j) => {
        const f = j % 2 ? "B" : "T";
        text(x, y, f, 15, t, { gray: j % 2 ? 0 : 0.53 });
        x += width(t, f, 15);
      });
    });
    const url = "menehune23.github.io/sol-doku";
    text(306 - (width(url, "M", 10, 0.4) - 0.4) / 2, 42, "M", 10, url, { gray: 0.27, spacing: 0.4 });
    const body = out.join("\n"), keys = Object.keys(F);
    // Each font takes three objects after the first four: the font, its descriptor, and its file.
    const objs = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << ${keys.map((f, i) => `/${f} ${5 + 3 * i} 0 R`).join(" ")} >> >> >>`,
      `<< /Length ${body.length} >>\nstream\n${body}\nendstream`,
      ...keys.flatMap((f, i) => {
        const { name, widths, bbox, ascent, descent, cap, ttf } = F[f], file = atob(ttf), o = 5 + 3 * i;
        return [
          `<< /Type /Font /Subtype /TrueType /BaseFont /${name} /FirstChar 32 /LastChar 126 /Widths [${widths.join(" ")}] /FontDescriptor ${o + 1} 0 R /Encoding /WinAnsiEncoding >>`,
          `<< /Type /FontDescriptor /FontName /${name} /Flags 32 /FontBBox [${bbox.join(" ")}] /ItalicAngle 0 /Ascent ${ascent} /Descent ${descent} /CapHeight ${cap} /StemV 80 /FontFile2 ${o + 2} 0 R >>`,
          `<< /Length ${file.length} /Length1 ${file.length} >>\nstream\n${file}\nendstream`,
        ];
      }),
    ];
    let doc = "%PDF-1.4\n";
    const at = objs.map((o, i) => { const p = doc.length; doc += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
    const xref = doc.length;
    doc += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((p) => String(p).padStart(10, "0") + " 00000 n \n").join("")}`;
    doc += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    return Uint8Array.from(doc, (c) => c.charCodeAt(0));
  };
  // The PDF opens in a new tab, where the browser can print or save it.
  const openPdf = (solved) => {
    const url = URL.createObjectURL(new Blob([pdf(solved)], { type: "application/pdf" }));
    if (!window.open(url, "_blank")) location.href = url;
  };
  $("#print-grid").addEventListener("click", () => openPdf(false));
  $("#print-solution").addEventListener("click", () => openPdf(true));
  // A new tab closes; a page opened in place goes back to the game.
  $("#close").addEventListener("click", () => {
    close();
    setTimeout(() => { if (history.length > 1) history.back(); else location.href = "./"; }, 100);
  });
})();
