"""Build the daily-readings data for the app.

Inputs (all read as data only):
  1. orthocal-python fixtures/calendarium.json (MIT licence, (c) Brian Glass):
     the Orthodox lectionary keyed by distance from Pascha and by calendar date.
  2. World English Bible JSON (public domain), from TehShrike/world-english-bible: New Testament text.
  3. Brenton's English Septuagint JSON (public domain): Old Testament text.

Outputs:
  src/data/lectionary.json       readings table + pericope references
  src/data/lectionary-text.json  verse text for every pericope used

Usage:
  python3 scripts/build-lectionary.py <calendarium.json> <web-json-dir> <brenton.json>
"""
import json, os, re, sys

cal_path, web_dir, brenton_path = sys.argv[1:4]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "data")

# Liturgy readings, plus the Old Testament readings of Lenten weekdays
# (6th Hour and Vespers). Matins Gospels, Royal Hours etc. are left out for now.
SOURCES = {"Epistle": "E", "Gospel": "G", "6th Hour": "H", "Vespers": "V"}

NT = {
    "Matt": "matthew", "Mark": "mark", "Luke": "luke", "John": "john", "Acts": "acts", "Rom": "romans",
    "1Cor": "1corinthians", "2Cor": "2corinthians", "Gal": "galatians", "Eph": "ephesians", "Phil": "philippians",
    "Col": "colossians", "1Thess": "1thessalonians", "2Thess": "2thessalonians", "1Tim": "1timothy", "2Tim": "2timothy",
    "Titus": "titus", "Philem": "philemon", "Heb": "hebrews", "James": "james", "1Peter": "1peter", "2Peter": "2peter",
    "1John": "1john", "2John": "2john", "3John": "3john", "Jude": "jude",
}
OT = {
    "Gen": "Genesis", "Exod": "Exodus", "Lev": "Leviticus", "Num": "Numbers", "Deut": "Deuteronomy", "Josh": "Joshua",
    "Judg": "Judges", "3Kg": "I Kings", "4Kg": "II Kings", "Job": "Job", "Prov": "Proverbs", "Wis": "Wisdom of Solomon",
    "Isa": "Isaiah", "Jer": "Jeremiah", "Baruch": "Baruch", "Ezek": "Ezekiel", "Dan": "Daniel (Greek)", "Joel": "Joel",
    "Amos": "Amos", "Jonah": "Jonah", "Micah": "Micah", "Zeph": "Zephaniah", "Zech": "Zechariah",
}

fixture = json.load(open(cal_path, encoding="utf-8"))
pericopes = {x["pk"]: x["fields"] for x in fixture if x["model"] == "calendarium.pericope"}
readings = [x["fields"] for x in fixture if x["model"] == "calendarium.reading"]

# --- Bible text -----------------------------------------------------------
web_cache = {}

def web_book(name):
    if name not in web_cache:
        verses = {}
        for item in json.load(open(os.path.join(web_dir, name + ".json"), encoding="utf-8")):
            if item["type"] in ("paragraph text", "line text"):
                key = (item["chapterNumber"], item["verseNumber"])
                verses[key] = verses.get(key, "") + item["value"]
        web_cache[name] = {k: re.sub(r"\s+", " ", v).strip() for k, v in verses.items()}
    return web_cache[name]

brenton = json.load(open(brenton_path, encoding="utf-8"))
tail = re.compile(r"\s*[A-Z][\w ]* < \d+ >.*$|\s*\*\d+:\d+ .*$")
marks = re.compile(r"[*†‡✡§¶]")

def brenton_book(name):
    out = {}
    for ch, vs in brenton[name].items():
        for v in vs:
            out[(int(ch), v["v"])] = re.sub(r"\s+", " ", marks.sub("", tail.sub("", v["t"]))).strip()
    return out

brenton_cache = {}

def verses_for(spec):
    """'Matt_22035_22046|Matt_24042_24051' -> [[ch, v, text], ...] or None if unsupported."""
    out = []
    for part in spec.strip().split("|"):
        m = re.fullmatch(r"(\w+?)_(\d+)_(\d+)", part.strip())
        if not m:
            return None
        book, a, b = m.group(1), int(m.group(2)), int(m.group(3))
        start, end = (a // 1000, a % 1000), (b // 1000, b % 1000)
        if book in NT:
            text = web_book(NT[book])
        elif book in OT:
            text = brenton_cache.setdefault(book, brenton_book(OT[book]))
        else:
            return None  # composite readings etc.
        keys = sorted(k for k in text if start <= k <= end)
        if not keys:
            return None
        out.extend([k[0], k[1], text[k]] for k in keys)
    return out

# --- Readings table -------------------------------------------------------
rows, used, texts, skipped = [], {}, {}, 0
for r in readings:
    if r["tradition"] == "greek" or r["source"] not in SOURCES:
        continue
    p = pericopes[r["pericope"]]
    pid = r["pericope"]
    if pid not in texts:
        v = verses_for(p["verses"])
        if v is None:
            skipped += 1
            continue
        texts[pid] = v
        used[pid] = re.sub(r"(\d)\.(\d)", r"\1:\2", p["display"])
    rows.append([r["pdist"], r["month"], r["day"], SOURCES[r["source"]], r["desc"], r["ordering"], pid,
                 1 if r["tradition"] == "slavic" else 0])

rows.sort(key=lambda x: (x[0], x[1], x[2], x[5]))
json.dump({"r": rows, "p": {str(k): v for k, v in used.items()}},
          open(os.path.join(OUT, "lectionary.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
json.dump({str(k): v for k, v in texts.items()},
          open(os.path.join(OUT, "lectionary-text.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"{len(rows)} readings, {len(used)} passages, {skipped} skipped (composite/unsupported)")
