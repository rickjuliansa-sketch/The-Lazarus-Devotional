"""Convert the Modern Brenton English Septuagint (CC0; Updated Brenton by Adam
Boyd with the archaic thee/thou forms removed) from its verses.tsv into the
same JSON shape the other build scripts read: {book: {chapter: [{v, t}]}}.
Verses with a letter suffix (e.g. Proverbs 4:27a) are joined to their verse.
Usage: python3 scripts/convert-modern-brenton.py <verses.tsv> <out.json>"""
import json, re, sys

NAMES = {
    "GEN": "Genesis", "EXO": "Exodus", "LEV": "Leviticus", "NUM": "Numbers", "DEU": "Deuteronomy",
    "JOS": "Joshua", "JDG": "Judges", "1KI": "I Kings", "2KI": "II Kings", "JOB": "Job",
    "PSA": "Psalms", "PRO": "Proverbs", "WIS": "Wisdom of Solomon", "ISA": "Isaiah", "JER": "Jeremiah",
    "BAR": "Baruch", "EZK": "Ezekiel", "DAG": "Daniel (Greek)", "JOL": "Joel", "AMO": "Amos",
    "JON": "Jonah", "MIC": "Micah", "ZEP": "Zephaniah", "ZEC": "Zechariah",
}
# In the poetic books each line of verse starts with a capital, which reads
# oddly once lines are run together ("mercy; And according"). Lower the capital
# after , ; : for ordinary words only (names are kept; this text does not capitalize pronouns for God).
LOWER = set("""And But For Let The That This These Those Who Whom Whose Which What When Where
While Or Nor So To In On At By With From Of Into Upon Over Under Through My Their Our They We
It Them Me Us As If Then There Neither Not Even Yes All A An Like Because Until Before After Out
Up Do Is Are Was Were Be Have Has Had Shall Will May How Why Make Give Turn Hear Deliver Save
Cause Behold Every No Nothing None Both Many Much More Most Such Each Some Thus Therefore Now Though
Although Yet Whoever Whatever He His Him She Her You Your Yours I""".split()) - {"I"}
joint = re.compile(r"([,;:] )([A-Z][a-z]*)\b")
def soften(t):
    return joint.sub(lambda m: m.group(1) + (m.group(2).lower() if m.group(2) in LOWER else m.group(2)), t)

line = re.compile(r"^(\S+) (\d+):(\d+)([a-z]*)\t(.*)$")
out = {}
for raw in open(sys.argv[1], encoding="utf-8"):
    m = line.match(raw.rstrip("\n"))
    if not m or m.group(1) not in NAMES:
        continue
    book, ch, v, suffix, text = NAMES[m.group(1)], m.group(2), int(m.group(3)), m.group(4), soften(m.group(5).strip())
    verses = out.setdefault(book, {}).setdefault(ch, [])
    if suffix and verses and verses[-1]["v"] == v:
        verses[-1]["t"] += " " + text
    else:
        verses.append({"v": v, "t": text})
json.dump(out, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False)
print({b: len(c) for b, c in out.items()})
