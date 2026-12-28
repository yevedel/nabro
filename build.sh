#!/bin/sh
# Rebuilds everything from src/: the Russian extension in src/extension, then dist/ (English extension, single HTML file, zip).
set -e
cd "$(dirname "$0")"
python3 src/patch2.py
node --check src/extension/app.js
python3 src/build_html.py
python3 src/en.py
cp src/mcp/nabro-mcp.mjs dist/nabro-mcp.mjs
cp src/share/share.html src/share/share.js dist/
(cd dist && rm -f nabro-extension.zip && zip -qr nabro-extension.zip nabrosok)
echo "dist/ is ready"
