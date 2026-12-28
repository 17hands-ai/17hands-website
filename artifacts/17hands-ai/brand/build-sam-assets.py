"""Build the images and contact card for /bio/sam (Teaspoon El Dorado Hills).

Sources are client files and stay out of the repo:
  intake  folder from `pnpm intake:export 25103211` (headshot.png, logo.png)
  photos  folder with onsite.jpg, holiday.jpg, combo.jpg from teaspoonedh.com/images

    python3 artifacts/17hands-ai/brand/build-sam-assets.py <intake> <photos>

Edit FIELDS and rerun; never hand-edit the .vcf.
"""

import base64
import io
import math
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "public" / "bio" / "sam"
GOLD = (251, 192, 5)

# The phone belongs in this card only; the page itself does not show it.
# Commas and semicolons in text values must be escaped as \\, and \\;
FIELDS = [
    "N:Tran;Samantha;;;",
    "FN:Samantha Tran",
    "ORG:Teaspoon El Dorado Hills",
    "TITLE:Owner",
    "TEL;TYPE=CELL,VOICE:+1-408-603-9600",
    "EMAIL;TYPE=INTERNET,WORK:teaspoonsocial@gmail.com",
    "ADR;TYPE=WORK:;;4420 Town Center Blvd\\, Ste 110;El Dorado Hills;CA;95762;USA",
    "URL:https://teaspoonedh.com/",
    "item1.URL:https://teaspoonedh.com/catering",
    "item1.X-ABLabel:Catering",
    "X-SOCIALPROFILE;TYPE=instagram:https://www.instagram.com/teaspoon_eldoradohills/",
    "X-SOCIALPROFILE;TYPE=facebook:https://www.facebook.com/teaspoonedh",
    # Android ignores X-SOCIALPROFILE, so the same two go in as labelled links.
    "item2.URL:https://www.instagram.com/teaspoon_eldoradohills/",
    "item2.X-ABLabel:Instagram",
    "item3.URL:https://www.facebook.com/teaspoonedh",
    "item3.X-ABLabel:Facebook",
    # No prices or dates: a saved contact outlives the holiday offers.
    "NOTE:Owner of Teaspoon El Dorado Hills. Specialty teas\\, Vietnamese coffee and small batch boba.\\n\\n"
    "Catering for office parties\\, family gatherings and events: on-site drink bar\\, Party Pour bundles\\, "
    "and Spam musubi and drinks combos. Request a date: https://teaspoonedh.com/catering",
]


def cut_badge_alpha(src: Image.Image) -> Image.Image:
    """Opacity with the white paper dropped. The outline is black, so edge brightness is transparency."""
    grey = src.convert("L")
    # Flood the light area from the corners only, so white inside the badge is kept.
    light = grey.point(lambda v: 255 if v > 24 else 0)
    for corner in [(0, 0), (src.width - 1, 0), (0, src.height - 1), (src.width - 1, src.height - 1)]:
        if light.getpixel(corner) == 255:
            ImageDraw.floodfill(light, corner, 128)
    outside = light.point(lambda v: 255 if v == 128 else 0)
    return Image.composite(grey.point(lambda v: 0 if v > 225 else 255 - v), Image.new("L", src.size, 255), outside)


def cut_badge(path: Path) -> Image.Image:
    src = Image.open(path).convert("RGB")
    alpha = cut_badge_alpha(src)
    # Soft edge pixels go black, so no white fringe shows.
    rgb = Image.composite(src, Image.new("RGB", src.size, BLACK), alpha.point(lambda v: 255 if v == 255 else 0))
    out = rgb.convert("RGBA")
    out.putalpha(alpha)
    return out.crop(alpha.getbbox())


# Badge geometry, in headshot.png pixels.
DISC = (643, 600)  # centre of the cream disc; the ring turns around it
DISC_R = 462
SCALLOP = (646.1, 604.8)  # centre the 16 lobes were drawn around
LOBES = 16
RIBBON = (502, 733)  # rows the black ribbon covers
HALF = 606  # half the side of the square the layers share
CUP_PEARLS = [(639, 798), (686, 792), (665, 815), (600, 837), (626, 830), (654, 840), (688, 833), (617, 862), (647, 868), (677, 860)]
CREAM, BLACK, ORANGE, PEACH, PINK = (254, 246, 234), (0, 0, 0), (255, 150, 0), (253, 233, 216), (253, 178, 186)


