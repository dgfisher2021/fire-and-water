#!/usr/bin/env python3
"""Write the picture a shared link shows: public/assets/og/<id>.jpg per song.

    python3 scripts/share-images.py            # new songs only
    python3 scripts/share-images.py --force    # redo every image

The image is the cover over a blurred copy of itself at 1200x630 (ffmpeg),
since link previews want a wide JPEG, not a square WebP. The build writes
the page each link opens (the staticSite plugin in vite.config.ts) from the
app's own data and points its preview at this file. Run after adding a song.
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
OUT = PUBLIC / "assets" / "og"
FILTER = (
    "[0:v]scale=1200:1200,crop=1200:630,gblur=sigma=42,eq=brightness=-0.16:saturation=1.1[bg];"
    "[0:v]scale=566:566[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2"
)


def covers():
    """Song id and cover path under public/, in album order."""
    src = (ROOT / "src" / "data" / "tracks.ts").read_text()
    order = re.search(r"TRACK_ORDER: readonly TrackId\[\] = \[(.*?)\]", src, re.S)
    ids = re.findall(r"'([^']+)'", order.group(1))
    found = {}
    for match in re.finditer(r"\n  (\w+): trackSchema\.parse\(\{(.*?)\n  \}\)", src, re.S):
        full = re.search(r"art: \{\s*full: '([^']+)'", match.group(2))
        found[match.group(1)] = full.group(1) if full else ""
    return [(i, found[i]) for i in ids]


def main():
    force = "--force" in sys.argv
    OUT.mkdir(parents=True, exist_ok=True)
    songs = covers()
    made = 0
    for song_id, art in songs:
        target = OUT / f"{song_id}.jpg"
        if target.exists() and not force:
            continue
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(PUBLIC / art), "-filter_complex", FILTER, "-frames:v", "1", "-q:v", "4", str(target)],
            check=True,
        )
        made += 1
    print(f"{len(songs)} songs, {made} images written")


if __name__ == "__main__":
    main()
