#!/usr/bin/env python3
"""
Make the white *surround* of the JY logo transparent, without touching the
white inside the mark.

The logo has four concentric white regions — the monogram counters, the gap
between the inner disc and the outer ring, and the page background. Only the
last may be removed, so this flood-fills inward from the image border rather
than replacing white globally. A global replace would punch holes straight
through the monogram.

Usage:  python3 scripts/transparent-logo.py public/logo.png
Writes <name>-original.png as a backup the first time it runs.
"""

import sys
from collections import deque
from pathlib import Path

from PIL import Image

# A pixel counts as background if every channel is at least this bright.
WHITE_CUTOFF = 235


def main(path_arg: str) -> None:
    path = Path(path_arg)
    image = Image.open(path).convert("RGBA")
    width, height = image.size
    px = image.load()

    backup = path.with_name(f"{path.stem}-original{path.suffix}")
    if not backup.exists():
        Image.open(path).save(backup)
        print(f"backed up original -> {backup}")

    def is_background(x: int, y: int) -> bool:
        r, g, b, _ = px[x, y]
        return min(r, g, b) >= WHITE_CUTOFF

    # ---- flood fill inward from every border pixel --------------------------
    outside = bytearray(width * height)
    queue: deque[tuple[int, int]] = deque()

    for x in range(width):
        for y in (0, height - 1):
            if is_background(x, y) and not outside[y * width + x]:
                outside[y * width + x] = 1
                queue.append((x, y))
    for y in range(height):
        for x in (0, width - 1):
            if is_background(x, y) and not outside[y * width + x]:
                outside[y * width + x] = 1
                queue.append((x, y))

    while queue:
        x, y = queue.popleft()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < width and 0 <= ny < height:
                idx = ny * width + nx
                if not outside[idx] and is_background(nx, ny):
                    outside[idx] = 1
                    queue.append((nx, ny))

    # ---- clear the background, then feather the seam ------------------------
    # Pixels bordering the cleared area are half-white anti-aliasing left over
    # from the original edge. Left opaque they read as a pale halo, so their
    # alpha is derived from luminance and their colour pinned to the mark's
    # black — which reconstructs a clean anti-aliased edge.
    edge_pixels = []
    for y in range(height):
        for x in range(width):
            if outside[y * width + x]:
                continue
            for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if 0 <= nx < width and 0 <= ny < height and outside[ny * width + nx]:
                    edge_pixels.append((x, y))
                    break

    cleared = 0
    for y in range(height):
        for x in range(width):
            if outside[y * width + x]:
                px[x, y] = (255, 255, 255, 0)
                cleared += 1

    for x, y in edge_pixels:
        r, g, b, _ = px[x, y]
        luminance = (r + g + b) // 3
        px[x, y] = (0, 0, 0, max(0, min(255, 255 - luminance)))

    image.save(path)

    total = width * height
    print(f"cleared {cleared:,} of {total:,} px ({cleared / total:.0%}) as background")
    print(f"feathered {len(edge_pixels):,} edge px")
    print(f"wrote {path}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "public/logo.png")
