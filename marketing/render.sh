#!/bin/sh
# Renders the marketing shots in this folder to ../images at 1600x800.
# Usage: sh marketing/render.sh
set -e
cd "$(dirname "$0")"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for name in mello devdctr; do
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars \
    --window-size=800,400 --force-device-scale-factor=2 \
    --virtual-time-budget=5000 \
    --screenshot="$PWD/$name.png" "file://$PWD/$name.html" 2>/dev/null
  sips -s format jpeg -s formatOptions 85 "$name.png" --out "../images/$name.jpg" >/dev/null
  rm "$name.png"
  echo "images/$name.jpg"
done
