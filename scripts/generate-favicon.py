#!/usr/bin/env python3
"""
Favicon generator for simonweigold.github.io

Design: the page's ground, and the smallest mark that is still the page.

  - The tile is the ground the page is set on, not a flat black: the
    warm key light from the upper left, a faint cold counter-light low
    on the right, and film grain where the icon is big enough for grain
    to read as grain rather than as noise.
  - The mark is "S." by default: the S is Archivo at weight 700, the
    weight of the page's display type, in paper #F4EEE3, and the full
    stop is an amber #D98A3C dot. Every heading on the page ends in a
    full stop, and the dot is the shape the runner grew out of. The
    outline comes from the site's own font file, so the SVG needs no
    web font (a favicon cannot load one).
  - `--mark S` and `--mark .` draw the letter alone or the dot alone.

Outputs written to ../public/ (or --out):
  favicon.svg                 vector, rounded, for modern browsers
  favicon.ico                 16 + 32 + 48 px, for legacy browsers
  favicon-16x16.png
  favicon-32x32.png
  apple-touch-icon.png        180, full bleed: iOS rounds the corners
  android-chrome-192x192.png  full bleed, the mark inside the maskable
  android-chrome-512x512.png  safe zone

Requirements (a virtualenv is fine):
  pip install fonttools brotli Pillow

Run from anywhere:
  python3 scripts/generate-favicon.py [--mark "S."|S|.] [--out DIR]
"""

from __future__ import annotations

import argparse
import io
import math
import random
from pathlib import Path

from fontTools.pens.basePen import BasePen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "src" / "fonts" / "archivo-variable.woff2"
OUT = ROOT / "public"

# ── Tokens (src/index.css) ───────────────────────────────────────────
INK = "#0B0A09"
PAPER = "#F4EEE3"
ACCENT = "#D98A3C"
WEIGHT = 700


def rgb(h: str) -> tuple[int, int, int]:
    return tuple(int(h[i : i + 2], 16) for i in (1, 3, 5))  # type: ignore


# ── The glyph ────────────────────────────────────────────────────────

class FlattenPen(BasePen):
    """Collects contours as polygons, flattening the curves."""

    def __init__(self, glyphset, steps: int = 24):
        super().__init__(glyphset)
        self.steps = steps
        self.contours: list[list[tuple[float, float]]] = []
        self.cur: list[tuple[float, float]] = []

    def _moveTo(self, p):
        self.cur = [p]

    def _lineTo(self, p):
        self.cur.append(p)

    def _curveToOne(self, p1, p2, p3):
        p0 = self.cur[-1]
        for i in range(1, self.steps + 1):
            t = i / self.steps
            u = 1 - t
            self.cur.append((
                u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1],
            ))

    def _qCurveToOne(self, p1, p2):
        p0 = self.cur[-1]
        for i in range(1, self.steps + 1):
            t = i / self.steps
            u = 1 - t
            self.cur.append((
                u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
                u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
            ))

    def _closePath(self):
        if self.cur:
            self.contours.append(self.cur)
        self.cur = []

    _endPath = _closePath


LETTERS = "SW"


def load_font():
    font = TTFont(str(FONT))
    font = instantiateVariableFont(font, {"wght": WEIGHT})
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()
    glyphs = {}
    for ch in LETTERS:
        name = cmap[ord(ch)]
        bounds = BoundsPen(gs)
        gs[name].draw(bounds)
        pen = FlattenPen(gs)
        gs[name].draw(pen)
        glyphs[ch] = {
            "name": name,
            "contours": pen.contours,
            "bounds": bounds.bounds,
            "advance": font["hmtx"][name][0],
        }
    return gs, glyphs, font["OS/2"].sCapHeight, font["head"].unitsPerEm


GLYPHSET, GLYPHS, CAP, UPM = load_font()

# The display type's tracking is -0.035em, which is what the home
# screen sizes use. Small sizes are set looser, the way type is
# optically sized: at 16 px tight letters run into one shape.


