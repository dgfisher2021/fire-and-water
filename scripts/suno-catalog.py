#!/usr/bin/env python3
"""Enrich src/data/suno-catalog.json, the Suno library as logged from the
library screenshots (Desktop/songs/song-library-metadata-v1.md), with what
the app knows, and write it back:

  appId / addedToApp  the album track the entry is (matched by title, and by
                      length where a title repeats; OVERRIDES settle the
                      quirks), or null / false
  description         the album's description of the song
  files.app           the audio file in public/
  files.downloads     every "zip/member" in downloads/ (and any --zips given)
                      whose file stem is the song's title slug; a repeated
                      title lists the same candidates on each version
  sunoId              the song's id on Suno (suno.com/song/<id>), filled by
                      --suno-ids from the public profile and kept on a rerun
  source: "app"       appended entries for album songs the log never showed
                      (ids continue after the log's), carrying the data the
                      app has

--dates also writes the library's creation dates into tracks.ts as `written`
for matched songs, except HAND_DATED (the March songs, dated by hand).
--suno-ids reads the public profile (the website's own endpoint, not a
documented API: run it at a song drop, never from the app) and gives each
album song the id of the one public song with its title, its length and its
style prompt; SUNO_IDS settles the songs renamed on Suno since.
--copy-to DIR writes a copy of the JSON as song-library-metadata.json there,
beside the downloads.

usage: python3 scripts/suno-catalog.py [--dates] [--suno-ids] [--copy-to DIR] [--zips DIR ...]
"""

import argparse
import datetime
import json
import pathlib
import re
import shutil
import unicodedata
import urllib.request
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
CATALOG = ROOT / "src/data/suno-catalog.json"
TRACKS_TS = ROOT / "src/data/tracks.ts"
DOWNLOADS = ROOT / "downloads"
AUDIO = {".m4a", ".mp3", ".wav"}

# Library id -> album id where the title alone cannot say (versions sharing a
# title, Suno's own typos and glyphs): the baritone cut, "Exended Hope", the
# French and English L'espoir, the guitar Devil, the neo-folk I Love You, the
# curly apostrophes, the multiplication sign in the mashup.
OVERRIDES = {
    70: "baritone",
    80: "change",
    10: "espoir",
    9: "anglais",
    40: "guitar",
    50: "neofolk",
    49: "quiet",
    53: "mashup",
    99: "shanty",
    16: "untamed",
    36: "lament",
    65: "dont",
    77: "bitter",
    12: "firemix",
    92: "dopamine",
    76: "bittercut",
}
# Songs whose `written` is the day the words were written, not the render.
HAND_DATED = {"baritone", "fire", "water"}
# A title match needs the lengths to agree this closely (seconds).
DURATION_SLACK = 5

# audio-retrieve and library-list results saved from Suno's MCP server, one list.
SUNO_SNAPSHOT = ROOT / "downloads" / "suno-library.json"
SUNO_PROFILE = "https://studio-api.prod.suno.com/api/profiles/dustin_graham_fisher?page={page}&playlists_sort_by=upvote_count&clips_sort_by=created_at"
# A Suno id needs the title, the length this closely (seconds) and the style's words to agree.
SUNO_SLACK = 2
STYLE_OVERLAP = 0.5
# Album id -> Suno id where the title on Suno differs from the album's (the
# French L'espoir, "est à Moi", and the mixes Suno titles like their
# originals, without "Mashup" or with it doubled) or where several songs
# share a title and a length. The first Dream, Deduce, Design is private on
# Suno (d550473a-44a2-4292-b03d-e0a31870c5c3), where a link opens for Dustin
# alone, so it stays without an id until he publishes it: add it here then.
SUNO_IDS = {
    "espoir": "1e50a0fb-194e-4338-94c3-d0d461b09dab",
    "dreamtwo": "07fdc5a6-400c-4ff2-95a9-431fd0c609a3",
    "refusegospel": "1fe2e234-d758-463d-8ff6-e4fcbcde2dda",
    "dustmash": "56fb0eac-5e8f-4294-a1cb-a50df5a4d2a8",
    "joy": "061e1165-e378-41ee-a5b1-daf67174b212",
    "dreamthree": "e0aaf5d6-2147-4ad2-a02c-8709f71ad28d",
    "synochky": "10d497db-c557-42a3-8857-a14459c76434",
}


def norm(text):
    text = re.sub(r"[’']", "", text)
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", text.replace("&", " and ")).strip()


