"""Turn Suno's own word alignment into a transcript pass for align.py.

Reads downloads/suno-alignment/<id>.json (the audio-lyrics-alignment result
saved from Suno's MCP server, named by song id) and writes
scripts/timing/asr-suno/<id>.json in the shape transcribe.py writes, so
align.py tries it beside the Whisper passes and keeps whichever anchors more
lines. Suno splits words into pieces ("h", "id", "in", "g"); a piece opens a
new word when white space comes before it; a piece holding a whole block of
text is one Suno never placed and is dropped. The length comes from
downloads/suno-records/<id>.json when it is there.

usage: python3 scripts/timing/from-suno.py [ids...]
"""

import json
import re
import sys

from songs import HERE

ROOT = HERE.parents[1]
ALIGNMENTS = ROOT / "downloads" / "suno-alignment"
RECORDS = ROOT / "downloads" / "suno-records"
OUT = HERE / "asr-suno"
MAX_PIECE_WORDS = 3


def join_words(pieces):
    """[{word, start}] from Suno's pieces; `success: false` pieces are dropped."""
    words, open_word = [], False
    for piece in pieces:
        text = piece["word"]
        if len(text.split()) > MAX_PIECE_WORDS:  # a block Suno never placed, squeezed into a moment
            open_word = False
            continue
        for k, part in enumerate(re.split(r"(\s+)", text)):
            if not part:
                continue
            if part.isspace():
                open_word = False
                continue
            if not piece.get("success", True):
                open_word = False
                continue
            # punctuation alone never opens a word
            if open_word or (words and not re.search(r"\w", part)):
                if words:
                    words[-1]["word"] += part
            else:
                words.append({"word": part, "start": round(piece["start_s"], 3)})
            open_word = True
    return [w for w in words if re.search(r"\w", w["word"])]


def main():
    only = sys.argv[1:]
    OUT.mkdir(exist_ok=True)
    for path in sorted(ALIGNMENTS.glob("*.json")):
        song_id = path.stem
        if only and song_id not in only:
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        if data.get("status") != "complete" or not data.get("words"):
            print(f"   - {song_id}: no alignment ({data.get('status')})")
            continue
        words = join_words(data["words"])
        record = RECORDS / f"{song_id}.json"
        if record.exists():
            duration = json.loads(record.read_text(encoding="utf-8"))["metadata"]["duration"]
        else:
            duration = data["words"][-1]["end_s"] + 5
        (OUT / f"{song_id}.json").write_text(json.dumps({"id": song_id, "duration": duration, "words": words}, indent=1, ensure_ascii=False), encoding="utf-8")
        print(f"   + {song_id}: {len(words)} words from {len(data['words'])} pieces")


if __name__ == "__main__":
    main()
