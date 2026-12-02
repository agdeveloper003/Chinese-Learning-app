"""Authoring helper: write content/hsk{N}/words.tsv from a meanings draft and the official pinyin.

Usage (from the project root):
    python -I -X utf8 tools/author_words.py . <level 2-7> <level prefix in words.csv, e.g. 三级> <meanings.tsv>

The meanings draft has one line per word: hanzi<TAB>it<TAB>en, plus an optional 4th column with the
reading to teach when the syllabus lists several. Words of the level are the rows of
data/hsk2025/words.csv whose level starts with the prefix, minus the words of the lower levels (homographs
with a sense digit share the characters of the lower-level word). The script stops if a word is missing or
extra, takes the pinyin from the syllabus and splits it into syllables joined with |, in syllabus order."""
import csv
import re
import sys
import unicodedata
from pathlib import Path

ROOT, LEVEL, PREFIX, MEANINGS = Path(sys.argv[1]), int(sys.argv[2]), sys.argv[3], Path(sys.argv[4])

INITIALS = ["", "b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "zh", "ch", "sh", "r", "z", "c", "s", "y", "w"]
FINALS = ["a", "o", "e", "i", "u", "v", "ai", "ei", "ao", "ou", "an", "en", "ang", "eng", "ong", "er", "ia", "ie", "iao", "iu",
          "ian", "in", "iang", "ing", "iong", "ua", "uo", "uai", "ui", "uan", "un", "uang", "ueng", "ve", "van", "vn", "ue", "uan"]
SYL = {i + f for i in INITIALS for f in FINALS} | {"yu", "yue", "yuan", "yun", "wu", "yi", "ying", "yin", "you", "ye", "yao", "yan", "yang", "yong"}
SYL |= {s + "r" for s in list(SYL)}
SYL |= {"ng", "n", "m", "hm", "hng"}           # interjections such as 嗯 ǹg


def base(ch):
    d = unicodedata.normalize("NFD", ch)
    if d.startswith("ü") or ch == "ü":
        return "v"
    return d[0].lower()


def split_word(p):
    """Split one pinyin word (no spaces) into syllables, keeping tone marks."""
    parts = re.split(r"[’'\-]", p)
    out = []
    for part in parts:
        plain = "".join(base(c) for c in part)
        n = len(plain)
        best = [None] * (n + 1)
        best[0] = []
        for i in range(n):
            if best[i] is None:
                continue
            for j in range(n, i, -1):
                if plain[i:j] in SYL and (best[j] is None or len(best[j]) > len(best[i]) + 1):
                    best[j] = best[i] + [(i, j)]
        if best[n] is None:
            raise SystemExit(f"cannot split {p}")
        out += [part[i:j] for i, j in best[n]]
    return "|".join(out)


def pinyin(p):
    p = p.split("/")[0]                  # "shú/shóu": the first reading is the standard one
    return " ".join(split_word(w) for w in p.split())


known = set()
for lower in range(1, LEVEL):
    known |= {l.split("\t")[0] for l in (ROOT / f"content/hsk{lower}/words.tsv").read_text(encoding="utf-8").splitlines()[1:] if l}
rows = [r for r in csv.DictReader(open(ROOT / "data/hsk2025/words.csv", encoding="utf-8")) if r["级别"].startswith(PREFIX)]
official, order = {}, []
for r in rows:
    w = re.sub(r"\d", "", r["词语"])
    if w in known:
        continue
    if w not in official:
        order.append(w)
    official.setdefault(w, []).append(r["拼音"])
mean = {}
for n, line in enumerate(MEANINGS.read_text(encoding="utf-8").splitlines(), 1):
    if not line.strip():
        continue
    cols = line.split("\t")
    assert len(cols) in (3, 4), f"meanings line {n}: {line}"
    assert cols[0] not in mean, f"duplicate {cols[0]}"
    mean[cols[0]] = cols[1:]
missing = [w for w in order if w not in mean]
extra = [w for w in mean if w not in official]
if missing or extra:
    raise SystemExit(f"missing: {' '.join(missing)}\nextra: {' '.join(extra)}")
out = ["hanzi\tpinyin\tit\ten"]
for w in order:
    reading = official[w][0]
    if len(mean[w]) > 2:                 # optional 4th column: the reading to teach
        assert mean[w][2] in official[w], f"{w}: {mean[w][2]} is not a reading of the syllabus"
        reading = mean[w][2]
    elif len(set(official[w])) > 1:
        print("several readings:", w, official[w], "-> using", reading)
    out.append(f"{w}\t{pinyin(reading)}\t{mean[w][0]}\t{mean[w][1]}")
dest = ROOT / f"content/hsk{LEVEL}/words.tsv"
dest.parent.mkdir(parents=True, exist_ok=True)
with open(dest, "w", encoding="utf-8", newline="\r\n") as f:
    f.write("\n".join(out) + "\n")
print(len(order), "words ->", dest)
