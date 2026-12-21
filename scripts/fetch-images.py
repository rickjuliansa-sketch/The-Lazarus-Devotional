"""Download the public-domain pictures listed in scripts/images.json.

Runs on GitHub (see .github/workflows/fetch-images.yml), because Wikimedia
rate-limits the machine the app is built on. Skips files that already exist,
waits politely, honours Retry-After, and resizes with Pillow.
"""
import hashlib, json, os, sys, time, urllib.error, urllib.parse, urllib.request
from io import BytesIO
from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = None
UA = {"User-Agent": "SeasonalDevotionalApp/1.0 (non-commercial; GitHub Actions image fetch)"}

def commons_url(name):
    h = hashlib.md5(name.encode()).hexdigest()
    return f"https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{urllib.parse.quote(name)}"

def get(url):
    for attempt in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90).read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503):
                print("  HTTP", e.code); return None
            wait = min(int(e.headers.get("Retry-After") or 30), 120) + 10 * attempt
            print(f"  {e.code}, waiting {wait}s"); time.sleep(wait)
    return None

START = time.time()
BUDGET = 45 * 60  # stop before the job times out, so saved files get committed
ok = failed = 0
for item in json.load(open("scripts/images.json", encoding="utf-8"))["images"]:
    dest = item["dest"]
    if os.path.exists(dest):
        continue
    if time.time() - START > BUDGET:
        print("time budget used up; the rest next run"); break
    url = item.get("url") or commons_url(item["commons"])
    print("fetch", dest)
    data = get(url)
    if not data:
        failed += 1; continue
    im = ImageOps.exif_transpose(Image.open(BytesIO(data))).convert("RGB")
    if item["kind"] == "painting":
        im.thumbnail((1280, 1280), Image.LANCZOS); q = 76
    else:
        im.thumbnail((420, 560), Image.LANCZOS); q = 82
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    im.save(dest, "JPEG", quality=q, progressive=True)
    ok += 1; print("  saved", im.size)
    time.sleep(4)
print(f"done: {ok} saved, {failed} failed")
