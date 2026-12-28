"""Build the images and contact card for /bio/sam (Teaspoon El Dorado Hills).

Sources are client files and stay out of the repo:
  intake  folder from `pnpm intake:export 25103211` (headshot.png, logo.png)
  photos  folder with onsite.jpg, holiday.jpg, combo.jpg from teaspoonedh.com/images

    python3 artifacts/17hands-ai/brand/build-sam-assets.py <intake> <photos>

Edit FIELDS and rerun; never hand-edit the .vcf.
"""

import base64
import io
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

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
    # No prices or dates: a saved contact outlives the holiday offers.
    "NOTE:Owner of Teaspoon El Dorado Hills. Specialty teas\\, Vietnamese coffee and small batch boba.\\n\\n"
    "Catering for office parties\\, family gatherings and events: on-site drink bar\\, Party Pour bundles\\, "
    "and Spam musubi and drinks combos. Request a date: https://teaspoonedh.com/catering",
]


def cut_badge(path: Path) -> Image.Image:
    """Drop the white paper around the badge. Its outline is black, so edge brightness is transparency."""
    src = Image.open(path).convert("RGB")
    grey = src.convert("L")
    # Flood the light area from the corners only, so white inside the badge is kept.
    light = grey.point(lambda v: 255 if v > 24 else 0)
    for corner in [(0, 0), (src.width - 1, 0), (0, src.height - 1), (src.width - 1, src.height - 1)]:
        if light.getpixel(corner) == 255:
            ImageDraw.floodfill(light, corner, 128)
    outside = light.point(lambda v: 255 if v == 128 else 0)
    alpha = Image.composite(grey.point(lambda v: 0 if v > 225 else 255 - v), Image.new("L", src.size, 255), outside)
    rgb = Image.composite(Image.new("RGB", src.size, (0, 0, 0)), src, outside)
    out = rgb.convert("RGBA")
    out.putalpha(alpha)
    return out.crop(alpha.getbbox())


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
    fit(badge, 840).save(OUT / "badge.webp", quality=88, method=6)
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
