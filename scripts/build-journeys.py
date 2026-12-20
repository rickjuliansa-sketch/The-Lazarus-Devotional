"""Bundle the seasonal journeys. Usage: python3 scripts/build-journeys.py <journeys-dir>"""
import glob, json, os, sys
out = {}
for f in sorted(glob.glob(os.path.join(sys.argv[1], "*.json"))):
    d = json.load(open(f, encoding="utf-8"))
    out[d["id"]] = d
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "data", "journeys.json")
json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(sorted(out))
