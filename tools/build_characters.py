"""Build the character catalogue and the on-demand stroke files for the app.

Usage (from the project root, after tools/build_course.py):
    python -I -X utf8 tools/build_characters.py

Reads:
    content/hsk1/course.json                 HSK 1 characters, grouped by course unit
    data/processed/hsk2021_words.json        HSK levels of all other characters
    data/makemeahanzi/dictionary.txt         pinyin, meaning and radical of each character
    data/makemeahanzi/graphics.txt           stroke outlines and medians
Writes:
    app/data/characters.js    window.MO_CHARS: sections (topic grids) and per-character info
    app/data/strokes/*.js     stroke data in shards of 64 code points, loaded only when needed

Sections go from simple to rare: HSK 1 by course unit, then HSK 2-3, HSK 4-6, HSK 7-9 and
characters outside HSK, each band split by meaning family (the character's radical).
"""
import json
import shutil
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_JS = ROOT / "app" / "data" / "characters.js"
OUT_STROKES = ROOT / "app" / "data" / "strokes"
MIN_TOPIC = 6      # smaller topic groups are merged into "other"

# meaning families, in display order: (id, Italian, English, radicals)
TOPICS = [
    ("people", "Persone", "People", "人亻儿"),
    ("family", "Donne e famiglia", "Women and family", "女子"),
    ("body", "Corpo", "Body", "月肉身骨页頁首面自耳齿牙毛"),
    ("eyes", "Occhi e vista", "Eyes and sight", "目见見"),
    ("mouth", "Bocca", "Mouth", "口"),
    ("speech", "Parole e lingua", "Speech and language", "言讠"),
    ("heart", "Cuore e sentimenti", "Heart and feelings", "心忄"),
    ("hands", "Mani", "Hands", "手扌又寸"),
    ("movement", "Piedi e movimento", "Feet and movement", "足𧾷走辶辵彳廴止"),
    ("water", "Acqua e ghiaccio", "Water and ice", "水氵冫"),
    ("fire", "Fuoco", "Fire", "火灬"),
    ("sun", "Sole e tempo", "Sun and time", "日夕"),
    ("sky", "Cielo e meteo", "Sky and weather", "雨风風气"),
    ("wood", "Alberi e legno", "Trees and wood", "木"),
    ("plants", "Piante e bambù", "Plants and bamboo", "艹艸竹"),
    ("food", "Cereali e cibo", "Grain and food", "禾米食饣麦"),
    ("earth", "Terra, pietre e campi", "Earth, stone and fields", "土石山田"),
    ("metal", "Metalli", "Metal", "金钅"),
    ("animals", "Animali", "Animals", "犬犭牛马馬羊鸟鳥鱼魚虫豸隹鹿"),
    ("house", "Casa ed edifici", "Houses and buildings", "宀广门門户戶穴厂"),
    ("clothes", "Vestiti e tessuti", "Clothes and fabric", "衣衤巾纟糸"),
    ("vehicles", "Veicoli", "Vehicles", "车車舟"),
    ("tools", "Attrezzi e armi", "Tools and weapons", "刀刂戈弓矢斤工皿"),
    ("money", "Denaro e preziosi", "Money and treasures", "贝貝王玉"),
    ("places", "Città e luoghi", "Towns and places", "阝邑阜"),
    ("spirit", "Riti e credenze", "Rituals and beliefs", "示礻"),
    ("health", "Salute", "Health", "疒"),
    ("action", "Forza e azione", "Strength and action", "力攴攵殳"),
    ("shapes", "Tratti e forme semplici", "Strokes and simple shapes", "一丨丿丶乙亅二八十大小"),
]
OTHER = ("other", "Varie", "Miscellaneous")
BANDS = [
    ("hsk23", "HSK 2–3", "HSK 2–3", (2, 3)),
    ("hsk46", "HSK 4–6", "HSK 4–6", (4, 5, 6)),
    ("hsk79", "HSK 7–9", "HSK 7–9", (7,)),
    ("rare", "Fuori dall'HSK", "Beyond HSK", (0,)),
]


def is_cjk(ch):
    return "CJK UNIFIED IDEOGRAPH" in unicodedata.name(ch, "")


def read_jsonl(path):
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                yield json.loads(line)


course = json.loads((ROOT / "content" / "hsk1" / "course.json").read_text(encoding="utf-8"))
hsk_words = json.loads((ROOT / "data" / "processed" / "hsk2021_words.json").read_text(encoding="utf-8"))
dictionary = {d["character"]: d for d in read_jsonl(ROOT / "data" / "makemeahanzi" / "dictionary.txt")}
graphics = {g["character"]: g for g in read_jsonl(ROOT / "data" / "makemeahanzi" / "graphics.txt")
            if is_cjk(g["character"])}

# level and frequency of every character: from HSK 1 (course) and from the 2021 HSK word list
level, freq = {}, {}
for ch in course["chars"]:
    level[ch] = 1