# ── Layout ───────────────────────────────────────────────────────────
#
# Everything is laid out in a unit square, 0..1, y down, and scaled to
# each size. `fill` is the most of the frame the cap height may take,
# `width` the most of it the whole mark may take, and `dot` the dot's
# diameter as a fraction of the cap height. Whichever of fill and
# width binds first sets the size.

def layout(mark: str, fill: float, width: float, dot: float, track: float):
    letters = [c for c in mark if c != "."]
    has_dot = "." in mark

    # Pen positions in font units, set with the display tracking.
    pens, pen = [], 0.0
    for c in letters:
        pens.append(pen)
        pen += GLYPHS[c]["advance"] + track * UPM
    if letters:
        ink_left = pens[0] + GLYPHS[letters[0]]["bounds"][0]
        ink_right = pens[-1] + GLYPHS[letters[-1]]["bounds"][2]
        ink = (ink_right - ink_left) / CAP  # in cap heights
    else:
        ink_left, ink = 0.0, 0.0

    gap = 0.06 if letters and has_dot else 0.0
    d = dot if has_dot else 0.0
    per_cap = ink + gap + d
    cap = min(fill, width / per_cap) if per_cap else fill
    k = cap / CAP

    left = (1 - per_cap * cap) / 2
    # The cap height is centred, nudged up a touch: optical centre.
    baseline = 0.5 + cap / 2 - 0.012
    origin = left - ink_left * k
    L = {
        "k": k,
        "baseline": baseline,
        "glyphs": [(c, origin + pens[i] * k) for i, c in enumerate(letters)],
        "dot_r": d * cap / 2,
        "dot_cx": left + (ink + gap) * cap + d * cap / 2,
        "dot_cy": baseline - d * cap / 2,
    }
    if mark == ".":
        # The dot alone sits in the middle of the frame.
        L["dot_cx"] = L["dot_cy"] = 0.5
    return L


def glyph_points(L, size: float):
    """Every glyph's contours in pixel space, y down."""
    k = L["k"] * size
    out = []
    for c, gx in L["glyphs"]:
        for contour in GLYPHS[c]["contours"]:
            out.append([(gx * size + x * k, L["baseline"] * size - y * k) for x, y in contour])
    return out


# ── The ground ───────────────────────────────────────────────────────
#
# The values are the page's ground (src/index.css, .ground) composited
# and pulled into a small square: the warm key light is brighter here
# than on the page, because the page has a whole viewport to fill and
# an icon has a few hundred pixels.

KEY = (0.28, 0.24, 1.05)  # centre x, centre y, radius
KEY_STOPS = [(0.0, "#5C412A"), (0.30, "#36281C"), (0.62, "#1A1612"), (1.0, "#0E0C0B")]
COLD = (0.88, 0.94, 0.62)
COLD_RGB, COLD_ALPHA = (120, 132, 148), 0.12


def ground_at(u: float, v: float) -> tuple[float, float, float]:
    dist = math.hypot(u - KEY[0], v - KEY[1]) / KEY[2]
    t = min(1.0, dist)
    for (o0, c0), (o1, c1) in zip(KEY_STOPS, KEY_STOPS[1:]):
        if t <= o1:
            f = (t - o0) / (o1 - o0)
            a, b = rgb(c0), rgb(c1)
            col = [a[i] + (b[i] - a[i]) * f for i in range(3)]
            break
    cold = max(0.0, 1 - math.hypot(u - COLD[0], v - COLD[1]) / COLD[2])
    alpha = COLD_ALPHA * cold * cold
    # Screen, as on the page.
    return tuple(
        255 - (255 - col[i]) * (255 - COLD_RGB[i] * alpha) / 255 for i in range(3)
    )


