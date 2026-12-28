#!/bin/sh
# Render the logo, emblem, portrait, favicon and share image for /bio/dawn from brand/dawn-src. Needs macOS (sips), Google Chrome and Python with Pillow.
set -e
cd "$(dirname "$0")"
out="$(cd ../public/bio/dawn && pwd)"
src="$(pwd)/dawn-src"
chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
profile="$(mktemp -d)"
shot() { "$chrome" --headless=new --disable-gpu --user-data-dir="$profile" --hide-scrollbars --default-background-color=00000000 --virtual-time-budget=8000 --window-size="$2" --screenshot="$3" "$1" 2>/dev/null; }
python3 - "$src/baltar-group-logo.webp" "$out" <<'PY'
import sys
from PIL import Image
logo, out = Image.open(sys.argv[1]).convert("RGBA"), sys.argv[2]
logo.crop((60, 66, 1478, 970)).resize((720, 459), Image.LANCZOS).save(f"{out}/logo.webp", quality=90)
emblem = logo.crop((429, 70, 1077, 718))  # the round mark, without the name
emblem.resize((240, 240), Image.LANCZOS).save(f"{out}/emblem.webp", quality=90)
emblem.resize((180, 180), Image.LANCZOS).save(f"{out}/favicon.png", optimize=True)
PY
shot "file://$src/portrait.html" 800,1200 "$profile/portrait.png"
sips -s format jpeg -s formatOptions 88 "$profile/portrait.png" --out "$out/dawn-portrait.jpg" >/dev/null
shot "file://$src/og.html" 1200,630 "$profile/og.png"
sips -s format jpeg -s formatOptions 88 "$profile/og.png" --out "$out/og-dawn.jpg" >/dev/null
