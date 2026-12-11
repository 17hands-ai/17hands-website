#!/bin/sh
# Render the share-preview card for 17hands.ai/anastasia with headless Chrome.
# Edit anastasia.html and rerun:
#
#     sh artifacts/17hands-ai/brand/og-card/build-og-card.sh
#
# Messaging apps cache previews per URL, so a changed card may only show for
# links shared after the deploy.
set -eu

HERE=$(cd "$(dirname "$0")" && pwd)
OUT="$HERE/../../public/anastasia/assets/og-card.png"
CHROME=${CHROME:-"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"}

"$CHROME" --headless=new --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1200,630 \
  --virtual-time-budget=3000 --allow-file-access-from-files \
  --screenshot="$OUT" "file://$HERE/anastasia.html" 2>/dev/null

echo "wrote $OUT"
