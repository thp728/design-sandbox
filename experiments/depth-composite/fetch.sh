#!/bin/sh
# Downloads the source photo, "Karaköy at night" by Tolga Ahmetler (Unsplash License),
# at full resolution and quality, into src/. It stays out of git.
set -eu
cd "$(dirname "$0")"
mkdir -p src
curl -fsSL -o src/w9-full.jpg "https://images.unsplash.com/photo-1707999464758-0ad86b14290f?fm=jpg&q=100"
echo "src/w9-full.jpg: $(wc -c < src/w9-full.jpg) bytes"
