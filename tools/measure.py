"""Measures the contrast of every text and outline in Chrome, in all nine colors, and lists any below its level."""
import asyncio, io, json, sys
from PIL import Image
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8079/"
HUES = sys.argv[2].split(",") if len(sys.argv) > 2 else ["signal", "ember", "sand", "lime", "patina", "ion", "nebula", "flare", "steel"]
LEVEL = {1: 4.5, 2: 7.0, 3: 12.0}
PROBE = """
.probe-color, .probe-color * { color: transparent !important; fill: transparent !important; stroke: transparent !important;
  text-shadow: none !important; filter: none !important; text-decoration-color: transparent !important; caret-color: transparent !important; }
.probe-color.key::after, .probe-color .key::after { background: transparent !important; }
.probe-border { border-color: transparent !important; box-shadow: none !important; }
.probe-bg { background: transparent !important; }
.probe-off { visibility: hidden !important; }
.probe-knob::after { visibility: hidden !important; }
"""
JS = """(el, [prop, pseudo]) => {
  const cs = getComputedStyle(el, pseudo);
  let op = 1; for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
  const r = el.getBoundingClientRect();
  const bw = ['Top', 'Right', 'Bottom', 'Left'].map((s) => parseFloat(cs['border' + s + 'Width']) || 0);
  return { c: cs[prop], op, x: r.x, y: r.y, w: r.width, h: r.height, bw, vis: getComputedStyle(el).visibility !== 'hidden' && r.width > 0 && r.height > 0 };
}"""


def parse(c):
    c = c.strip()
    if c.startswith("rgb"):
        v = c[c.index("(") + 1:-1].replace("/", ",").replace(" ", ",").split(",")
        v = [x for x in v if x]
        return [float(x) for x in v[:3]], float(v[3]) if len(v) > 3 else 1.0
    if c.startswith("color(srgb"):
        body = c[len("color(srgb"):-1].strip()
        a = 1.0
        if "/" in body: body, a = body.split("/"); a = float(a)
        return [float(x) * 255 for x in body.split()], a
    raise ValueError(c)


def lum(c):
    c = [v / 255 for v in c]
    c = [v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def ratio(a, b):
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + 0.05) / (y + 0.05)


WORST = {}


async def shot(page, x, y, w, h):
    if w < 1 or h < 1: return []
    png = await page.screenshot(clip={"x": max(x, 0), "y": max(y, 0), "width": w, "height": h}, animations="disabled")
    img = Image.open(io.BytesIO(png)).convert("RGB")
    return list(img.get_flattened_data()) if hasattr(img, "get_flattened_data") else list(img.getdata())


