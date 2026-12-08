"""Custom QR for the Blodgetts 2026 Christmas card.

Error correction H (~30% recoverable); the centre badge clears ~8% of modules.
"2026" is drawn as vector outlines, so the SVG prints identically anywhere.
"""
import sys
import segno
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

URL = "https://17hands.ai/blodgetts2026"
FONT = sys.argv[1]
OUT = sys.argv[2]

qr = segno.make(URL, error="h", boost_error=False)
m = [list(r) for r in qr.matrix]
n = len(m)
B = 4  # quiet zone, modules
S = n + 2 * B

# Centre badge, in modules (odd sizes keep it centred on the grid).
BW, BH = 13, 7
bx0, by0 = (n - BW) // 2, (n - BH) // 2

def in_finder(r, c):
    return (r < 7 and c < 7) or (r < 7 and c >= n - 7) or (r >= n - 7 and c < 7)

def in_badge(r, c):
    return bx0 <= c < bx0 + BW and by0 <= r < by0 + BH


def year_path(font_path, text, box_w, box_h):
    f = TTFont(font_path)
    gs = f.getGlyphSet()
    cmap = f.getBestCmap()
    upm = f["head"].unitsPerEm
    names = [cmap[ord(ch)] for ch in text]
    # Measure.
    x, bp = 0, BoundsPen(gs)
    for g in names:
        gs[g].draw(TransformPen(bp, (1, 0, 0, 1, x, 0)))
        x += gs[g].width
    xmin, ymin, xmax, ymax = bp.bounds
    w, h = xmax - xmin, ymax - ymin
    k = min(box_w / w, box_h / h)
    # Flip y, scale, centre in the box.
    ox = (box_w - w * k) / 2 - xmin * k
    oy = (box_h - h * k) / 2 + ymax * k
    pen = SVGPathPen(gs)
    x = 0
    for g in names:
        gs[g].draw(TransformPen(pen, (k, 0, 0, -k, ox + x * k, oy)))
        x += gs[g].width
    return pen.getCommands()


def render(fg, accent, bg, label):
    p = []
    p.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S} {S}" width="{S*30}" height="{S*30}">')
    p.append(f'<title>QR code to {URL} ({label})</title>')
    if bg:
        p.append(f'<rect width="{S}" height="{S}" fill="{bg}"/>')
    # Data modules: dots, slightly larger than half so they read as solid to scanners.
    dots = []
    for r in range(n):
        for c in range(n):
            if m[r][c] and not in_finder(r, c) and not in_badge(r, c):
                dots.append(f'M{c+B+0.5:.1f} {r+B+0.08:.2f}a.42 .42 0 1 0 .001 0z')
    p.append(f'<path fill="{fg}" d="{"".join(dots)}"/>')
    # Finder patterns: rounded rings + rounded centres, in the accent colour.
    for (r0, c0) in [(0, 0), (0, n - 7), (n - 7, 0)]:
        x, y = c0 + B, r0 + B
        p.append(
            f'<path fill="{fg}" fill-rule="evenodd" d="'
            f'M{x+2} {y}h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2z'
            f'M{x+2} {y+1}a1 1 0 0 0-1 1v3a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-3a1 1 0 0 0-1-1z"/>'
        )
        p.append(f'<rect x="{x+2}" y="{y+2}" width="3" height="3" rx=".9" fill="{accent}"/>')
    # Centre: "2026" in the accent colour, with a hairline frame.
    bx, by = bx0 + B, by0 + B
    p.append(f'<rect x="{bx+0.35}" y="{by+0.35}" width="{BW-0.7}" height="{BH-0.7}" rx="1.4" fill="none" stroke="{accent}" stroke-width=".22"/>')
    d = year_path(FONT, "2026", BW - 2.6, BH - 2.6)
    p.append(f'<g transform="translate({bx+1.3} {by+1.3})"><path fill="{accent}" d="{d}"/></g>')
    p.append("</svg>")
    return "\n".join(p)


variants = {
    "christmas": ("#123d2b", "#b3122e", "#ffffff", "evergreen and cranberry"),
    "classic": ("#111111", "#111111", "#ffffff", "black"),
    "plum": ("#2a1530", "#a8576a", "#ffffff", "plum and rose gold"),
}
for name, (fg, acc, bg, label) in variants.items():
    open(f"{OUT}/blodgetts2026-qr-{name}.svg", "w").write(render(fg, acc, bg, label))
    open(f"{OUT}/blodgetts2026-qr-{name}-transparent.svg", "w").write(render(fg, acc, None, label))
print("version", qr.version, "size", n)
