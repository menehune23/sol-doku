import base64, io, os, re
from PIL import Image
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
STATIC = os.path.join(HERE, "..", "static")
# The maskable icon shrinks the artwork into the safe zone Android keeps when it crops icons to a circle or squircle.
MASK = """() => {
  const svg = document.querySelector('#i'), g = document.createElementNS(svg.namespaceURI, 'g');
  g.setAttribute('transform', 'translate(90 90) scale(0.8) translate(-90 -90)');
  [...svg.children].slice(3).forEach((n) => g.appendChild(n));
  svg.appendChild(g);
}"""
def shot(b, size, mask=False):
    ctx = b.new_context(viewport={"width": 180, "height": 180}, device_scale_factor=size / 180)
    pg = ctx.new_page(); pg.goto("file://" + HERE + "/icon.html"); pg.wait_for_load_state("networkidle")
    pg.evaluate("document.fonts.ready")
    if mask: pg.evaluate(MASK)
    pg.wait_for_timeout(500)
    png = pg.locator("#i").screenshot(); ctx.close()
    return Image.open(io.BytesIO(png)).convert("RGB")
with sync_playwright() as p:
    b = p.chromium.connect_over_cdp("http://localhost:29229")
    im = shot(b, 180)
    for name, size, mask in [("icon-192.png", 192, False), ("icon-512.png", 512, False), ("icon-maskable-512.png", 512, True)]:
        shot(b, size, mask).save(os.path.join(STATIC, name), "PNG", optimize=True)
im.save(HERE + "/icon-180.png")
buf = io.BytesIO(); im.save(buf, "PNG", optimize=True)
uri = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()
path = os.path.join(STATIC, "index.html"); s = open(path).read()
s, n = re.subn(r'(<link rel="(?:icon|apple-touch-icon)"[^>]*href=")data:image/png;base64,[^"]+', lambda m: m.group(1) + uri, s)
assert n == 2, n
open(path, "w").write(s); print("embedded", n, len(uri))