def region(src: Image.Image, seeds, grow: int) -> Image.Image:
    """Areas enclosed by the drawing's black outline, plus the outline itself."""
    lit = src.convert("L").point(lambda v: 255 if v > 90 else 0)
    for seed in seeds:
        if lit.getpixel(seed) == 255:
            ImageDraw.floodfill(lit, seed, 128)
    mask = lit.point(lambda v: 255 if v == 128 else 0).filter(ImageFilter.MaxFilter(grow * 2 + 1))
    # Close what the outline surrounds (nose, eyes).
    hole = mask.copy()
    ImageDraw.floodfill(hole, (0, 0), 128)
    return hole.point(lambda v: 0 if v == 128 else 255)


def lift(src: Image.Image, mask: Image.Image, seeds) -> Image.Image:
    """Cut a region out. Past the black outline everything is bright, so brightness is transparency."""
    inner = region(src, seeds, 5)
    out = Image.new("RGBA", src.size)
    a, m, n, o = src.load(), mask.load(), inner.load(), out.load()
    left, top, right, bottom = mask.getbbox()
    for y in range(top, bottom):
        for x in range(left, right):
            if not m[x, y]:
                continue
            if n[x, y]:
                o[x, y] = (*a[x, y], 255)
            else:
                alpha = 1 - max(a[x, y]) / 240
                o[x, y] = (0, 0, 0, max(0, min(255, round(alpha * 265))))
    return out


def boxed(size, box) -> Image.Image:
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rectangle(box, fill=255)
    return mask


def build_ring(src: Image.Image) -> Image.Image:
    """The ribbon hides part of the ring, so rebuild all of it by mirroring one clean half lobe."""
    size, step = HALF * 2, 2 * math.pi / LOBES
    a = src.load()

    def outer(t):
        r = 640.0
        while r > 480:
            x, y = SCALLOP[0] + r * math.cos(t), SCALLOP[1] + r * math.sin(t)
            if 0 <= x < src.width and 0 <= y < src.height and sum(a[int(x), int(y)]) < 240:
                return r
            r -= 0.5
        return 0

    # Highest point of the lobe nearest the lower right, clear of ribbon and lettering.
    peak = max((math.radians(d / 4) for d in range(4 * 45, 4 * 68)), key=outer)
    n = 200
    raw = [outer(peak + step / 2 * i / n) for i in range(n + 1)]
    edge = [sum(raw[abs(k) if k <= n else 2 * n - k] for k in range(i - 6, i + 7)) / 13 for i in range(n + 1)]
    out = Image.new("RGBA", (size, size))
    o = out.load()
    for y in range(size):
        for x in range(size):
            dx, dy = x - HALF, y - HALF
            r = math.hypot(dx, dy)
            if not 430 < r < 606:
                continue
            t = math.atan2(dy, dx) % step
            t = min(t, step - t)
            rim = edge[round(t / (step / 2) * n)]
            if r > rim - 14:
                o[x, y] = (0, 0, 0, round(255 * max(0, min(1, rim + 0.5 - r))))
                continue
            q = max(r, 492)  # inside the band there is only cream, so hold the innermost gold
            o[x, y] = a[round(SCALLOP[0] + q * math.cos(peak + t)), round(SCALLOP[1] + q * math.sin(peak + t))]
    return out