def ground_png(size: int, grain: float) -> Image.Image:
    img = Image.new("RGB", (size, size))
    rnd = random.Random(7)  # the same grain on every run
    # At 512 px a one-pixel grain is finer than the page's own grain
    # reads, and it is what makes the file heavy, so it is 2 px there.
    cell = 2 if size >= 256 else 1
    cells = size // cell + 1
    noise = [[rnd.gauss(0, grain) if grain else 0.0 for _ in range(cells)] for _ in range(cells)]
    px = img.load()
    for y in range(size):
        for x in range(size):
            r, g, b = ground_at((x + 0.5) / size, (y + 0.5) / size)
            n = noise[y // cell][x // cell]
            px[x, y] = (
                max(0, min(255, round(r + n))),
                max(0, min(255, round(g + n))),
                max(0, min(255, round(b + n))),
            )
    return img.convert("RGBA")


# ── SVG ──────────────────────────────────────────────────────────────

def svg(mark: str, fill: float, width: float, radius: float, grain: bool, dot: float, track: float) -> str:
    L = layout(mark, fill, width, dot, track)
    size = 512
    r = radius * size
    stops = "\n".join(
        f'      <stop offset="{o}" stop-color="{c}"/>' for o, c in KEY_STOPS
    )
    grain_def = grain_rect = ""
    if grain:
        # The page's own grain: the same turbulence, softened.
        grain_def = """
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="4" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
      <!-- Turbulence fills the whole filter region; keep it inside the
           rounded tile, or it shows in the corners. -->
      <feComposite in2="SourceGraphic" operator="in"/>
    </filter>"""
        grain_rect = (
            f'\n  <rect width="{size}" height="{size}" rx="{r:.1f}" '
            f'filter="url(#grain)" opacity="0.16" style="mix-blend-mode:overlay"/>'
        )
    letter = dotmark = ""
    if L["glyphs"]:
        # The real curves, not the flattened polygons the PNGs use.
        k = L["k"] * size
        pen = SVGPathPen(GLYPHSET, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
        for c, gx in L["glyphs"]:
            GLYPHSET[GLYPHS[c]["name"]].draw(
                TransformPen(pen, (k, 0, 0, -k, gx * size, L["baseline"] * size))
            )
        letter = f'\n  <path fill="{PAPER}" d="{pen.getCommands()}"/>'
    if L["dot_r"] > 0:
        dotmark = (
            f'\n  <circle cx="{L["dot_cx"] * size:.2f}" cy="{L["dot_cy"] * size:.2f}" '
            f'r="{L["dot_r"] * size:.2f}" fill="{ACCENT}"/>'
        )
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}">
  <defs>
    <radialGradient id="key" gradientUnits="userSpaceOnUse" cx="{KEY[0] * size:.0f}" cy="{KEY[1] * size:.0f}" r="{KEY[2] * size:.0f}">
{stops}
    </radialGradient>
    <radialGradient id="cold" gradientUnits="userSpaceOnUse" cx="{COLD[0] * size:.0f}" cy="{COLD[1] * size:.0f}" r="{COLD[2] * size:.0f}">
      <stop offset="0" stop-color="rgb{COLD_RGB}" stop-opacity="{COLD_ALPHA}"/>
      <stop offset="1" stop-color="rgb{COLD_RGB}" stop-opacity="0"/>
    </radialGradient>{grain_def}
  </defs>
  <rect width="{size}" height="{size}" rx="{r:.1f}" fill="url(#key)"/>
  <rect width="{size}" height="{size}" rx="{r:.1f}" fill="url(#cold)"/>{grain_rect}{letter}{dotmark}
</svg>
"""


# ── PNG ──────────────────────────────────────────────────────────────

SUPER = 8  # the mark is supersampled, then downscaled with Lanczos


def png(size: int, mark: str, fill: float, width: float, radius: float, grain: bool, dot: float, track: float) -> Image.Image:
    L = layout(mark, fill, width, dot, track)

    # Grain only where it can read as grain. Below 64 px it is noise.
    # Soft: grain is noise, and noise is what PNG compresses worst.
    img = ground_png(size, grain=3.0 if grain and size >= 64 else 0.0)

    S = size * SUPER
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    if L["glyphs"]:
        for c in glyph_points(L, S):
            draw.polygon(c, fill=rgb(PAPER) + (255,))
    if L["dot_r"] > 0:
        r = L["dot_r"] * S
        cx, cy = L["dot_cx"] * S, L["dot_cy"] * S
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=rgb(ACCENT) + (255,))
    img = Image.alpha_composite(img, layer.resize((size, size), Image.LANCZOS))

    if radius > 0:
        mask = Image.new("L", (S, S), 0)
        ImageDraw.Draw(mask).rounded_rectangle(
            [0, 0, S - 1, S - 1], radius=int(radius * S), fill=255
        )
        img.putalpha(mask.resize((size, size), Image.LANCZOS))

    return img


# ── Sizes ────────────────────────────────────────────────────────────
#
# Tab icons are rounded and the mark fills more of the frame; at 16 and
# 32 px the dot is a little heavier, or it blurs into a smudge. Home
# screen icons are full bleed, because iOS and Android cut their own
# shape, and the mark stays inside the central 80% circle a maskable
# icon may be cropped to. More air than before: the ground does the
# work, and the mark only has to be there.

def sizes(mark: str):
    dot_only = mark == "."
    # A two-letter mark is bound by its width, not its height, so tab
    # sizes let it run nearly edge to edge; at 16 px every pixel of
    # width is a pixel of letter.
    return {
        "tab": dict(fill=0.80 if dot_only else 0.54, width=0.80, radius=0.22,
                    grain=False, dot=0.55 if dot_only else 0.30, track=0.0),
        "small": dict(fill=0.80 if dot_only else 0.62, width=0.90, radius=0.20,
                      grain=False, dot=0.60 if dot_only else 0.34, track=0.03),
        "home": dict(fill=0.70 if dot_only else 0.40, width=0.62, radius=0.0,
                     grain=True, dot=0.42 if dot_only else 0.27, track=-0.035),
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--mark", default="SW.", help='letters from "SW", optionally ending in "."')
    ap.add_argument("--out", type=Path, default=OUT)
    args = ap.parse_args()
    mark, out = args.mark, args.out
    if not mark or any(c not in LETTERS + "." for c in mark) or "." in mark[:-1]:
        ap.error(f'--mark takes letters from "{LETTERS}", optionally ending in "."')
    out.mkdir(parents=True, exist_ok=True)
    z = sizes(mark)

    # Two letters and a full stop do not fit in a browser tab: at 16 px
    # the dot is one blurred pixel. The tab sizes drop it, and the home
    # screen icons, where there is room, keep it.
    letters = mark.rstrip(".")
    tab_mark = letters if len(letters) > 1 else mark

    # The SVG is what modern browsers draw in the tab, so it is drawn
    # like a tab icon. Its grain is the page's turbulence, which at
    # 16 px averages out to nothing and shows when it is drawn larger.
    (out / "favicon.svg").write_text(svg(tab_mark, **{**z["tab"], "grain": True}))

    p16 = png(16, tab_mark, **z["small"])
    p32 = png(32, tab_mark, **z["small"])
    p48 = png(48, tab_mark, **z["tab"])
    p16.save(out / "favicon-16x16.png")
    p32.save(out / "favicon-32x32.png")

    # The .ico carries its own sizes, each drawn for its size rather
    # than scaled down from one master.
    buf = io.BytesIO()
    p48.save(
        buf,
        format="ICO",
        sizes=[(48, 48), (32, 32), (16, 16)],
        append_images=[p32, p16],
    )
    (out / "favicon.ico").write_bytes(buf.getvalue())

    # The home screen icons are a gradient with grain on it, which is
    # a few hundred colours at most. A 256-colour palette is visually
    # the same and a fraction of the size.
    def save_home(size: int, name: str) -> None:
        img = png(size, mark, **z["home"]).convert("RGB")
        img = img.quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        img.save(out / name, optimize=True)

    save_home(180, "apple-touch-icon.png")
    save_home(192, "android-chrome-192x192.png")
    save_home(512, "android-chrome-512x512.png")

    print("Wrote the favicons to", out)


if __name__ == "__main__":
    main()
