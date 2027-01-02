"""Search Wikimedia Commons for icon candidates for every subject in
scripts/icon-subjects.json and write docs/icon-candidates.json with each file's
licence, artist, date and description, so a person (or Claude) can choose.
Runs on GitHub, where Commons doesn't rate-limit us."""
import json, time, urllib.parse, urllib.request

API = "https://commons.wikimedia.org/w/api.php"
UA = {"User-Agent": "SeasonalDevotionalApp/1.0 (non-commercial; icon search on GitHub Actions)"}

def api(**p):
    p.update(format="json", formatversion="2")
    url = API + "?" + urllib.parse.urlencode(p)
    for attempt in range(5):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60))
        except Exception as e:
            time.sleep(20 * (attempt + 1))
    return {}

def strip(h):
    import re
    return re.sub(r"<[^>]+>", "", h or "").strip()[:300]

out = {}
for s in json.load(open("scripts/icon-subjects.json", encoding="utf-8"))["subjects"]:
    seen, rows = set(), []
    for q in s["q"]:
        r = api(action="query", generator="search", gsrsearch=f"{q} filetype:bitmap", gsrnamespace=6, gsrlimit=12,
                prop="imageinfo", iiprop="url|size|extmetadata", iiurlwidth=400)
        for page in (r.get("query", {}) or {}).get("pages", []):
            t = page["title"]
            if t in seen or "imageinfo" not in page:
                continue
            seen.add(t)
            ii = page["imageinfo"][0]; m = ii.get("extmetadata", {})
            g = lambda k: strip(m.get(k, {}).get("value", ""))
            rows.append(dict(title=t, url=ii.get("url"), w=ii.get("width"), h=ii.get("height"),
                             license=g("LicenseShortName"), artist=g("Artist"), date=g("DateTimeOriginal"),
                             desc=g("ImageDescription"), credit=g("Credit"), query=q,
                             page="https://commons.wikimedia.org/wiki/" + urllib.parse.quote(t.replace(" ", "_"))))
        time.sleep(1.5)
    # Categories work better than full-text search: find the subject's category,
    # then list the image files in it (and in an "Icons of ..." subcategory).
    for cq in s.get("cat", [s["id"].replace("feast-", "").replace("-", " ")]):
        r = api(action="query", list="search", srsearch=cq, srnamespace=14, srlimit=4)
        cats = [c["title"] for c in r.get("query", {}).get("search", [])]
        for cat in cats[:3]:
            r = api(action="query", generator="categorymembers", gcmtitle=cat, gcmtype="file", gcmlimit=40,
                    prop="imageinfo", iiprop="url|size|extmetadata")
            for page in (r.get("query", {}) or {}).get("pages", []):
                t = page["title"]
                if t in seen or "imageinfo" not in page:
                    continue
                seen.add(t)
                ii = page["imageinfo"][0]; m = ii.get("extmetadata", {})
                g = lambda k: strip(m.get(k, {}).get("value", ""))
                rows.append(dict(title=t, url=ii.get("url"), w=ii.get("width"), h=ii.get("height"),
                                 license=g("LicenseShortName"), artist=g("Artist"), date=g("DateTimeOriginal"),
                                 desc=g("ImageDescription"), credit=g("Credit"), query=cat,
                                 page="https://commons.wikimedia.org/wiki/" + urllib.parse.quote(t.replace(" ", "_"))))
            time.sleep(1)
    out[s["id"]] = rows
    print(s["id"], len(rows))
json.dump(out, open("docs/icon-candidates.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