def slug(text):
    text = re.sub(r"[’']", "", text)
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def load_tracks():
    """id -> the fields of each TRACKS entry, in TRACK_ORDER."""
    src = TRACKS_TS.read_text(encoding="utf-8")
    order = re.findall(r"'(\w+)'", re.search(r"TRACK_ORDER: readonly TrackId\[\] = \[(.*?)\]", src, re.S).group(1))
    heads = list(re.finditer(r"^    id: '(\w+)',", src, re.M))
    tracks = {}
    for k, head in enumerate(heads):
        end = heads[k + 1].start() if k + 1 < len(heads) else len(src)
        block = src[head.start() : end]

        def field(key, pattern=r"'((?:[^'\\]|\\.)*)'"):
            m = re.search(key + r":\s*\n?\s*" + pattern, block)
            return m.group(1) if m else None

        tracks[head.group(1)] = {
            "title": field("title"),
            "dedication": field("dedication"),
            "written": field("written"),
            "voice": field("voice"),
            "description": field("description"),
            "audio": field("audioFile"),
            "duration": int(field("duration", r"(\d+)")),
        }
    return {i: tracks[i] for i in order}


def match(songs, tracks):
    """library id -> album id."""
    by_title = {}
    for s in songs:
        by_title.setdefault(norm(s["title"]), []).append(s)
    mapping = dict(OVERRIDES)
    taken = set(mapping.values())
    for app_id, t in tracks.items():
        if app_id in taken:
            continue
        cands = [c for c in by_title.get(norm(t["title"]), []) if c["id"] not in mapping]
        cands = [c for c in cands if abs(c["durationSeconds"] - t["duration"]) <= DURATION_SLACK]
        if cands:
            best = min(cands, key=lambda c: abs(c["durationSeconds"] - t["duration"]))
            mapping[best["id"]] = app_id
    return mapping


def suno_clips():
    """The songs to match against: the library snapshot saved from Suno's MCP
    server when there is one (its public songs: a private song's link opens
    for Dustin alone), else every public song on the profile, a page at a time."""
    if SUNO_SNAPSHOT.exists():
        items = json.loads(SUNO_SNAPSHOT.read_text(encoding="utf-8"))
        print(f"{len(items)} songs from {SUNO_SNAPSHOT.name}")
        return [{"id": c["id"], "title": c["title"], "metadata": {"tags": c["metadata"].get("style"), "duration": c["metadata"].get("duration")}} for c in items if c.get("visibility") == "public"]
    clips, page = [], 1
    while True:
        req = urllib.request.Request(SUNO_PROFILE.format(page=page), headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=30) as res:
            data = json.load(res)
        clips += data["clips"]
        if not data["clips"] or len(clips) >= data["num_total_clips"]:
            return clips
        page += 1


def suno_ids(songs, clips):
    """album id -> Suno id, and the album ids left without one."""
    known = {c["id"] for c in clips}
    ids = {app_id: i for app_id, i in SUNO_IDS.items() if i in known}
    by_title = {}
    for c in clips:
        if c["id"] not in ids.values():
            by_title.setdefault(norm(c["title"]), []).append(c)
    unmatched = [app_id for app_id in SUNO_IDS if app_id not in ids]
    for s in songs:
        app_id = s["appId"]
        if not app_id or app_id in SUNO_IDS:
            continue
        words = set(norm(s.get("style") or "").split())
        cands = []
        for c in by_title.get(norm(s["title"]), []):
            meta = c["metadata"]
            theirs = set(norm(meta.get("tags") or "").split())
            close = abs(float(meta.get("duration") or 0) - s["durationSeconds"]) <= SUNO_SLACK
            alike = not words or not theirs or len(words & theirs) / len(words | theirs) >= STYLE_OVERLAP
            if close and alike:
                cands.append(c["id"])
        if len(cands) == 1:
            ids[app_id] = cands[0]
        else:
            unmatched.append(app_id)
    return ids, unmatched


def zip_index(dirs):
    """title slug -> ["zip/member", ...] over every audio member of every zip."""
    index = {}
    for d in dirs:
        for z in sorted(pathlib.Path(d).glob("*.zip")):
            with zipfile.ZipFile(z) as zf:
                for name in zf.namelist():
                    p = pathlib.PurePosixPath(name)
                    if p.suffix.lower() in AUDIO:
                        # The per-song zips add a uuid, the per-song exports " - usesuno.com".
                        stem = re.sub(r"\s*(\[[0-9a-f-]{36}\]|- usesuno\.com)$", "", p.stem)
                        index.setdefault(slug(stem), []).append(f"{z.name}/{name}")
    return index


