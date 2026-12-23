#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for name in tests/core examples/demo examples/replay; do
  "${CC:-cc}" -std=c99 -pedantic -Wall -Wextra -Werror -O2 -Isrc/include src/gnav.c "$name.c" -lm -o "$tmp/${name##*/}"
done
"$tmp/core"
"$tmp/demo" > "$tmp/demo.jsonl"
"$tmp/replay" 42 < examples/events.txt > "$tmp/replayed.jsonl"
cmp watch/route.ndjson "$tmp/demo.jsonl"
cmp watch/route.ndjson "$tmp/replayed.jsonl"
if printf '1 2 0\n' | "$tmp/replay" 42 2>/dev/null; then exit 1; fi
node tests/watch.mjs
node tests/ui.mjs
echo 'All checks passed'
