"""Make the Expo web export a home-screen web app that also works offline.
Run after `npx expo export --platform web --output-dir dist`:
    python3 scripts/finalize-web.py dist
Makes all URLs relative (so it can be hosted under any path), adds the manifest,
icons, theme colour and iPhone home-screen tags, and registers the service worker."""
import glob, os, re, sys

dist = sys.argv[1]
index = os.path.join(dist, "index.html")
html = open(index, encoding="utf-8").read()
html = html.replace('src="/_expo/', 'src="./_expo/').replace('href="/favicon.ico"', 'href="./favicon.ico"')
head = """
    <link rel="manifest" href="./manifest.webmanifest" />
    <meta name="theme-color" content="#0E0A08" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Walking Together" />
    <link rel="apple-touch-icon" href="./apple-touch-icon.png" />
    <style>html,body{background:#15100C}</style>
"""
if 'rel="manifest"' not in html:
    html = html.replace("</head>", head + "</head>", 1)
sw = """
    <script>
      if ('serviceWorker' in navigator && location.protocol === 'https:') {
        addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () {}); });
      }
    </script>
"""
if "serviceWorker" not in html:
    html = html.replace("</body>", sw + "</body>", 1)
open(index, "w", encoding="utf-8").write(html)

# Fonts and images are referenced from the bundle with absolute paths: make them relative.
for js in glob.glob(os.path.join(dist, "_expo/static/js/web/*.js")):
    s = open(js, encoding="utf-8").read()
    s2 = re.sub(r'"/assets/', '"./assets/', s)
    if s2 != s:
        open(js, "w", encoding="utf-8").write(s2)
print("web app ready in", dist)
