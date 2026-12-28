#!/bin/sh
# Render the monogram, portrait, favicon and share image for /bio/dawn from brand/dawn-src. Needs macOS (sips) and Google Chrome.
set -e
cd "$(dirname "$0")"
out="$(cd ../public/bio/dawn && pwd)"
src="$(pwd)/dawn-src"
chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
profile="$(mktemp -d)"
shot() { "$chrome" --headless=new --disable-gpu --user-data-dir="$profile" --hide-scrollbars --default-background-color=00000000 --virtual-time-budget=8000 --window-size="$2" --screenshot="$3" "$1" 2>/dev/null; }
shot "file://$src/monogram.svg" 640,640 "$profile/mono.png"
shot "file://$src/portrait.html" 800,1200 "$profile/portrait.png"
sips -s format jpeg -s formatOptions 88 "$profile/portrait.png" --out "$out/dawn-portrait.jpg" >/dev/null
shot "file://$src/og.html" 1200,630 "$profile/og.png"
sips -Z 480 "$profile/mono.png" --out "$out/db-logo.png" >/dev/null
sips -Z 180 "$profile/mono.png" --out "$out/favicon.png" >/dev/null
sips -s format jpeg -s formatOptions 88 "$profile/og.png" --out "$out/og-dawn.jpg" >/dev/null
