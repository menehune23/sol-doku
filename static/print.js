// A one-page Letter PDF of the grid's starting clues or its solution, with each letter's Solat listed underneath and the game's fonts embedded.
(() => {
  const [, , bw, bh] = window.SOL.box;
  // Each glyph's ink is centered on its spot, measured once in a hidden SVG.
  const ns = "http://www.w3.org/2000/svg", mid = {};
  let probe;
  const center = (k) => mid[k] ||= (() => {
    if (!probe) {
      probe = document.body.appendChild(document.createElementNS(ns, "svg"));
      probe.style.cssText = "position: absolute; width: 0; height: 0";
    }
    const p = probe.appendChild(document.createElementNS(ns, "path"));
    p.setAttribute("d", window.SOL.glyphs[k]);
    const b = p.getBBox();
    p.remove();
    return [b.x + b.width / 2, b.y + b.height / 2];
  })();
  const F = window.PDF_FONTS;
  const RULES = "Fill every row, column, and 3\u00d73 box with all nine symbols.";
  const width = (t, f, size, spacing = 0) => [...t].reduce((n, c) => n + F[f].widths[c.charCodeAt(0) - 32], 0) * size / 1000 + t.length * spacing;
  const pdf = ({ level: name, sym, grid, solution }, solved) => {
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
      out.push(`q ${+s.toFixed(5)} 0 0 ${+s.toFixed(5)} ${n(x - center(k)[0] * s)} ${n(y - center(k)[1] * s)} cm ${gray} g ${path}f Q`);
    };
    const L = 107.5, R = 504.5, top = 742, cell = (R - L) / 9, gy = top - 30;
    text(L, top - 18, "T", 18, "SOL-DOKU", { spacing: 1.08 });
    const level = (name + (solved ? " solution" : "")).toUpperCase();
    text(R - width(level, "T", 12, 0.72) + 0.72, top - 17, "T", 12, level, { gray: 0.27, spacing: 0.72 });
    // The solution draws the added letters in light gray, so the starting clues still stand out.
    grid.forEach((v, i) => {
      const d = v || (solved ? solution[i] : 0);
      if (d) draw(sym[d - 1], L + (i % 9 + 0.5) * cell, gy - (Math.floor(i / 9) + 0.5) * cell, cell * 0.44, v ? 0 : 0.6);
    });
    // Thin cell lines go first, so the thick box lines sit on top where they cross.
    for (const j of [1, 2, 4, 5, 7, 8, 3, 6]) {
      const t = j % 3 ? "0.53 G 0.57 w" : "0 G 1.42 w", x = L + j * cell, y = gy - j * cell;
      out.push(`${t} ${n(x)} ${n(gy)} m ${n(x)} ${n(gy - 9 * cell)} l S ${n(L)} ${n(y)} m ${n(R)} ${n(y)} l S`);
    }
    out.push(`0 G 2.13 w ${L} ${n(gy - 9 * cell)} ${n(9 * cell)} ${n(9 * cell)} re S`);
    // Where each letter's example word starts.
    const ex = L + 90;
    sym.forEach((k, i) => {
      const y = gy - 9 * cell - 32 - i * 25.5;
      draw(k, L + 9, y + 4.4, 16);
      text(L + 34, y, "M", 16, k);
      let x = ex;
      text(x, y, "R", 15, "as in ", { gray: 0.53, slant: 0.2 });
      x += width("as in ", "R", 15);
      // The example word alternates plain and bracketed parts; the bracketed sound is black and bold.
      window.SOLAT[k].split(/[[\]]/).forEach((t, j) => {
        const f = j % 2 ? "B" : "R";
        text(x, y, f, 15, t, { gray: j % 2 ? 0 : 0.53 });
        x += width(t, f, 15);
      });
    });
    // The rules fill the space right of the legend, in a cut-corner box like the app's buttons.
    // The box starts past the longest example word of any letter, so it's the same on every grid.
    const edge = ex + width("as in ", "R", 15) + Math.max(...Object.values(window.SOLAT).map((w) =>
      w.split(/[[\]]/).reduce((n, t, j) => n + width(t, j % 2 ? "B" : "R", 15), 0)));
    const bt = gy - 9 * cell - 32 + 12.4, bx = edge + 24, pad = 18, cut = 10, size = 14, lead = 20;
    const lines = [];
    RULES.split(" ").forEach((w) => {
      const t = lines.length ? `${lines.at(-1)} ${w}` : w;
      if (lines.length && width(t, "R", size) <= R - bx - 2 * pad) lines[lines.length - 1] = t;
      else lines.push(w);
    });
    // The padding runs from the heading's cap height and the last line's baseline, so it looks even on all four sides.
    const hy = bt - pad - F.M.cap * 13 / 1000, last = hy - 25 - (lines.length - 1) * lead, bb = last - pad;
    text(bx + pad, hy, "M", 13, "// HOW TO PLAY", { spacing: 0.5 });
    lines.forEach((t, i) => text(bx + pad, hy - 25 - i * lead, "R", size, t, { gray: 0.53 }));
    out.push(`0.75 G 1 w ${n(bx + cut)} ${n(bt)} m ${n(R)} ${n(bt)} l ${n(R)} ${n(bb + cut)} l ${n(R - cut)} ${n(bb)} l ${n(bx)} ${n(bb)} l ${n(bx)} ${n(bt - cut)} l h S`);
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
          `<< /Type /Font /Subtype /TrueType /BaseFont /${name} /FirstChar 32 /LastChar 215 /Widths [${widths.join(" ")}] /FontDescriptor ${o + 1} 0 R /Encoding /WinAnsiEncoding >>`,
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
  // On iPhone and iPad, the PDF goes to the share sheet, which can print or save it even from a Home Screen app.
  // Elsewhere it opens in a new tab, where the browser can print or save it.
  // Its name is unique to the grid and level, e.g. sol-doku-easy-k3x9q2.pdf.
  window.printPdf = (game, solved) => {
    const bytes = pdf(game, solved);
    const id = [...JSON.stringify([game.grid, game.sym])].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261).toString(36);
    const file = new File([bytes], `sol-doku-${game.level.toLowerCase()}-${id}${solved ? "-solution" : ""}.pdf`, { type: "application/pdf" });
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (ios && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
    window.open(URL.createObjectURL(file), "_blank");
  };
})();
