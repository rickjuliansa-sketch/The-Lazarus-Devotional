"""Second, sturdier icon search. For every subject in scripts/icon-subjects.json
that still has fewer than 4 public-domain candidates in docs/icon-candidates.json:
  1. ask Wikidata for the subject (its image, P18, and Commons category, P373);
  2. list files in "Category:Icons of <category>" and the category itself;
  3. run one Commons text search for a Coptic or Ethiopian icon.
It merges into docs/icon-candidates.json and saves after every subject, so a
cancelled run still keeps what it found. Runs on GitHub Actions."""
import json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

UA = {"User-Agent": "SeasonalDevotionalApp/1.0 (non-commercial; icon search on GitHub Actions)"}
OUT = "docs/icon-candidates.json"
START = time.time()
BUDGET = float(os.environ.get("BUDGET_MIN", "80")) * 60

# Names that search better than the id.
NAMES = {
    "feast-nativity-theotokos": "Nativity of Mary", "feast-exaltation-cross": "Feast of the Cross",
    "feast-entry-theotokos": "Presentation of Mary", "feast-nativity": "Nativity of Jesus",
    "feast-theophany": "Baptism of Jesus", "feast-meeting": "Presentation of Jesus at the Temple",
    "feast-annunciation": "Annunciation", "feast-palms": "Triumphal entry into Jerusalem",
    "feast-crucifixion": "Crucifixion of Jesus", "feast-pascha": "Harrowing of Hell",
    "feast-ascension": "Ascension of Jesus", "feast-pentecost": "Pentecost",
    "feast-transfiguration": "Transfiguration of Jesus", "feast-dormition": "Dormition of the Mother of God",
    "feast-protection": "Intercession of the Theotokos", "feast-trinity": "Old Testament Trinity",
    "theotokos-coptic": "Virgin Mary", "christ-coptic": "Christ Pantocrator",
    "george": "Saint George", "demetrius": "Demetrius of Thessaloniki", "panteleimon": "Saint Panteleimon",
    "barbara": "Saint Barbara", "agatha": "Saint Agatha", "anastasia": "Anastasia of Sirmium",
    "euphemia": "Euphemia", "paraskeva": "Paraskevi of Iconium", "thecla": "Saint Thecla",
    "photini": "Samaritan woman at the well", "junia": "Junia", "phoebe-the-deaconess": "Phoebe (biblical figure)",
    "joanna-the-myrrhbearer": "Joanna (disciple)", "agape-irene-chionia": "Agape, Chionia, and Irene",
    "faith-hope-love-sophia": "Faith, Hope and Charity (martyrs)", "lydia-of-thyatira": "Lydia of Thyatira",
    "martha-and-mary-of-bethany": "Martha", "elizabeth-mother-of-the-forerunner": "Elizabeth (biblical figure)",
    "joachim-and-anna": "Joachim", "joseph-the-betrothed": "Saint Joseph", "simeon-the-stylite": "Simeon Stylites",
    "symeon-the-stylite": "Simeon Stylites", "elizabeth-the-new-martyr": "Grand Duchess Elizabeth Feodorovna",
    "john-the-theologian": "John the Apostle", "gregory-the-dialogist": "Pope Gregory I",
    "gregory-the-theologian": "Gregory of Nazianzus", "kassiani": "Kassia",
}

def get(url, tries=6):
    for i in range(tries):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60))
        except urllib.error.HTTPError as e:
            wait = int(e.headers.get("Retry-After") or 0) or 15 * (i + 1)
            print("  http", e.code, "wait", min(wait, 90), flush=True)
            time.sleep(min(wait, 90))
        except Exception as e:
            print("  err", e, flush=True)
            time.sleep(10 * (i + 1))
    return {}

def commons(**p):
    p.update(format="json", formatversion="2", maxlag="5")
    time.sleep(2)
    return get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(p))

def wikidata(**p):
    p.update(format="json")
    time.sleep(1)
    return get("https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode(p))

def strip(h):
    return re.sub(r"<[^>]+>", "", h or "").strip()[:300]

def rows_from(r, how):
    rows = []
    for page in (r.get("query", {}) or {}).get("pages", []):
        if "imageinfo" not in page:
            continue
        t = page["title"]; ii = page["imageinfo"][0]; m = ii.get("extmetadata", {})
        g = lambda k: strip(m.get(k, {}).get("value", ""))
        rows.append(dict(title=t, url=ii.get("url"), w=ii.get("width"), h=ii.get("height"),
                         license=g("LicenseShortName"), artist=g("Artist"), date=g("DateTimeOriginal"),
                         desc=g("ImageDescription"), credit=g("Credit"), query=how,
                         page="https://commons.wikimedia.org/wiki/" + urllib.parse.quote(t.replace(" ", "_"))))
    return rows

def files_in(cat, n=30):
    return rows_from(commons(action="query", generator="categorymembers", gcmtitle=cat, gcmtype="file",
                             gcmlimit=n, prop="imageinfo", iiprop="url|size|extmetadata"), cat)

def file_info(title, how):
    return rows_from(commons(action="query", titles=title, prop="imageinfo", iiprop="url|size|extmetadata"), how)

def is_pd(r):
    l = (r.get("license") or "").lower()
    return "public domain" in l or l.startswith("pd") or "cc0" in l

def main():
    data = json.load(open(OUT, encoding="utf-8")) if os.path.exists(OUT) else {}
    subjects = json.load(open("scripts/icon-subjects.json", encoding="utf-8"))["subjects"]
    todo = [s for s in subjects if sum(map(is_pd, data.get(s["id"], []))) < 4]
    print(len(todo), "subjects to search", flush=True)
    for s in todo:
        if time.time() - START > BUDGET:
            print("time budget reached", flush=True); break
        sid = s["id"]; name = NAMES.get(sid, sid.replace("feast-", "").replace("-", " ").title())
        rows = list(data.get(sid, [])); seen = {r["title"] for r in rows}
        def add(new):
            for r in new:
                if r["title"] not in seen:
                    seen.add(r["title"]); rows.append(r)
        hits = wikidata(action="wbsearchentities", search=name, language="en", limit=3, type="item").get("search", [])
        cats = []
        for h in hits[:2]:
            ent = wikidata(action="wbgetentities", ids=h["id"], props="claims").get("entities", {}).get(h["id"], {})
            cl = ent.get("claims", {})
            for c in cl.get("P18", [])[:2]:
                v = c["mainsnak"].get("datavalue", {}).get("value")
                if v: add(file_info("File:" + v, "wikidata P18 " + h["id"]))
            for c in cl.get("P373", [])[:1]:
                v = c["mainsnak"].get("datavalue", {}).get("value")
                if v: cats.append(v)
            if cats: break
        for c in cats[:1]:
            for cat in ("Category:Coptic icons of " + c, "Category:Icons of " + c, "Category:" + c):
                add(files_in(cat))
        q = f'{name} icon (Coptic OR Ethiopian OR Byzantine OR Russian) filetype:bitmap'
        add(rows_from(commons(action="query", generator="search", gsrsearch=q, gsrnamespace=6, gsrlimit=15,
                              prop="imageinfo", iiprop="url|size|extmetadata"), q))
        data[sid] = rows
        print(sid, name, "cats", cats, "rows", len(rows), "pd", sum(map(is_pd, rows)), flush=True)
        json.dump(data, open(OUT, "w", encoding="utf-8"), indent=1, ensure_ascii=False)

main()
