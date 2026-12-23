"""Collect the written Library content into one file the app bundles.
Usage: python3 scripts/build-library.py <library-dir> <saints-dir>
Reads every <section>.json in library-dir and every saints-batch-*.json in saints-dir,
drops working notes (sources_checked, verify) and writes src/data/library.json."""
import glob, json, os, sys

lib_dir, saints_dir = sys.argv[1], sys.argv[2]
DROP = {"sources_checked", "verify", "remaining_uncertainty", "timeline_sources_checked", "icon", "checked", "gregorian"}

def clean(x):
    if isinstance(x, dict):
        return {k: clean(v) for k, v in x.items() if k not in DROP}
    if isinstance(x, list):
        return [clean(v) for v in x]
    return x

out = {"sections": {}, "saints": []}
for f in sorted(glob.glob(os.path.join(lib_dir, "*.json"))):
    d = clean(json.load(open(f, encoding="utf-8")))
    out["sections"][d["section"]] = d
for f in sorted(glob.glob(os.path.join(saints_dir, "saints-batch-*.json"))):
    out["saints"].extend(clean(json.load(open(f, encoding="utf-8")))["saints"])
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "data", "library.json")
json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("sections:", sorted(out["sections"]), "saints:", len(out["saints"]))