async def measure(page, sel, prop="color", probe="color", limit=12, side="both", pseudo=None):
    """Lowest contrast of sel's color over what's behind it, across its visible matches.
    Text and fills are measured over their own box with them hidden. A border is measured over the band it covers,
    with it hidden, and over the band just outside it (side picks "in", "out", or "both")."""
    worst = None
    for el in (await page.query_selector_all(sel))[:limit]:
        await el.evaluate("e => e.scrollIntoView({ block: 'center', inline: 'nearest' })")
        await page.wait_for_timeout(50)
        info = await el.evaluate(JS, [prop, pseudo])
        if not info["vis"]: continue
        rgb, a = parse(info["c"])
        a *= info["op"]
        if a == 0: continue
        x, y, w, h = info["x"], info["y"], info["w"], info["h"]
        cls = "probe-" + probe
        await el.evaluate("(e, c) => e.classList.add(c)", cls)
        px = []
        if pseudo and probe == "border":
            # A pseudo-element's border, like a note triangle, is measured over its cell's empty left edge.
            px = await shot(page, x + w * 0.06, y + h * 0.4, w * 0.12, h * 0.2)
        elif probe == "border":
            t, r_, b_, l = info["bw"]
            # The middle of the first side that has a border, away from rounded corners.
            if t: band = (x + w * 0.3, y, w * 0.4, t, 0, -3)
            elif l: band = (x, y + h * 0.3, l, h * 0.4, -3, 0)
            elif b_: band = (x + w * 0.3, y + h - b_, w * 0.4, b_, 0, b_ + 1)
            else: band = (x + w - r_, y + h * 0.3, r_, h * 0.4, r_ + 1, 0)
            bx, by, bw_, bh, dx, dy = band
            bw_, bh = max(bw_, 1), max(bh, 1)
            if side in ("in", "both"): px += await shot(page, bx, by, bw_, bh)
            if side in ("out", "both"): px += await shot(page, bx + dx, by + dy, max(bw_, 2) if dx else bw_, max(bh, 2) if dy else bh)
        elif probe in ("off", "knob", "bg"):
            px = await shot(page, x + w * 0.4, y + h * 0.35, max(w * 0.2, 1), max(h * 0.3, 1))
        else:
            # 1px in from each edge, so a rounded clip edge isn't counted as background.
            px = await shot(page, x + 1, y + 1, w - 2, h - 2)
        await el.evaluate("(e, c) => e.classList.remove(c)", cls)
        if not px: continue
        rs = sorted((ratio([rgb[i] * a + p[i] * (1 - a) for i in range(3)], p), p) for p in px)
        r, bgp = rs[len(rs) // 100]  # 1st percentile: ignores stray antialiased pixels
        if worst is None or r < worst: worst = r; WORST[sel] = ("#%02X%02X%02X" % tuple(bgp), info["c"])
    return worst


async def run():
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.connect_over_cdp("http://localhost:29229")
        errors = []
        for hue in HUES:
            # A fresh context per color, so no grid carries over: the app saves its grid as a page closes.
            ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1)
            await ctx.add_init_script(f"localStorage.setItem('sudoku.hue', '{hue}')")
            page = await ctx.new_page()
            page.on("pageerror", lambda e: errors.append(str(e)))
            res = {}
            async def m(name, level, sel, prop="color", probe="color", **kw):
                try: r = await measure(page, sel, prop, probe, **kw)
                except Exception as e: print(hue, name, "skipped:", str(e).splitlines()[0], flush=True); r = None
                res[name] = (level, None if r is None else round(r, 2))
            await page.goto(URL)
            await page.add_style_tag(content=PROBE)
            await page.wait_for_timeout(600)
            # READY
            await m("READY", 3, ".pause-label b")
            await m("READY text", 2, ".pause-label p")
            await m("READY prompt", 2, ".pause-label small")
            await page.mouse.click(195, 400); await page.mouse.up()
            await page.wait_for_timeout(500)
            await m("kicker", 1, ".brand .kicker")
            await m("title", 2, ".brand h1")
            await m("top icons", 3, ".icon-btn svg")
            await m("top icon borders", 1, ".icon-btn", "borderTopColor", "border")
            await m("status labels", 2, ".status .label")
            await m("status sub labels", 2, ".status .sub")
            await m("status sub values", 3, ".status .sub b")
            await m("level name", 3, "#stat-level")
            await m("time/errors", 3, "#stat-time, #stat-mistakes:not(.bad)")
            await m("status border", 1, ".status", "borderTopColor", "border")
            await m("divider", 1, ".status > div + div", "borderLeftColor", "border")
            await m("starting letters", 3, ".cell.given .v")
            await m("minor grid lines", 1, ".cell:not(.c8):not(.c2):not(.c5)", "borderRightColor", "border")
            await m("board border (box line)", 2, ".board", "borderTopColor", "border")
            await m("corner marks", 2, ".frame i", "borderTopColor", "border")
            await m("tool labels", 3, ".tool:not(:disabled) span")
            await m("tool icons", 3, ".tool:not(:disabled) svg")
            await m("disabled tool", 1, ".tool:disabled span")
            await m("tool borders", 1, ".tool:not([hidden])", "borderTopColor", "border")
            await m("key symbols", 3, ".key:not(#erase) b")
            await m("eraser", 3, "#erase:not(:disabled) svg")
            await m("disabled eraser", 1, "#erase:disabled svg")
            await m("key borders", 1, ".key", "borderTopColor", "border")
            await m("solat labels", 1 if hue == "steel" else 2, ".sol-guide > span:first-child")
            await m("solat value", 2, "#stat-sol")
            await m("info icon", 1 if hue == "steel" else 2, ".footer .info svg")
            await m("version", 1, ".footer .version")
            # Your letters: three correct, then one wrong.
            g = await page.evaluate("JSON.parse(localStorage.getItem('sudoku.v1'))")
            names = await page.evaluate("""Object.fromEntries([...document.querySelectorAll('.cell.given')].map(c => [c.querySelector('.v').dataset.v, c.getAttribute('aria-label').split(', ')[2]]))""")
            empty = [i for i in range(81) if not g["values"][i]]
            d = g["solution"][empty[0]]
            await page.click(f'.key[aria-label="Enter {names[str(d)]}"]'); await page.wait_for_timeout(150)
            for i in [i for i in empty if g["solution"][i] == d][:3]:
                await page.click(f'.cell[data-i="{i}"]'); await page.wait_for_timeout(150)
            await page.wait_for_timeout(1200)
            await m("your letters (matching)", 2, ".cell.same:not(.given) .v")
            await m("matching starting letters", 3, ".cell.same.given .v")
            await m("other letters dimmed", 1, ".board.matching .cell:not(.same) .v")
            await m("lit cell outline", 2, ".cell.same", "borderTopColor", "border", pseudo="::before")
            await m("solat letters", 2, "#stat-sol")
            await m("example word", 1 if hue == "steel" else 2, ".sol-ex")
            await m("example match", 2, ".sol-ex b")
            await m("as in", 1 if hue == "steel" else 2, ".sol-ex i")
            await m("undo enabled", 3, "#undo span")
            await m("lit key symbol", 1, ".key.preview b")
            await page.click(".key.preview"); await page.wait_for_timeout(300)
            await m("your letters", 2, ".cell:not(.given):not(.wrong) .v .sym")
            await m("eraser", 3, "#erase:not(:disabled) svg")
            wrong = next(i for i in empty if g["solution"][i] != d and not any(g["solution"][j] == d for j in range(81) if j // 9 == i // 9 and False))
            await page.click(f'.key[aria-label="Enter {names[str(d)]}"]'); await page.wait_for_timeout(150)
            await page.click(f'.cell[data-i="{wrong}"]'); await page.wait_for_timeout(150)
            await page.click(".key.preview"); await page.wait_for_timeout(1200)
            await m("wrong letters", 3, ".cell.wrong .v")
            await m("error count red", 2, "#stat-mistakes.bad")
            await page.click("#undo"); await page.wait_for_timeout(400)
            # Notes
            await page.click("#notes"); await page.wait_for_timeout(200)
            await m("notes tool on", 3, "#notes span")
            await m("notes tool border on", 2, "#notes", "borderTopColor", "border")
            await m("notes-mode key borders", 2, ".key:not(.preview)", "borderTopColor", "border")
            await m("notes-mode key symbols", 3, ".pad .key:not(.preview):not(#erase) b")
            await m("notes tool icon on", 3, "#notes svg")
            g = await page.evaluate("JSON.parse(localStorage.getItem('sudoku.v1'))")
            empties = [await page.query_selector(f'.cell[data-i="{i}"]') for i in range(81) if not g["values"][i]][:6]
            for k in (1, 2):
                await page.click(f".pad .key >> nth={k}")
                for c in empties[: 6 if k == 1 else 3]: await c.click(); await page.wait_for_timeout(60)
            await page.wait_for_timeout(300)
            await m("matching notes", 2, ".notes span.match.on .sym")
            await m("other notes dimmed", 1, ".board.matching .notes span.on:not(.match) .sym")
            await page.click(".key.preview"); await page.wait_for_timeout(200)
            await m("notes", 2, ".notes span.on .sym")
            await page.click("#notes"); await page.wait_for_timeout(200)
            await m("note triangles", 1, ".cell.noted:not(.note-match)", "borderTopColor", "border", pseudo="::after")
            await page.click(".pad .key >> nth=1"); await page.wait_for_timeout(200)
            await m("matching note triangles", 2, ".cell.noted.note-match", "borderTopColor", "border", pseudo="::after")
            # Held key
            k = await page.query_selector(".pad .key >> nth=3")
            bb = await k.bounding_box()
            await page.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); await page.mouse.down()
            await page.wait_for_timeout(150)
            await m("held key symbol", 2, ".key.held b")
            await page.mouse.up(); await page.wait_for_timeout(500)
            k = await page.query_selector(".key.preview")
            bb = await k.bounding_box()
            await page.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); await page.mouse.down()
            await page.wait_for_timeout(150)
            await m("held lit key symbol", 1, ".key.held.was-on b")
            await page.mouse.move(5, 5); await page.mouse.up(); await page.wait_for_timeout(500)
            # Paused
            await page.evaluate("document.querySelector('#pause').click()"); await page.wait_for_timeout(600)
            await m("PAUSED", 3, ".pause-label b")
            await m("PAUSED prompt", 2, ".pause-label small")
            await page.mouse.click(195, 400); await page.wait_for_timeout(500)
            # New grid
            await page.click("#open-new"); await page.wait_for_timeout(600)
            await m("dialog tag", 1, "#new-sheet .kicker")
            await m("dialog title", 3, "#new-sheet h2")
            await m("option names", 3, ".level-option strong")
            await m("option descriptions", 2, ".level-option small")
            await m("best/streak", 2, ".level-option .best dt, .level-option .best dd")
            await m("unlit bars", 1, ".pips i:not(.on)", "backgroundColor", "off")
            await m("lit bars", 3, ".pips i.on", "backgroundColor", "off")
            await m("option borders", 1, ".level-option[aria-checked=false]", "borderTopColor", "border")
            await m("selected option border", 3, ".level-option[aria-checked=true]", "borderTopColor", "border")
            await m("main button text", 1, "#start")
            await m("grabber", 1, "#new-sheet .grabber", "backgroundColor", "off")
            b2 = await (await page.query_selector("#start")).bounding_box()
            await page.mouse.move(b2["x"] + 30, b2["y"] + 20); await page.mouse.down(); await page.wait_for_timeout(150)
            await m("pressed main button", 1, "#start")
            await page.mouse.move(5, 5); await page.mouse.up()
            await page.keyboard.press("Escape"); await page.wait_for_timeout(500)
            # Reset
            await page.click("#open-reset"); await page.wait_for_timeout(600)
            await m("dialog note", 2, "#reset-sheet .sheet-note")
            await m("danger button", 1, "#do-reset")
            await m("ghost button", 3, "#reset-sheet .btn.ghost")
            await page.keyboard.press("Escape"); await page.wait_for_timeout(500)
            # Settings
            await page.click("#open-hue"); await page.wait_for_timeout(600)
            await m("COLOR label", 2, "#color-label")
            await m("color name", 2, "#hue-name")
            await m("swatch ring", 3, ".hue[aria-checked=true]", "borderTopColor", "border", side="out")
            await m("toggle names", 3, ".toggle strong")
            await m("toggle descriptions", 2, ".toggle small")
            await m("toggle on border", 2, ".toggle input:checked + i", "borderTopColor", "border", side="out")
            await m("focus ring", 3, ".toggle input:focus-visible + i", "outlineColor", "none")
            await m("toggle off border", 1, ".toggle input:not(:checked) + i", "borderTopColor", "border")
            await m("VOLUME label", 2, ".sound-box .volume strong")
            await m("volume value", 2, "#vol-val")
            await m("clear data", 2, "#clear-data")
            await page.click(".toggle:has(#set-sound)"); await page.wait_for_timeout(300)
            await m("disabled volume value", 1, "#vol-val")
            await m("toggle off knob", 2, ".toggle input:not(:checked) + i", "backgroundColor", "knob", pseudo="::after")
            await page.click("#clear-data"); await page.mouse.move(5, 5); await page.wait_for_timeout(800)
            await m("armed clear data", 1, "#clear-data.armed")
            await page.keyboard.press("Escape"); await page.wait_for_timeout(500)
            # Solve with hints.
            for _ in range(85):
                if await page.query_selector(".solved"): break
                await page.evaluate("document.querySelector('#hint').click()"); await page.wait_for_timeout(30)
            await page.wait_for_timeout(5000)
            await m("solved dialog stat labels", 2, "#win-stats dt")
            await m("solved dialog stat values", 3, "#win-stats dd")
            await m("win note", 2, "#win-note")
            await page.keyboard.press("Escape"); await page.wait_for_timeout(800)
            await m("New grid tool", 3, "#solved-btn span")
            out[hue] = res
            print("done", hue, flush=True)
            await ctx.close()
        out["errors"] = errors
    return out


res = asyncio.run(run())
errors = res.pop("errors")
names = list(next(iter(res.values())).keys())
fails = []
print(f"{'element':32} lvl " + " ".join(f"{h[:6]:>6}" for h in res))
for n in names:
    lvl = res[HUES[0]][n][0]
    vals = [res[h][n][1] for h in res]
    print(f"{n:32} {lvl}   " + " ".join(f"{'—' if v is None else v:>6}" for v in vals))
    for h, v in zip(res, vals):
        if v is not None and v < LEVEL[lvl] - 0.05: fails.append((n, h, v, LEVEL[lvl]))
print("FAILS", fails)
print("ERRORS", errors)
if "-v" in sys.argv: print(json.dumps(WORST, indent=0))
