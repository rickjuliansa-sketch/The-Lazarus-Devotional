"""Turn the Expo web export in dist/ into a flat folder that can be hosted under
any path (used for the shareable preview): relative URLs, no '_' folders.
Usage: python3 scripts/prepare-preview.py dist preview"""
import glob, os, re, shutil, sys

src, out = sys.argv[1], sys.argv[2]
shutil.rmtree(out, ignore_errors=True)
os.makedirs(os.path.join(out, "js"))
os.makedirs(os.path.join(out, "fonts"))
bundle = glob.glob(os.path.join(src, "_expo/static/js/web/*.js"))[0]
js = open(bundle, encoding="utf-8").read()
for f in glob.glob(os.path.join(src, "assets/**/*.ttf"), recursive=True):
    url = "/" + os.path.relpath(f, src).replace(os.sep, "/")
    name = os.path.basename(f)
    shutil.copy(f, os.path.join(out, "fonts", name))
    js = js.replace('"' + url + '"', '"./fonts/' + name + '"').replace('".' + url + '"', '"./fonts/' + name + '"')
# Pictures (seasonal paintings and icons) go to images/.
os.makedirs(os.path.join(out, "images"))
for f in glob.glob(os.path.join(src, "assets/**/*.*"), recursive=True):
    if not f.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
        continue
    url = "/" + os.path.relpath(f, src).replace(os.sep, "/")
    name = os.path.basename(f)
    shutil.copy(f, os.path.join(out, "images", name))
    js = js.replace('"' + url + '"', '"./images/' + name + '"').replace('".' + url + '"', '"./images/' + name + '"')
assert not re.search(r'"\.?/assets/[^"]*\.(ttf|jpe?g|png|webp)"', js), "unrewritten asset path"
open(os.path.join(out, "js", "app.js"), "w", encoding="utf-8").write(js)
html = open(os.path.join(src, "index.html"), encoding="utf-8").read()
html = re.sub(r'src="\.?/_expo/static/js/web/[^"]+"', 'src="./js/app.js"', html)
html = html.replace('href="/favicon.ico"', 'href="./favicon.ico"')
html = re.sub(r"<title>.*?</title>", '<title>Walking Together – app preview</title>\n    <meta name="claude:search" content="A phone-sized preview of an Orthodox Christian devotional app in an icon-inspired style of gold, cinnabar and lapis. The whole app takes on the look of the Church season and time of year, with public-domain Russian landscape paintings, a feast icon and gently falling snow, petals or leaves. It shows the day on the Julian and civil calendars, a prayer for the current canonical hour, the saint of the day, the daily Epistle and Gospel, Psalter readings and a short reflection, with a prayer page, a library of sections and a month calendar." />', html, flags=re.S)
open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(html)
shutil.copy(os.path.join(src, "favicon.ico"), out)
# Hymn melodies are plain files the app loads by relative URL.
if os.path.isdir(os.path.join(src, "melodies")):
    shutil.copytree(os.path.join(src, "melodies"), os.path.join(out, "melodies"))
print("ok", os.listdir(os.path.join(out, "fonts")))