def weekday(date):
    return datetime.date.fromisoformat(date).strftime("%A")


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--dates", action="store_true", help="write the library dates into tracks.ts")
    ap.add_argument("--suno-ids", action="store_true", help="fill sunoId from the public Suno profile")
    ap.add_argument("--copy-to", type=pathlib.Path, help="also write song-library-metadata.json here")
    ap.add_argument("--zips", nargs="*", type=pathlib.Path, default=[], help="more folders of zips to index")
    args = ap.parse_args()

    data = json.loads(CATALOG.read_text(encoding="utf-8"))
    library = [s for s in data["songs"] if s.get("source") != "app"]
    # What a hand edit added to an app entry (a style read off the song page) survives a rerun.
    kept = {
        s["appId"]: {k: s[k] for k in ("version", "type", "style", "styleTruncated", "tag", "sunoId") if s.get(k)}
        for s in data["songs"]
        if s.get("source") == "app"
    }
    tracks = load_tracks()
    mapping = match(library, tracks)
    index = zip_index([d for d in [DOWNLOADS, *args.zips] if d.exists()])

    def by_prefix(key):
        """Members whose stem and `key` share one as a prefix of the other (16+ chars): Suno
        cuts long titles short and a song renamed since keeps its first stem."""
        return [
            m
            for stem, members in index.items()
            if min(len(stem), len(key)) >= 16 and (stem.startswith(key) or key.startswith(stem))
            for m in members
        ]

    # With no zips to read (downloads/ lives on one machine), the list on file stands.
    on_file = {s["appId"] or s["id"]: s["files"]["downloads"] for s in data["songs"] if s.get("files")}

    def files(app_id, title, key):
        if not index:
            return {
                "app": f"public/{tracks[app_id]['audio']}" if app_id else None,
                "downloads": on_file.get(key, []),
            }
        downloads = index.get(slug(title), [])
        if not downloads and app_id:
            downloads = index.get(slug(pathlib.PurePosixPath(tracks[app_id]["audio"]).stem), [])
        if not downloads:
            downloads = by_prefix(slug(title))
        return {
            "app": f"public/{tracks[app_id]['audio']}" if app_id else None,
            "downloads": downloads,
        }

    for s in library:
        app_id = mapping.get(s["id"])
        s["appId"] = app_id
        s["addedToApp"] = app_id is not None
        s["description"] = tracks[app_id]["description"] if app_id else None
        s["files"] = files(app_id, s["title"], app_id or s["id"])
        s["sunoId"] = s.get("sunoId") if app_id else None

    next_id = max(s["id"] for s in library) + 1
    extra = []
    for app_id, t in tracks.items():
        if app_id in mapping.values():
            continue
        extra.append(
            {
                "id": next_id,
                "title": t["title"],
                "date": t["written"],
                "weekday": weekday(t["written"]),
                "version": None,
                "type": None,
                "duration": f"{t['duration'] // 60}:{t['duration'] % 60:02d}",
                "durationSeconds": t["duration"],
                "style": None,
                "styleTruncated": False,
                "tag": None,
                "status": "Published",
                "batch": None,
                "source": "app",
                "appId": app_id,
                "addedToApp": True,
                "description": t["description"],
                "files": files(app_id, t["title"], app_id),
                "sunoId": None,
            }
            | kept.get(app_id, {})
        )
        next_id += 1

    data["songs"] = library + extra
    if args.suno_ids:
        ids, unmatched = suno_ids(data["songs"], suno_clips())
        for s in data["songs"]:
            if s["appId"] in ids:
                s["sunoId"] = ids[s["appId"]]
        print(f"{len(ids)} album songs matched to a Suno song")
        for app_id in unmatched:
            print(f"   ? {app_id}: no single Suno song has its title, length and style (add it to SUNO_IDS)")
    text = json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    CATALOG.write_text(text, encoding="utf-8")
    in_app = sum(1 for s in library if s["addedToApp"])
    print(f"{len(library)} library songs, {in_app} in the album, {len(extra)} album songs the log missed; {sum(len(v) for v in index.values())} files indexed")
    for s in extra:
        print(f"   + #{s['id']} {s['title']} ({s['appId']})")

    if args.dates:
        src = TRACKS_TS.read_text(encoding="utf-8")
        by_app = {v: k for k, v in mapping.items()}
        dates = {s["id"]: s["date"] for s in library}
        for app_id, t in tracks.items():
            if app_id in HAND_DATED or app_id not in by_app:
                continue
            new = dates[by_app[app_id]]
            if new == t["written"]:
                continue
            src, n = re.subn(
                rf"(^    id: '{app_id}',\n(?:.*\n)*?    written: )'{t['written']}'",
                rf"\g<1>'{new}'",
                src,
                count=1,
                flags=re.M,
            )
            print(f"   {app_id:14} written {t['written']} -> {new}" + ("" if n else "  (not found)"))
        TRACKS_TS.write_text(src, encoding="utf-8")

    if args.copy_to:
        args.copy_to.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(CATALOG, args.copy_to / "song-library-metadata.json")
        print("copied to", args.copy_to / "song-library-metadata.json")


if __name__ == "__main__":
    main()
