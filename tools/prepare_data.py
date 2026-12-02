"""Prepare the raw datasets in data/ for the course builder.

Usage (from the project root):
    python -I -X utf8 tools/prepare_data.py data

Reads:
    hsk/complete.json                          drkameleon/complete-hsk-vocabulary (MIT)
    makemeahanzi/graphics.txt, dictionary.txt  Make Me a Hanzi (Arphic PL / LGPL)
    tatoeba/raw/*.tsv.bz2                      Tatoeba (CC BY 2.0 FR)
Writes to data/processed/:
    hsk2021_words.json          HSK 3.0 words of the 2021 standard (levels 1-6, 7 = band 7-9)
    characters_hsk1-3.json      characters of levels 1-3 with stroke data and decomposition
    sentences_cmn_it_en.json    simplified-Chinese sentences with Italian/English translations
    summary.json                counts, for a quick sanity check
"""
import bz2
import json
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else "data")
OUT = ROOT / "processed"
OUT.mkdir(exist_ok=True)


def dump(name, obj):
    path = OUT / name
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    return path.stat().st_size


def is_cjk(ch):
    return "CJK UNIFIED IDEOGRAPH" in unicodedata.name(ch, "")


# ---------------------------------------------------------------- HSK word list (2021 standard)
raw = json.loads((ROOT / "hsk" / "complete.json").read_text(encoding="utf-8"))
words = []
for e in raw:
    new = [int(l[4:]) for l in e["level"] if l.startswith("new-")]
    old = [int(l[4:]) for l in e["level"] if l.startswith("old-")]
    words.append({
        "hanzi": e["simplified"],
        "hsk3": min(new) if new else None,        # 7 = band 7-9
        "hsk2": min(old) if old else None,
        "freq": e.get("frequency"),
        "pos": e.get("pos", []),
        "forms": [{
            "trad": f["traditional"],
            "pinyin": f["transcriptions"]["pinyin"],
            "numeric": f["transcriptions"]["numeric"],
            "en": f["meanings"],
        } for f in e["forms"]],
    })

hsk3 = sorted((w for w in words if w["hsk3"]), key=lambda w: (w["hsk3"], w["freq"] or 10**9))
size_words = dump("hsk2021_words.json", hsk3)
words_per_level = Counter(w["hsk3"] for w in hsk3)

# level of a character = lowest level of an HSK word that contains it
char_level = {}
for w in hsk3:
    for ch in w["hanzi"]:
        if is_cjk(ch) and (ch not in char_level or w["hsk3"] < char_level[ch]):
            char_level[ch] = w["hsk3"]

# characters that only appear in traditional forms (used to drop traditional sentences)
simp_chars = {ch for w in words for ch in w["hanzi"]}
trad_only = {ch for w in words for f in w["forms"] for ch in f["trad"]} - simp_chars


# ---------------------------------------------------------------- Make Me a Hanzi
def read_jsonl(path):
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                yield json.loads(line)


graphics = {g["character"]: g for g in read_jsonl(ROOT / "makemeahanzi" / "graphics.txt")}
dictionary = {d["character"]: d for d in read_jsonl(ROOT / "makemeahanzi" / "dictionary.txt")}

chars_out, missing_strokes = [], []
for ch, lv in sorted(char_level.items(), key=lambda kv: kv[1]):
    if lv > 3:
        continue
    g, d = graphics.get(ch), dictionary.get(ch, {})
    if not g:
        missing_strokes.append(ch)
        continue
    chars_out.append({
        "char": ch, "hsk3": lv,
        "pinyin": d.get("pinyin", []), "en": d.get("definition"),
        "radical": d.get("radical"), "decomposition": d.get("decomposition"),
        "etymology": d.get("etymology"),
        "strokes": g["strokes"], "medians": g["medians"],
    })
size_chars = dump("characters_hsk1-3.json", chars_out)

# ---------------------------------------------------------------- Tatoeba
TAT = ROOT / "tatoeba" / "raw"


def read_tsv(name):
    with bz2.open(TAT / name, "rt", encoding="utf-8") as f:
        for line in f:
            yield line.rstrip("\n").split("\t")


cmn = {int(r[0]): r[2] for r in read_tsv("cmn_sentences.tsv.bz2") if len(r) >= 3}
links = {"ita": defaultdict(list), "eng": defaultdict(list)}
for lang in links:
    for r in read_tsv(f"cmn-{lang}_links.tsv.bz2"):
        if len(r) >= 2:
            links[lang][int(r[0])].append(int(r[1]))


def load_needed(lang):
    need = {t for ts in links[lang].values() for t in ts}
    return {int(r[0]): r[2] for r in read_tsv(f"{lang}_sentences.tsv.bz2") if len(r) >= 3 and int(r[0]) in need}


texts = {"ita": load_needed("ita"), "eng": load_needed("eng")}

sentences, n_trad = [], 0
for sid, zh in cmn.items():
    if any(ch in trad_only for ch in zh):
        n_trad += 1
        continue
    it = [{"id": t, "text": texts["ita"][t]} for t in links["ita"].get(sid, []) if t in texts["ita"]][:3]
    en = [{"id": t, "text": texts["eng"][t]} for t in links["eng"].get(sid, []) if t in texts["eng"]][:3]
    if it or en:
        sentences.append({"id": sid, "zh": zh, "it": it, "en": en})

sentences.sort(key=lambda s: (len(s["zh"]), s["id"]))
size_sent = dump("sentences_cmn_it_en.json", sentences)

summary = {
    "hsk2021_words_per_level": {str(k): v for k, v in sorted(words_per_level.items())},
    "characters_1-3_with_strokes": len(chars_out),
    "characters_1-3_without_strokes": missing_strokes,
    "chinese_sentences_total": len(cmn),
    "sentences_dropped_traditional": n_trad,
    "sentences_with_translation": len(sentences),
    "sentences_with_it": sum(1 for s in sentences if s["it"]),
    "sentences_with_en": sum(1 for s in sentences if s["en"]),
    "sentences_with_it_and_en": sum(1 for s in sentences if s["it"] and s["en"]),
    "sizes_bytes": {"hsk2021_words.json": size_words, "characters_hsk1-3.json": size_chars,
                    "sentences_cmn_it_en.json": size_sent},
}
dump("summary.json", summary)
print(json.dumps(summary, ensure_ascii=True, indent=1))
