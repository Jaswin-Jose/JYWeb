#!/usr/bin/env bash
#
# Turn the PDFs in Books/ into web page images for the flipbook reader.
#
# WHY NOT JUST SERVE THE PDFs: the originals are scans at ~1.7 MB per page
# (82 MB for 47 pages). Serving them would mean a ~28 MB download before the
# first page appears, and on the Supabase free tier's 5 GB monthly egress
# that is roughly 180 book opens. Rasterising to WebP once, at build time,
# gives ~10x smaller files, instant page turns and lazy loading — and the
# images sit on the host's CDN, costing no Supabase egress at all.
#
# SPREADS: these books are laid out with a portrait cover followed by
# LANDSCAPE two-page spreads. A flipbook that showed a spread per side would
# put four pages across the screen and be unreadable on a phone, so every
# landscape page is split down the gutter into two portrait pages. The result
# is one real book page per flipbook page.
#
# The PDFs themselves stay out of git (see .gitignore); only the generated
# images ship.
#
# Requires: poppler (brew install poppler), webp (brew install webp)
# Usage:    ./scripts/build-books.sh

set -euo pipefail

SRC_DIR="Books"
OUT_DIR="public/books"
MANIFEST="src/lib/books-data.json"

# Each *finished* page ends up this wide. Spreads are rendered at double so
# that each half still lands at full resolution.
PAGE_WIDTH=1400
QUALITY=78

command -v pdftoppm >/dev/null || { echo "pdftoppm missing — brew install poppler"; exit 1; }
command -v cwebp    >/dev/null || { echo "cwebp missing — brew install webp"; exit 1; }

[ -d "$SRC_DIR" ] || { echo "No $SRC_DIR/ directory"; exit 1; }

rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"

entries=""

for pdf in "$SRC_DIR"/*.pdf; do
  [ -e "$pdf" ] || { echo "No PDFs in $SRC_DIR/"; exit 1; }

  base=$(basename "$pdf" .pdf)
  slug=$(echo "$base" \
    | tr '[:upper:]' '[:lower:]' \
    | sed -E 's/[^a-z0-9]+/-/g; s/^-+|-+$//g')

  echo "→ $base  ($slug)"
  work="$OUT_DIR/$slug"
  mkdir -p "$work"

  # Render everything at double width; halves of a spread then come out at
  # PAGE_WIDTH, and single pages get downscaled below.
  pdftoppm -png -r 150 -scale-to-x $((PAGE_WIDTH * 2)) -scale-to-y -1 \
    "$pdf" "$work/tmp"

  out=0
  spreads=0
  aspect=""

  for png in "$work"/tmp-*.png; do
    w=$(sips -g pixelWidth  "$png" | awk '/pixelWidth/{print $2}')
    h=$(sips -g pixelHeight "$png" | awk '/pixelHeight/{print $2}')

    if [ "$w" -gt "$h" ]; then
      # Landscape: a two-page spread. Split down the middle.
      spreads=$((spreads + 1))
      half=$((w / 2))

      for side in 0 1; do
        out=$((out + 1))
        printf -v padded "%03d" "$out"
        cwebp -quiet -q "$QUALITY" -m 6 \
          -crop $((side * half)) 0 "$half" "$h" \
          "$png" -o "$work/page-$padded.webp"
      done

      [ -z "$aspect" ] && aspect=$(awk -v w="$half" -v h="$h" 'BEGIN{printf "%.4f", w/h}')
    else
      # Portrait: a single page (usually the cover).
      out=$((out + 1))
      printf -v padded "%03d" "$out"
      cwebp -quiet -q "$QUALITY" -m 6 \
        -resize "$PAGE_WIDTH" 0 \
        "$png" -o "$work/page-$padded.webp"
    fi

    rm "$png"
  done

  # Fall back to the cover's own ratio if the book has no spreads at all.
  if [ -z "$aspect" ]; then
    w=$(sips -g pixelWidth  "$work/page-001.webp" | awk '/pixelWidth/{print $2}')
    h=$(sips -g pixelHeight "$work/page-001.webp" | awk '/pixelHeight/{print $2}')
    aspect=$(awk -v w="$w" -v h="$h" 'BEGIN{printf "%.4f", w/h}')
  fi

  size=$(du -sh "$work" | cut -f1)
  echo "   $out pages ($spreads spreads split), $size, aspect $aspect"

  entries="$entries{\"slug\":\"$slug\",\"title\":\"$base\",\"pages\":$out,\"aspect\":$aspect},"
done

printf '[%s]\n' "${entries%,}" | sed 's/},{/},\n  {/g; s/^\[/[\n  /; s/\]$/\n]/' > "$MANIFEST"

echo
echo "manifest -> $MANIFEST"
echo "images   -> $OUT_DIR ($(du -sh $OUT_DIR | cut -f1) total, source was $(du -sh $SRC_DIR | cut -f1))"
