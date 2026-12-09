#!/usr/bin/env python3
"""Prints the contrast levels as CSS, for pasting over the level rules in static/style.css.

Level 3 is at least 12:1, level 2 at least 7:1, and level 1 at least 4.5:1, against the lightest background
the text can sit on. Each level comes bone (b: the accent's 10% tint on #DEDEDE), tinted (t: the accent's hue),
and red (r: errors). Each is the base color at the OKLCH lightness that just clears its level, keeping as much
chroma as sRGB allows. Each level is one color per theme.
"""
import math

COLORS = {
    "ember": "DE8A33", "patina": "4FB89F", "signal": "E5533D", "sand": "C9B58C", "lime": "A9BA35",
    "ion": "5B9EE6", "nebula": "A57BE8", "flare": "E56BAA", "steel": "A1A1A1",
}
NEGATIVE = "FF5C4D"
TARGETS = {1: 4.6, 2: 7.25, 3: 12.3}
INK = "000000"
STRIPES = 0.08


def rgb(h): return [int(h[i:i + 2], 16) for i in (0, 2, 4)]
def hexc(c): return "#" + "".join(f"{round(v):02X}" for v in c)
def mix(a, b, p): return [a[i] * p + b[i] * (1 - p) for i in range(3)]


def lum(c):
    c = [v / 255 for v in c]
    c = [v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def contrast(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def to_linear(v):
    v /= 255
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def from_linear(v):
    return 255 * (12.92 * v if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055)


def oklch(c):
    r, g, b = (to_linear(v) for v in c)
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s
    A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
    B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    return L, math.hypot(A, B), math.atan2(B, A)


def from_oklch(L, C, h):
    """sRGB for the color, or None when it is out of gamut."""
    A, B = C * math.cos(h), C * math.sin(h)
    l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
    m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
    s = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3
    lin = (4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
           -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
           -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)
    if any(v < -1e-6 or v > 1 + 1e-6 for v in lin): return None
    return [from_linear(min(max(v, 0), 1)) for v in lin]


def at_lightness(base, L):
    """The base color's hue at lightness L, keeping as much of its chroma as sRGB allows."""
    _, C, h = oklch(base)
    lo, hi = 0.0, C
    if from_oklch(L, C, h): return from_oklch(L, C, h)
    for _ in range(40):
        mid = (lo + hi) / 2
        if from_oklch(L, mid, h): lo = mid
        else: hi = mid
    return from_oklch(L, lo, h)


def level(base, bg, target):
    lo, hi = oklch(bg)[0], 1.0
    for _ in range(50):
        mid = (lo + hi) / 2
        if contrast(at_lightness(base, mid), bg) >= target: hi = mid
        else: lo = mid
    return at_lightness(base, hi)


def press_keep(fill):
    """The darkest a fill can go when pressed, down to 72% of itself, with ink on its stripes still at level 1."""
    keep = 0.72
    while contrast(rgb(INK), mix(fill, [0] * 3, keep * (1 - STRIPES))) < TARGETS[1]: keep += 0.01
    return f"{round(keep * 100)}%"


FAMILIES = ("b", "t", "r")
ALIASES = {"border": "t1", "border-on": "t2", "grid-line": "b1", "letter": "t2"}
# The lightest neutral fill, a button or key at rest: every level is one color, set against it, so it holds on
# anything no lighter. Tinted fills (pressed, selected) use LIFT, the most accent over the surface that stays as dark as REF.
REF = rgb("2A2A2A")
SURFACE = rgb("1B1B1B")
CONTEXTS = {
    # Selector: the backgrounds text in it can sit on.
    "": lambda a: [REF, mix(a, rgb("1C1C1C"), 0.1), mix(a, rgb("1B1B1B"), 0.07)],
}
# Wrong letters also sit on red stripes.
RED_BG = mix(rgb(NEGATIVE), rgb("171717"), 0.24)
SELECTORS = {}
# Lit cells: the most accent, up to 18%, over the grid's lightest pixel, that keeps their letters and outlines at their levels.
GRID_BG = rgb("1C1C1C")
LIT_NEEDS = {"t3": 12.1, "b3": 12.1, "r3": 12.1, "t2": 7.1}




def lift(a):
    p = 0
    while lum(mix(a, SURFACE, (p + 1) / 100)) <= lum(REF): p += 1
    return f"{p}%"


def lit_alpha(a, out):
    p = 18
    while p > 1 and any(contrast(rgb(out[k][1:]), mix(a, GRID_BG, p / 100)) < t for k, t in LIT_NEEDS.items()): p -= 1
    return f"{p / 100:.2f}"


def theme(accent):
    a = rgb(accent)
    bases = {"b": mix(a, rgb("DEDEDE"), 0.1), "t": a, "r": rgb(NEGATIVE)}
    out = {}
    for ctx, bgs in CONTEXTS.items():
        for f in FAMILIES:
            bg = max(bgs(a) + ([RED_BG] if f == "r" else []), key=lum)
            if f == "t":
                # Tinted levels share level 2's chroma, the most sRGB allows that bright, so they read as one color.
                L0, C0, h0 = oklch(a)
                bases[f] = from_oklch(L0, min(C0, oklch(level(a, bg, TARGETS[2]))[1]), h0)
            for n, t in TARGETS.items():
                out[f"{f}{n}" + (f"-{ctx}" if ctx else "")] = hexc(level(bases[f], bg, t))
    # Grid level 1: bone level 1 against the grid's darker background, for its minor lines and dimmed letters and notes.
    out["g1"] = hexc(level(bases["b"], GRID_BG, TARGETS[1]))
    out["press-keep"] = press_keep(a)
    out["lift"] = lift(a)
    out["lit-a"] = lit_alpha(a, out)
    # Held: as much accent under a bone level 3 symbol as keeps it at level 2.
    held = 35
    while contrast(rgb(out["b3"][1:]), mix(a, rgb("252525"), held / 100)) < TARGETS[2]: held -= 1
    out["held-mix"] = f"{held}%"
    # Notes mode: whiter level 3 ink lets its fill take more accent; its border lightens just enough to stay level 2 on it.
    white = [255] * 3
    for k in ("b3", "t3"): out[f"{k}-on"] = hexc(mix(rgb(out[k][1:]), white, 0.5))
    on = 0
    while on < 40 and all(contrast(rgb(out[k][1:]), mix(a, SURFACE, (on + 1) / 100)) >= 12.1 for k in ("b3-on", "t3-on")): on += 1
    out["lift-on"] = f"{on}%"
    fill, t2, w = mix(a, SURFACE, on / 100), rgb(out["t2"][1:]), 0
    while contrast(mix(white, t2, w / 100), fill) < 7.1: w += 1
    out["t2-on"] = hexc(mix(white, t2, w / 100))
    return out


if __name__ == "__main__":
    print(f":root {{ --ink: #{INK}; --danger-keep: {press_keep(rgb(NEGATIVE))}; }}")
    for name, accent in COLORS.items():
        a = rgb(accent)
        vals = theme(accent)
        props = " ".join(f"--{k}: {v};" for k, v in vals.items())
        print(f'[data-hue="{name}"] {{ --accent: #{accent}; --accent-rgb: {a[0]}, {a[1]}, {a[2]}; {props} }}')
    for ctx, sel in SELECTORS.items():
        props = " ".join(f"--{f}{n}: var(--{f}{n}-{ctx});" for f in FAMILIES for n in TARGETS)
        # Aliases set on :root resolve there, so each context sets them again to pick up its own levels.
        props += " " + " ".join(f"--{k}: var(--{v});" for k, v in ALIASES.items())
        print(f"{sel} {{ {props} }}")
