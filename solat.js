// Each Sol letter's Solat, with an English word that has its sound; the brackets mark the sound.
window.SOLAT = {
  h: "[h]ot", a: "[a]pple", e: "p[e]t", i: "s[i]t", ah: "h[o]t", u: "h[u]t", uu: "p[u]t",
  w: "[w]et", o: "n[o]", oo: "f[oo]d", y: "[y]es", ee: "m[ee]t", ey: "n[a]me", ahy: "l[i]ke", yoo: "h[u]ge",
  b: "[b]uy", p: "[p]ay", d: "[d]ay", j: "[j]am", jh: "fu[si]on", t: "[t]en", thh: "[th]is", tth: "[th]ink",
  f: "[f]ar", v: "[v]ast", g: "[g]o", k: "[k]aya[k]", l: "[l]it", m: "[m]y", n: "[n]o", r: "[r]est",
  s: "[s]ay", z: "[z]oo", sh: "[sh]oe", ch: "[ch]at",
};
// The example word, with its Sol sound in bold.
window.solatExample = (k) => "<i>as in</i> " + window.SOLAT[k].replace(/\[([^\]]+)\]/g, "<b>$1</b>");
