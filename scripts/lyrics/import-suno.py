"""Pull lyric sheets out of Suno download zips into src/data/lyrics/<id>.json.

Suno ships `<slug>.mp3` (or .m4a) next to `<slug> (lyrics).txt`. Each sheet
is matched to a song by its audio file name in tracks.ts (accents, a
" [uuid]" tail and suffixes such as "-version" or "-extended-hope" are
tolerated), split into stanzas at blank lines, and written as the plain
stanza form the app loads. A song's regex pairs in corrections.json apply
to each line (a voice cue written in parentheses made a [label], say), so a
re-import keeps the fix. Empty sheets (a few bytes) are reported, not
written. An existing sheet that differs is left alone unless --force is
given, so a transcribed or hand-edited sheet survives; --only limits the
run to the songs named, so one zip can fix a few sheets without touching
the rest.

usage: python3 scripts/lyrics/import-suno.py [--force] [--only=id,id] [zip-or-folder ...]
       default folder: downloads/ in the repo (ignored by git), else
       /mnt/c/Users/dustinf/Downloads/suno songs
"""

import json
import pathlib
import re
import sys
import unicodedata
import zipfile

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / "scripts/timing"))
from songs import LYRICS_DIR, is_label, load_songs  # noqa: E402

DEFAULTS = [ROOT / "downloads", pathlib.Path("/mnt/c/Users/dustinf/Downloads/suno songs")]
RECORDS = "suno-records"  # downloads/suno-records/<id>.json
CORRECTIONS = HERE / "corrections.json"  # { "<id>": [[pattern, replacement], ...] }


def slug(text):
    """Ascii, lower, dashed; apostrophes dropped (ain’t -> aint) so sheets match the audio stems."""
    text = re.sub(r"[’']", "", text)
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def match_song(sheet_slug, songs):
    """The song whose audio stem shares the longest prefix (8+ chars) with the sheet's slug."""
    best, best_len = None, 7
    for song_id, song in songs.items():
        stem = slug(song["audio"].stem)
        n = 0
        for a, b in zip(stem, sheet_slug):
            if a != b:
                break
            n += 1
        if n > best_len and (n == len(stem) or n == len(sheet_slug)):
            best, best_len = song_id, n
    return best


SEPARATOR = re.compile(r"^[\s·•*\-_=~]+$")
# A section label that opens a stanza even with no blank line before it.
SECTION = re.compile(r"^\[(intro|verse|pre-chorus|chorus|post-chorus|bridge|hook|refrain|final|breakdown|quiet breakdown|instrumental|outro|build|slow|response|drop)\b", re.I)


def typeset(line):
    """Curly quotes, hyphens for em dashes (one for one, so word timing still
    counts the same words); a line wrapped in *asterisks* becomes a [label]."""
    line = line.replace("\u2014", "-")
    line = re.sub(r"(\w)'(\w)", "\\1\u2019\\2", line)  # it's, I'm
    line = re.sub(r"'(\w)", "\u2018\\1", line).replace("'", "\u2019")
    line = re.sub(r'"([^"]*)"', "\u201c\\1\u201d", line)
    m = re.fullmatch(r"\*+\s*(.+?)\s*\*+", line)
    if m:
        inner = m.group(1)
        line = inner if inner.startswith("[") else f"[{inner[:1].upper()}{inner[1:]}]"
    else:
        line = line.strip("*").strip()  # italics that span several lines
    return line


def correct(line, rules):
    """The song's regex pairs from corrections.json, case-insensitive."""
    for pattern, replacement in rules:
        line = re.sub(pattern, replacement, line, flags=re.IGNORECASE)
    return line


def parse_sheet(text, rules=()):
    """Stanzas at blank lines, and at a section label that follows a sung
    line (sheets written without blank lines); separator lines dropped; a
    paragraph that is only labels joins the stanza after it, or is dropped
    when nothing is sung after it (an outro cue)."""
    text = text.replace("\r\n", "\n").lstrip("\ufeff").strip()
    if text.count("\u2028") > text.count("\n") / 2:  # a sheet of Suno's soft breaks: a plain newline ends the stanza
        text = text.replace("\n", "\n\n")
    text = text.replace("\u2028", "\n")
    if len(text) < 20:
        return None
    stanzas, pending = [], []
    for block in re.split(r"\n\s*\n", text):
        lines = [correct(typeset(ln.strip()), rules) for ln in block.split("\n") if ln.strip() and not SEPARATOR.match(ln)]
        lines = [ln for ln in lines if ln]  # a rule that empties a line drops it
        if not lines:
            continue
        if all(is_label(ln) for ln in lines):
            pending += lines
            continue
        part = []
        for ln in lines:
            if SECTION.match(ln) and any(not is_label(p) for p in part):
                stanzas.append(pending + part)
                pending, part = [], []
            part.append(ln)
        stanzas.append(pending + part)
        pending = []
    return stanzas


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    force = "--force" in sys.argv
    only = next((a.split("=", 1)[1].split(",") for a in sys.argv[1:] if a.startswith("--only=")), None)
    targets = [pathlib.Path(a) for a in args] or [d for d in DEFAULTS if d.exists()][:1]
    zips = []
    for t in targets:
        zips += sorted(t.glob("*.zip")) if t.is_dir() else [t]
    songs = load_songs()
    corrections = json.loads(CORRECTIONS.read_text(encoding="utf-8")) if CORRECTIONS.exists() else {}
    sources = []  # (label, [(name, song id or None, text)])
    for z in zips:
        with zipfile.ZipFile(z) as zf:
            sheets = []
            for name in zf.namelist():
                # "<slug> (lyrics).txt", or "<slug> (lyrics) - usesuno.com.txt" from the per-song zips
                if not name.lower().endswith(".txt") or "(lyrics)" not in name.lower():
                    continue
                song_id = match_song(slug(name[: name.lower().rindex("(lyrics)")]), songs)
                sheets.append((name, song_id, zf.read(name).decode("utf-8", "replace")))
            sources.append((z.name, sheets))
    for t in targets:
        # audio-retrieve records saved from Suno's MCP server, named by song id
        records = sorted((t / RECORDS).glob("*.json")) if t.is_dir() else []
        if records:
            sheets = [(r.name, r.stem, json.loads(r.read_text(encoding="utf-8"))["metadata"].get("lyrics") or "") for r in records]
            sources.append((f"{t.name}/{RECORDS}", sheets))
    for label, sheets in sources:
        print(f"== {label}")
        for name, song_id, text in sheets:
            if only and song_id not in only:
                continue
            if not song_id:
                print(f"   ? {name}: no song with a matching audio file")
                continue
            stanzas = parse_sheet(text, corrections.get(song_id, []))
            if stanzas is None:
                print(f"   - {song_id}: empty sheet")
                continue
            out = LYRICS_DIR / f"{song_id}.json"
            if out.exists():
                current = json.loads(out.read_text(encoding="utf-8"))
                existing = current if isinstance(current, list) else current.get("stanzas", [])
                if existing and existing != stanzas and not force:
                    print(f"   = {song_id}: sheet differs from the existing file, kept (use --force)")
                    continue
                if existing == stanzas:
                    print(f"   = {song_id}: unchanged")
                    continue
            out.write_text(json.dumps(stanzas, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
            print(f"   + {song_id}: {len(stanzas)} stanzas, {sum(len(s) for s in stanzas)} lines")


if __name__ == "__main__":
    main()
