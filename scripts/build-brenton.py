"""Extract the books the app uses from Brenton's English Septuagint (public domain)
and strip page footers / footnotes left over from the source conversion.
Usage: python3 scripts/build-brenton.py <path/to/_complete_brenton.json>"""
import json, re, sys, os

BOOKS = ["Psalms", "Proverbs"]
src = json.load(open(sys.argv[1], encoding="utf-8"))
tail = re.compile(r"\s*[A-Z][\w ]* < \d+ >.*$|\s*\*\d+:\d+ .*$")
marks = re.compile(r"[*†‡✡§¶]")
out = {}
for b in BOOKS:
    out[b] = {}
    for ch, verses in src[b].items():
        out[b][ch] = [[v["v"], re.sub(r"\s+", " ", marks.sub("", tail.sub("", v["t"]))).strip()] for v in verses]
dst = os.path.join(os.path.dirname(__file__), "..", "src", "data", "brenton.json")
json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("wrote", dst)