def build_badge(path: Path) -> dict:
    """Split the badge into layers: the turning ring, the still base, the pup's head, and the lid it dips behind."""
    src = Image.open(path).convert("RGB")
    head_seeds = [(645, 420), (450, 400), (840, 400), (480, 400), (815, 400), (650, 590)]
    lid_seeds = [(600, 640), (700, 640), (650, 680), (650, 650)]
    head_mask, lid_mask = region(src, head_seeds, 12), region(src, lid_seeds, 12)
    pen = ImageDraw.Draw(lid_mask)
    pen.rectangle((0, 701, src.width, src.height), fill=0)
    # Above the rim keep only the dome; the chin line it crosses belongs to the head.
    pen.rectangle((0, 0, 569, 659), fill=0)
    pen.rectangle((732, 0, src.width, 659), fill=0)

    lid = lift(src, lid_mask, lid_seeds)
    # Square off the straw where the tongue met it; the page draws the moving tip over this.
    pen = ImageDraw.Draw(lid)
    pen.rectangle((0, 0, src.width, 611), fill=(0, 0, 0, 0))
    pen.rectangle((632, 612, 666, 626), fill=BLACK)
    pen.rectangle((639, 612, 660, 640), fill=PINK)

    # Chin: the lid hides it in the drawing, so paint it in before cutting the head out.
    chin = Image.new("L", src.size, 0)
    ImageDraw.Draw(chin).ellipse((453, 458, 837, 672), fill=255)
    pen = ImageDraw.Draw(chin)
    pen.rectangle((0, 0, 566, src.height), fill=0)
    pen.rectangle((732, 0, src.width, src.height), fill=0)
    tongue = region(src, [(650, 590)], 12)
    pen = ImageDraw.Draw(tongue)
    pen.rectangle((0, 613, src.width, src.height), fill=0)
    pen.rectangle((0, 0, 623, src.height), fill=0)
    pen.rectangle((677, 0, src.width, src.height), fill=0)
    behind = ImageChops.subtract(ImageChops.darker(lid_mask, chin), tongue)
    face = src.copy()
    under = Image.new("RGB", src.size, PEACH)
    ImageDraw.Draw(under).ellipse((453, 458, 837, 672), outline=BLACK, width=12)
    face.paste(under, (0, 0), behind)
    head = lift(face, ImageChops.lighter(ImageChops.subtract(head_mask, lid_mask), ImageChops.lighter(behind, tongue)), head_seeds)
    head = Image.composite(face.convert("RGBA"), head, behind)

    # Closed mouth for the sip: covers the tongue and redraws the smile without it.
    mouth = Image.new("RGBA", src.size)
    skin = src.getpixel((600, 598))
    cover = ImageChops.lighter(tongue, boxed(src.size, (586, 541, 713, 580)))
    ImageDraw.Draw(cover).rectangle((620, 0, 679, 548), fill=0)  # leave the nose alone
    mouth.paste(skin, (0, 0), cover)
    pen = ImageDraw.Draw(mouth)
    for x in (621, 678):
        pen.arc((x - 34, 520, x + 34, 580), 20, 160, fill=BLACK, width=11)
    for x, y in ((594, 559), (705, 559)):
        pen.ellipse((x - 5, y - 5, x + 5, y + 5), fill=BLACK)

    # Base: the drawing with the head removed and what was behind it filled in.
    base = src.copy()
    fill = Image.new("RGB", src.size, CREAM)
    pen = ImageDraw.Draw(fill)
    pen.rectangle((0, RIBBON[0], src.width, RIBBON[1]), fill=BLACK)
    pen.polygon([(497, 662), (508, 645), (525, 631), (560, 616), (730, 616), (768, 630), (785, 643), (797, 662), (797, 700), (497, 700)], fill=ORANGE)
    # Two pixels of slack clears the outline's soft edge, which would leave a halo behind the head.
    base.paste(fill, (0, 0), head_mask.filter(ImageFilter.MaxFilter(5)))
    base.paste(lid, (0, 0), lid)
    # The page draws the cup's pearls so they can move; leave plain tea where they were.
    pen = ImageDraw.Draw(base)
    for x, y in CUP_PEARLS:
        tea = src.getpixel((x + 17, y)) if x < 610 else src.getpixel((643, 765))
        pen.ellipse((max(x - 14, 590), y - 14, x + 14, y + 14), fill=tea)
    pen = ImageDraw.Draw(base)
    rim = [c + s * DISC_R for s in (-1, 1) for c in DISC]
    for start, end in ((17, 163), (193, 347)):  # the ribbon passes over the rest
        pen.arc(rim, start, end, fill=(168, 118, 28), width=3)
    big = Image.new("L", (src.width * 2, src.height * 2), 0)
    ImageDraw.Draw(big).ellipse([2 * (c + s * DISC_R) for s in (-1, 1) for c in DISC], fill=255)
    shape = big.resize(src.size, Image.LANCZOS)
    paper = cut_badge_alpha(src)
    ImageDraw.Draw(paper).rectangle((0, 0, src.width, RIBBON[0] - 1), fill=0)
    ImageDraw.Draw(paper).rectangle((0, RIBBON[1] + 1, src.width, src.height), fill=0)
    base = base.convert("RGBA")
    base.putalpha(ImageChops.lighter(shape, paper))

    box = (DISC[0] - HALF, DISC[1] - HALF, DISC[0] + HALF, DISC[1] + HALF)
    return {"ring": build_ring(src), "base": base.crop(box), "head": head.crop(box), "mouth": mouth.crop(box), "lid": lid.crop(box)}


