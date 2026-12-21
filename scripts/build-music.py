"""Bundle the music list and the hymnal.
Usage: python3 scripts/build-music.py <music-dir>
Reads music.json and hymnal.json (written in the project's content folder) and
writes src/data/music.json with only the fields the app shows."""
import json, os, re, shutil, sys

d = sys.argv[1]
music = json.load(open(os.path.join(d, "music.json"), encoding="utf-8"))
hymnal = json.load(open(os.path.join(d, "hymnal.json"), encoding="utf-8"))
KEEP_TRACK = ["id", "title", "language", "tradition", "group", "performer", "duration_sec", "description", "license", "license_url", "attribution", "commons_page"]
tracks = []
for t in music["tracks"]:
    x = {k: t.get(k) for k in KEEP_TRACK if t.get(k) is not None}
    x["mp3"] = t["audio"].get("mp3_transcode")
    x["ogg"] = t["audio"].get("original")
    tracks.append(x)
KEEP_VERSION = ["lang", "title", "author", "author_years", "translator", "translator_years", "year", "stanzas", "refrain", "stanzas_omitted"]
# Ready piano melodies are copied into public/melodies/ (served beside the app).
mel_out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "melodies")
shutil.rmtree(mel_out, ignore_errors=True)
os.makedirs(mel_out)
hymns = []
for h in hymnal["hymns"]:
    tune = h.get("tune") or {}
    mel = h.get("melody") or {}
    melody = None
    if mel.get("status") == "ready" and mel.get("file") and os.path.isfile(os.path.join(d, mel["file"])):
        name = os.path.basename(mel["file"])
        shutil.copy(os.path.join(d, mel["file"]), os.path.join(mel_out, name))
        melody = {"file": "melodies/" + name, "plays": mel.get("plays"), "credit": " ".join(x for x in [re.sub(r"\s+", " ", (mel.get("music") or "").strip()), "Score from the Open Hymnal Project (public domain)." if "Open Hymnal" in (mel.get("score_source") or "") else None, "Piano audio made for this app (CC0)."] if x)}
    hymns.append({
        "id": h["id"], "theme": h.get("theme"), "note": h.get("note"),
        "tune": {k: tune.get(k) for k in ("name", "composer", "year") if tune.get(k)},
        "versions": [{k: v.get(k) for k in KEEP_VERSION if v.get(k) is not None} for v in h["versions"]],
        **({"melody": melody} if melody else {}),
    })
out = {"groups": music["groups"], "tracks": tracks, "hymns": hymns}
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "data", "music.json")
json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(len(tracks), "tracks,", len(hymns), "hymns,", sum(1 for h in hymns if "melody" in h), "melodies")