for w in hsk_words:
    for ch in w["hanzi"]:
        if is_cjk(ch):
            lv = max(w["hsk3"], 2) if ch not in course["chars"] else 1
            level[ch] = min(level.get(ch, 9), lv)
            freq[ch] = min(freq.get(ch, 10**9), w["freq"] or 10**9)

missing = [ch for ch in course["chars"] if ch not in graphics]
if missing:
    sys.exit("Characters of the course without stroke data: " + "".join(missing))

# ---------------------------------------------------------------- per-character info
course_words = course["words"]
info = {}
for ch, g in graphics.items():
    d = dictionary.get(ch, {})
    pinyin = course_words[ch]["p"] if ch in course_words else "/".join(d.get("pinyin", [])[:2])
    en = course_words[ch]["en"] if ch in course_words else (d.get("definition") or "")
    it = course_words[ch]["it"] if ch in course_words else None
    if len(en) > 60:
        en = en[:57].rsplit(" ", 1)[0] + "…"
    info[ch] = [pinyin, en, it, len(g["strokes"]), level.get(ch, 0)]

# ---------------------------------------------------------------- sections
sections = []
for u in course["units"]:
    chars = [ch for l in u["lessons"] for ch in l["chars"]]
    n = int(u["id"][1:])
    sections.append({"id": f"hsk1-{u['id']}", "band": "hsk1", "title": u["title"],
                     "sub": {"it": f"HSK 1 · Unità {n}", "en": f"HSK 1 · Unit {n}"}, "chars": "".join(chars)})

radical_topic = {r: t[0] for t in TOPICS for r in t[3]}
topic_names = {t[0]: {"it": t[1], "en": t[2]} for t in TOPICS}
topic_names[OTHER[0]] = {"it": OTHER[1], "en": OTHER[2]}
topic_order = [t[0] for t in TOPICS] + [OTHER[0]]


def topic_of(ch):
    radical = dictionary.get(ch, {}).get("radical", "")
    return radical_topic.get(radical, OTHER[0])


for band_id, band_it, band_en, levels in BANDS:
    in_band = [ch for ch in graphics if level.get(ch, 0) in levels]
    groups = {}
    for ch in in_band:
        groups.setdefault(topic_of(ch), []).append(ch)
    small = [t for t, chars in groups.items() if len(chars) < MIN_TOPIC and t != OTHER[0]]
    for t in small:
        groups.setdefault(OTHER[0], []).extend(groups.pop(t))
    for t in topic_order:
        if t not in groups:
            continue
        chars = sorted(groups[t], key=lambda c: (level.get(c, 9) or 9, freq.get(c, 10**9), info[c][3], ord(c)))
        radicals = next((x[3] for x in TOPICS if x[0] == t), "")
        sections.append({"id": f"{band_id}-{t}", "band": band_id, "title": topic_names[t],
                         "sub": {"it": f"{band_it} · {len(chars)} caratteri", "en": f"{band_en} · {len(chars)} characters"},
                         "radicals": radicals[:3], "chars": "".join(chars)})

bands = [{"id": "hsk1", "title": {"it": "HSK 1", "en": "HSK 1"}}] + \
        [{"id": b[0], "title": {"it": b[1], "en": b[2]}} for b in BANDS]
catalogue = {"bands": bands, "sections": sections, "info": info}
OUT_JS.parent.mkdir(parents=True, exist_ok=True)
OUT_JS.write_text("/* Generated by tools/build_characters.py. Do not edit by hand.\n"
                  "   Character data: Make Me a Hanzi (https://github.com/skishore/makemeahanzi), LGPL / Arphic PL. */\n"
                  "window.MO_CHARS = " + json.dumps(catalogue, ensure_ascii=False, separators=(",", ":")) + ";\n",
                  encoding="utf-8")

# ---------------------------------------------------------------- stroke shards
if OUT_STROKES.exists():
    shutil.rmtree(OUT_STROKES)
OUT_STROKES.mkdir(parents=True)
shards = {}
for ch, g in graphics.items():
    shards.setdefault(ord(ch) >> 6, {})[ch] = {"s": g["strokes"], "m": g["medians"]}
header = ("/* Generated by tools/build_characters.py. Stroke data: Make Me a Hanzi, Arphic Public License\n"
          "   (see data/makemeahanzi/ARPHICPL.TXT). Coordinates: 1024 box, transform scale(1,-1) translate(0,-900). */\n")
for key, chars in shards.items():
    (OUT_STROKES / f"{key:04x}.js").write_text(
        header + "MO_STROKE_SHARD(" + json.dumps(chars, ensure_ascii=False, separators=(",", ":")) + ");\n",
        encoding="utf-8")

total = sum(len(s["chars"]) for s in sections)
print(f"OK: {len(sections)} sections, {total} characters in the catalogue, {len(info)} with stroke data, "
      f"{len(shards)} stroke shards, characters.js = {OUT_JS.stat().st_size // 1024} KB")
for b in bands:
    secs = [s for s in sections if s["band"] == b["id"]]
    print(f"  {b['title']['en']}: {len(secs)} sections, {sum(len(s['chars']) for s in secs)} characters")