def cut_logo(path: Path) -> Image.Image:
    """The logo is white and gold on pure black: brightness becomes alpha, so it sits on any dark."""
    src = Image.open(path).convert("RGB")
    r, g, b = src.split()
    alpha = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda v: 0 if v < 24 else v)
    out = src.convert("RGBA")
    out.putalpha(alpha)
    return out.crop(alpha.getbbox())


def fit(img: Image.Image, width: int) -> Image.Image:
    return img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)


def on(color, size, img, centre) -> Image.Image:
    canvas = Image.new("RGB", size, color)
    canvas.paste(img, (centre[0] - img.width // 2, centre[1] - img.height // 2), img)
    return canvas


def fold(line: str) -> str:
    out, rest = [], line
    while len(rest) > 75:
        out.append(rest[:75])
        rest = " " + rest[75:]
    return "\r\n".join([*out, rest])


def main() -> None:
    intake, photos = Path(sys.argv[1]), Path(sys.argv[2])
    OUT.mkdir(parents=True, exist_ok=True)

    badge = cut_badge(intake / "headshot.png")
    logo = cut_logo(intake / "logo.png")
    for name, layer in build_badge(intake / "headshot.png").items():
        fit(layer, 840).save(OUT / f"badge-{name}.webp", quality=88, method=6)
    fit(logo, 720).save(OUT / "logo.webp", quality=90, method=6)

    icon = Image.new("RGBA", (180, 180))
    small = fit(badge, 180)
    icon.paste(small, (0, (180 - small.height) // 2))
    icon.save(OUT / "favicon.png", optimize=True)

    for name in ("onsite", "holiday", "combo"):
        img = Image.open(photos / f"{name}.jpg").convert("RGB")
        side = min(img.size)
        left, top = (img.width - side) // 2, (img.height - side) // 2
        img.crop((left, top, left + side, top + side)).save(OUT / f"{name}.webp", quality=84, method=6)

    share = on(GOLD, (1200, 630), fit(badge, 580), (330, 315))
    share.paste((0, 0, 0), (660, 0, 1200, 630))
    mark = fit(logo, 420)
    share.paste(mark, (930 - mark.width // 2, 315 - mark.height // 2), mark)
    share.save(OUT / "og-sam.jpg", quality=88, optimize=True)

    buf = io.BytesIO()
    on(GOLD, (600, 600), fit(badge, 470), (300, 300)).save(buf, "JPEG", quality=86, optimize=True)
    photo = base64.b64encode(buf.getvalue()).decode("ascii")
    lines = ["BEGIN:VCARD", "VERSION:3.0", *FIELDS, f"PHOTO;ENCODING=b;TYPE=JPEG:{photo}", "END:VCARD"]
    (OUT / "samantha-tran.vcf").write_bytes(("\r\n".join(map(fold, lines)) + "\r\n").encode("ascii"))


if __name__ == "__main__":
    main()
