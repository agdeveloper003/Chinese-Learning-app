"""Build an HSK course from the hand-written sources in content/hsk{N}/.

Usage (from the project root):
    python -I -X utf8 tools/build_course.py              HSK 1 (default)
    python -I -X utf8 tools/build_course.py --level 2    HSK 2 (levels 1-6; 7 = band 7-9)

Reads:
    content/hsk{N}/words.tsv                the new words of the level: pinyin, Italian and English meaning
    content/hsk{N}/course.txt               units, lessons, grammar points and syllabus tasks
    content/hsk{N}/grammar.json             the grammar points with explanations and examples
    content/hsk{N}/examples.tsv             hand-written example sentences (optional)
    content/hsk{1..N-1}/words.tsv           words of the lower levels: already known, usable in sentences
    data/processed/sentences_cmn_it_en.json Tatoeba sentences (from tools/prepare_data.py)
    data/hsk2025/words.csv, README.md       2025 syllabus: parts of speech and the official counts
Writes:
    content/hsk{N}/course.json              the complete course, for any client
    content/hsk{N}/REPORT.md                coverage checks and statistics
    app/data/course.js                      level 1: the course as window.MO_COURSE for the web app
    app/data/course-hsk{N}.js               level N > 1: the course as window.MO_COURSES[N]

The build stops with an error if a word or a grammar point is missing, duplicated or unknown.
"""
import csv
import json
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def parse_level(argv):
    if len(argv) == 1:
        return 1
    if len(argv) == 3 and argv[1] == "--level" and argv[2].isdigit() and 1 <= int(argv[2]) <= 7:
        return int(argv[2])
    sys.exit("Usage: python -I -X utf8 tools/build_course.py [--level N]   (N = 1-6, 7 = band 7-9)")


LEVEL = parse_level(sys.argv)
LEVEL_NAME = "7-9" if LEVEL == 7 else str(LEVEL)
SRC = ROOT / "content" / f"hsk{LEVEL}"
SENTENCES = ROOT / "data" / "processed" / "sentences_cmn_it_en.json"
SYLLABUS_DIR = ROOT / "data" / "hsk2025"
OUT_JSON = SRC / "course.json"
OUT_REPORT = SRC / "REPORT.md"
OUT_JS = ROOT / "app" / "data" / ("course.js" if LEVEL == 1 else f"course-hsk{LEVEL}.js")

SENTENCES_PER_LESSON = 8
MIN_LEN, MAX_LEN = 3, 16          # sentence length in Chinese characters, punctuation excluded
PUNCT = {"，": ",", "。": ".", "？": "?", "！": "!", "、": ",", "：": ":", "；": ";", "“": "\"", "”": "\"",
         "‘": "'", "’": "'", "（": "(", "）": ")", "…": "…", "—": "—", "·": "·",
         ",": ",", ".": ".", "?": "?", "!": "!", ":": ":", ";": ";"}
OPENING = {"\"", "(", "'"}
NUMBER_WORDS = set("零一二三四五六七八九十百千两")

errors, warnings = [], []


def is_cjk(ch):
    return "CJK UNIFIED IDEOGRAPH" in unicodedata.name(ch, "")


# ---------------------------------------------------------------- words.tsv
words, word_order = {}, []
for n, line in enumerate((SRC / "words.tsv").read_text(encoding="utf-8").splitlines()[1:], start=2):
    if not line.strip():
        continue
    cols = line.split("\t")
    if len(cols) != 4:
        errors.append(f"words.tsv line {n}: expected 4 tab-separated columns, found {len(cols)}")
        continue
    hanzi, pinyin, it, en = (c.strip() for c in cols)
    if hanzi in words:
        errors.append(f"words.tsv line {n}: duplicate word {hanzi}")
    words[hanzi] = {"pinyin": pinyin, "it": it, "en": en}
    word_order.append(hanzi)

# words of the lower levels: already known, usable in sentences and examples
known = {}
for lower in range(1, LEVEL):
    for line in (ROOT / "content" / f"hsk{lower}" / "words.tsv").read_text(encoding="utf-8").splitlines()[1:]:
        cols = line.split("\t")
        if len(cols) == 4:
            known[cols[0].strip()] = {"pinyin": cols[1].strip(), "it": cols[2].strip(), "en": cols[3].strip()}
for w in words:
    if w in known:
        errors.append(f"words.tsv: {w} is already a word of a lower level")
vocab = {**known, **words}     # everything a sentence of this level may use

# ---------------------------------------------------------------- grammar.json
grammar_list = json.loads((SRC / "grammar.json").read_text(encoding="utf-8"))
grammar = {}
for g in grammar_list:
    if g["id"] in grammar:
        errors.append(f"grammar.json: duplicate id {g['id']}")
    grammar[g["id"]] = g

# ---------------------------------------------------------------- course.txt
units, unit, lesson = [], None, None
for n, raw in enumerate((SRC / "course.txt").read_text(encoding="utf-8").splitlines(), start=1):
    line = raw.strip()
    if not line or line.startswith("#"):
        continue
    key, _, rest = line.partition(":")
    key, rest = key.strip(), rest.strip()
    parts = [p.strip() for p in rest.split("|")]
    if key == "unit":
        if len(parts) != 5:
            errors.append(f"course.txt line {n}: a unit needs 5 fields")
            continue
        unit = {"id": parts[0], "icon": parts[1], "title": {"it": parts[2], "en": parts[3]},
                "tasks": [int(t) for t in re.findall(r"\d+", parts[4])], "goal": None, "lessons": []}
        units.append(unit)
    elif key == "goal" and unit:
        unit["goal"] = {"it": parts[0], "en": parts[1]}
    elif key == "lesson" and unit:
        lesson = {"id": f"{unit['id']}-l{len(unit['lessons']) + 1}", "title": {"it": parts[0], "en": parts[1]},
                  "grammar": re.findall(r"G\d+", parts[2] if len(parts) > 2 else ""), "words": []}
        unit["lessons"].append(lesson)
    elif key == "words" and lesson:
        lesson["words"] = rest.split()
    else:
        errors.append(f"course.txt line {n}: cannot read '{line[:40]}'")

lessons = [l for u in units for l in u["lessons"]]
lesson_index = {}           # word -> position of its lesson in the whole course
lesson_of = {}              # word -> lesson id
for i, l in enumerate(lessons):
    for w in l["words"]:
        if w not in words:
            errors.append(f"course.txt: {l['id']} uses {w}, which is not in words.tsv")
        if w in lesson_of:
            errors.append(f"course.txt: {w} appears in {lesson_of[w]} and {l['id']}")
        lesson_of[w], lesson_index[w] = l["id"], i
for w in word_order:
    if w not in lesson_of:
        errors.append(f"course.txt: {w} is never taught")
used_grammar = Counter(g for l in lessons for g in l["grammar"])
for g, c in used_grammar.items():
    if g not in grammar:
        errors.append(f"course.txt: unknown grammar point {g}")
    elif c > 1:
        errors.append(f"course.txt: grammar point {g} is used {c} times")
for g in grammar:
    if g not in used_grammar:
        errors.append(f"course.txt: grammar point {g} is never taught")
for u in units:
    if not u["goal"]:
        errors.append(f"course.txt: unit {u['id']} has no goal line")

if errors:
    print("Build failed:\n  " + "\n  ".join(errors))
    sys.exit(1)

# ---------------------------------------------------------------- tokenizer and pinyin
MAXLEN = max(len(w) for w in vocab)


def tokenize(s):
    """Greedy longest-match segmentation over the course vocabulary."""
    out, i = [], 0
    while i < len(s):
        ch = s[i]
        if is_cjk(ch):
            for size in range(min(MAXLEN, len(s) - i), 0, -1):
                if s[i:i + size] in vocab:
                    out.append(s[i:i + size])
                    i += size
                    break
            else:
                out.append(ch)
                i += 1
        elif ch.isdigit():
            j = i + 1
            while j < len(s) and s[j].isdigit():
                j += 1
            out.append(s[i:j])
            i = j
        else:
            out.append(ch)
            i += 1
    return [t for t in out if t.strip()]


TONE_MARKS = {c: t + 1 for v in ("āáǎà", "ēéěè", "īíǐì", "ōóǒò", "ūúǔù", "ǖǘǚǜ") for t, c in enumerate(v)}


def first_tone(word):
    syllable = re.split(r"[ |]", vocab[word]["pinyin"])[0]
    return next((TONE_MARKS[c] for c in syllable.lower() if c in TONE_MARKS), 0)


# parts of speech from the 2025 syllabus, used to read characters with several readings in context
POS = {}
if (SYLLABUS_DIR / "words.csv").exists():
    with open(SYLLABUS_DIR / "words.csv", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            POS.setdefault(re.sub(r"\d", "", row["词语"]), set()).update(re.findall(r"[\u4e00-\u9fff]", row["词性"]))
MODALS = {"要", "会", "能", "可以", "想", "应该", "得"}


def is_pos(tok, tag):
    return tok is not None and tag in POS.get(tok, ())


def ambiguous_reading(tokens, k):
    """True when a word with several readings (得 地 着 长) cannot be read safely in this context.
    Such Tatoeba sentences are skipped. Hand-written sentences carry their own pinyin."""
    tok = tokens[k]
    if tok not in vocab:
        return False
    prev = tokens[k - 1] if k > 0 else None
    nxt = tokens[k + 1] if k + 1 < len(tokens) else None
    if tok == "得":                       # de after a verb or adjective; děi / dé otherwise
        return not (is_pos(prev, "动") or is_pos(prev, "形"))
    if tok == "地":                       # de after an adjective or adverb; dì (ground) otherwise
        return not (is_pos(prev, "形") or is_pos(prev, "副"))
    if tok == "着":                       # zhe after a verb; zháo in 睡着
        return prev == "睡" or not is_pos(prev, "动")
    if tok == "长":                       # cháng (long); zhǎng (to grow) in 长大, 长得, 长高
        return nxt in ("大", "得", "高")
    if tok == "过":                       # 过头, 过分: other words, not the verb or the particle
        return nxt in ("头", "分")
    if tok == "打":                       # dá (dozen) after a number
        return prev in NUMBER_WORDS or prev == "几"
    if tok == "笑":                       # 玩笑 (joke) is not 玩 + 笑
        return prev == "玩"
    # 只 is zhī (measure word) only after
    # a number or a demonstrative; otherwise it is zhǐ (only), which the word list does not have.
    if tok == "只":
        return not (prev in NUMBER_WORDS or prev in ("这", "那", "哪", "几", "每"))
    if tok == "还":        # huán (to give back) before 给, 书, 钱; hái otherwise
        return nxt in ("给", "书", "钱", "你", "我", "他", "她")
    if tok == "种":                       # zhǒng (kind) after a number or a demonstrative; zhòng (to plant) otherwise
        return not (prev in NUMBER_WORDS or prev in ("这", "那", "哪", "几", "每", "各"))
    if tok == "干":                       # gàn (to do); gān (dry) after an adverb of degree
        return prev in ("很", "太", "不", "非常", "真", "比较", "挺")
    return False


def word_pinyin(tokens, k):
    """Dictionary pinyin of a token, with the readings that depend on the context."""
    tok = tokens[k]
    prev = tokens[k - 1] if k > 0 else None
    if tok == "过" and is_pos(prev, "动") and prev not in MODALS:
        return "guo"                     # experience particle after a verb; guò (to pass) otherwise
    if True:                             # apostrophe before a syllable starting with a, o, e: kě'ài, nǚ'ér
        return re.sub(r"\|(?=[aoeāáǎàōóǒòēéěè])", "'", vocab[tok]["pinyin"]).replace("|", "")
    return vocab[tok]["pinyin"].replace("|", "")


def sentence_pinyin(tokens):
    """Pinyin for a sentence, applying the tone changes of 一 and 不."""
    parts = []
    for k, tok in enumerate(tokens):
        if tok in vocab:
            p = word_pinyin(tokens, k)
            nxt = tokens[k + 1] if k + 1 < len(tokens) and tokens[k + 1] in vocab else None
            prev = tokens[k - 1] if k > 0 else None
            if tok == "不" and nxt and first_tone(nxt) == 4:
                p = "bú"
            elif tok == "一":
                if prev == "第" or prev in NUMBER_WORDS or not nxt or nxt in NUMBER_WORDS - {"百", "千"}:
                    p = "yī"
                else:
                    p = "yí" if first_tone(nxt) in (4, 0) else "yì"
            parts.append(("w", p))
        elif tok in PUNCT:
            parts.append(("p", PUNCT[tok]))
        else:
            parts.append(("w", tok))
    out = ""
    for kind, value in parts:
        if kind == "p" and value not in OPENING:
            out += value
        elif kind == "p":
            out += (" " if out else "") + value
        else:
            out += ("" if not out or out[-1] in OPENING else " ") + value
    # capital letter at the start and after . ? !
    chars, cap = list(out), True
    for i, c in enumerate(chars):
        if cap and c.isalpha():
            chars[i], cap = c.upper(), False
        elif c in ".?!":
            cap = True
    return "".join(chars)


def usable(tokens):
    """All Chinese tokens are course words and nothing is in Latin script."""
    for t in tokens:
        if t in vocab or t in PUNCT or t.isdigit():
            continue
        return False
    return True


# ---------------------------------------------------------------- sentences
raw_sentences = json.loads(SENTENCES.read_text(encoding="utf-8"))
candidates = {l["id"]: [] for l in lessons}
seen_zh = set()
for lower in range(1, LEVEL):   # a sentence already used by a lower level stays there (ids are shared in the app)
    lower_course = ROOT / "content" / f"hsk{lower}" / "course.json"
    if lower_course.exists():
        seen_zh |= {s["zh"] for s in json.loads(lower_course.read_text(encoding="utf-8"))["sentences"].values()}
for s in raw_sentences:
    zh = s["zh"].strip()
    if zh in seen_zh or not (s["it"] and s["en"]):
        continue
    hanzi_len = sum(1 for c in zh if is_cjk(c))
    if not MIN_LEN <= hanzi_len <= MAX_LEN:
        continue
    tokens = tokenize(zh)
    if not usable(tokens) or any(ambiguous_reading(tokens, k) for k in range(len(tokens))):
        continue
    level_words = [t for t in tokens if t in words]
    if not level_words:
        continue
    seen_zh.add(zh)
    at = max(lesson_index[t] for t in level_words)
    candidates[lessons[at]["id"]].append({
        "id": f"t{s['id']}", "zh": zh, "py": sentence_pinyin(tokens), "tok": tokens,
        "it": s["it"][0]["text"], "en": s["en"][0]["text"],
        "src": {"tatoeba": s["id"], "it": s["it"][0]["id"], "en": s["en"][0]["id"]},
        "lesson": lessons[at]["id"],
    })

sentences, lesson_sentences = {}, {}
for l in lessons:
    pool = sorted(candidates[l["id"]], key=lambda s: (abs(len(s["zh"]) - 8), s["src"]["tatoeba"]))
    chosen, covered = [], set()
    # first pass: one sentence per new word, as long as possible; then fill up
    for s in pool:
        new = {t for t in s["tok"] if t in l["words"]} - covered
        if new and len(chosen) < SENTENCES_PER_LESSON:
            chosen.append(s)
            covered |= new
    for s in pool:
        if len(chosen) >= SENTENCES_PER_LESSON:
            break
        if s not in chosen:
            chosen.append(s)
    for s in chosen:
        sentences[s["id"]] = s
    lesson_sentences[l["id"]] = [s["id"] for s in chosen]

# grammar examples become sentences too (authored, always bilingual)
for gid, g in grammar.items():
    ex = g["example"]
    tokens = tokenize(ex["zh"])
    outside = sorted({t for t in tokens if is_cjk(t[0]) and t not in vocab})
    if outside:
        scope = "HSK 1" if LEVEL == 1 else f"HSK 1-{LEVEL_NAME}"
        warnings.append(f"{gid} example uses words outside {scope}: {' '.join(outside)}")
    sentences[f"g{gid}"] = {"id": f"g{gid}", "zh": ex["zh"], "py": ex["pinyin"], "tok": tokens,
                            "it": ex["it"], "en": ex["en"], "src": {"grammar": gid}, "lesson": None}
lesson_pos = {l["id"]: i for i, l in enumerate(lessons)}
for l in lessons:
    for gid in l["grammar"]:
        s = sentences[f"g{gid}"]
        s["lesson"] = l["id"]
        later = [t for t in s["tok"] if t in words and lesson_pos[lesson_of[t]] > lesson_pos[l["id"]]]
        if later:
            errors.append(f"grammar.json: {gid} example ({l['id']}) uses words taught later: "
                          + ", ".join(f"{t} ({lesson_of[t]})" for t in later))

# hand-written example sentences (content/hsk{N}/examples.tsv): checked, then preferred over Tatoeba
examples, authored_by_lesson = {}, {l["id"]: [] for l in lessons}
EXAMPLES = SRC / "examples.tsv"
if EXAMPLES.exists():
    for n, line in enumerate(EXAMPLES.read_text(encoding="utf-8").splitlines()[1:], start=2):
        if not line.strip():
            continue
        cols = [c.strip() for c in line.split("\t")]
        if len(cols) != 5:
            errors.append(f"examples.tsv line {n}: expected 5 columns, found {len(cols)}")
            continue
        w, zh, py, it, en = cols
        tokens = tokenize(zh)
        if w not in words:
            errors.append(f"examples.tsv line {n}: {w} is not a course word")
            continue
        if w not in tokens:
            errors.append(f"examples.tsv line {n}: the sentence does not contain {w} as a word ({' '.join(tokens)})")
        if not usable(tokens):
            bad = [t for t in tokens if t not in vocab and t not in PUNCT and not t.isdigit()]
            errors.append(f"examples.tsv line {n}: words outside the course: {' '.join(bad)}")
            continue
        # a sentence that needs words taught later is practised in the lesson of its latest word;
        # the word card still shows it as a preview (with pinyin and translation)
        latest = max((t for t in tokens if t in words), key=lambda t: lesson_index[t])
        lid = lesson_of[w] if lesson_index[latest] <= lesson_index[w] else lesson_of[latest]
        if lid != lesson_of[w]:
            warnings.append(f"examples.tsv line {n}: the example for {w} ({lesson_of[w]}) is practised in {lid}")
        sid = f"a{n - 1}" if LEVEL == 1 else f"a{LEVEL}-{n - 1}"   # unique across levels
        sentences[sid] = {"id": sid, "zh": zh, "py": py, "tok": tokens, "it": it, "en": en,
                          "src": {"authored": True}, "lesson": lid}
        examples.setdefault(w, sid)
        authored_by_lesson[lid].append(sid)
    if errors:
        print("Build failed:\n  " + "\n  ".join(errors))
        sys.exit(1)
for l in lessons:   # authored sentences first, then Tatoeba
    lesson_sentences[l["id"]] = authored_by_lesson[l["id"]] + lesson_sentences[l["id"]]
    if len(lesson_sentences[l["id"]]) < 3:
        warnings.append(f"{l['id']} has only {len(lesson_sentences[l['id']])} sentences")

# example sentence for the other words: the shortest one taught in their own lesson
for w in word_order:
    if w in examples:
        continue
    lid = lesson_of[w]
    pool = [s for s in candidates[lid] if w in s["tok"]]
    pool += [sentences[f"g{g}"] for l in lessons if l["id"] == lid for g in l["grammar"]
             if w in sentences[f"g{g}"]["tok"] and usable(sentences[f"g{g}"]["tok"])]
    if pool:
        best = min(pool, key=lambda s: (len(s["zh"]), s["id"]))
        sentences[best["id"]] = best
        examples[w] = best["id"]
missing_examples = [w for w in word_order if w not in examples]

# ---------------------------------------------------------------- characters
seen_chars, char_lesson = {ch for w in known for ch in w if is_cjk(ch)}, {}
for l in lessons:
    new = []
    for w in l["words"]:
        for ch in w:
            if is_cjk(ch) and ch not in seen_chars:
                seen_chars.add(ch)
                new.append(ch)
                char_lesson[ch] = l["id"]
    l["chars"] = new

# ---------------------------------------------------------------- output
def syllabus_counts():
    """Official counts of the level (words, characters, grammar points) from the dataset README table."""
    readme = SYLLABUS_DIR / "README.md"
    if readme.exists():
        for m in re.finditer(r"<td>([\d–-]+)</td><td>(\d+)</td><td>\d+</td><td>(\d+)</td><td>\d+</td>"
                             r"<td>\d+</td><td>\d+</td><td>(\d+)</td>", readme.read_text(encoding="utf-8")):
            if m.group(1).replace("–", "-") == LEVEL_NAME:
                return int(m.group(2)), int(m.group(3)), int(m.group(4))
    return len(word_order), len({ch for w in word_order for ch in w if is_cjk(ch)}), len(grammar)


n_words, n_chars, n_grammar = syllabus_counts()
course = {
    "level": f"HSK {LEVEL_NAME}",
    "syllabus": f"HSK 考试大纲 (2025): {n_words} words, {n_chars} characters, {n_grammar} grammar points",
    "units": [{
        "id": u["id"], "icon": u["icon"], "title": u["title"], "goal": u["goal"], "tasks": u["tasks"],
        "lessons": [{"id": l["id"], "title": l["title"], "words": l["words"], "grammar": l["grammar"],
                     "chars": l["chars"], "sentences": lesson_sentences[l["id"]]} for l in u["lessons"]],
    } for u in units],
    "words": {w: {"p": words[w]["pinyin"], "it": words[w]["it"], "en": words[w]["en"],
                  "lesson": lesson_of[w], "ex": examples.get(w)} for w in word_order},
    "grammar": {gid: {"ref": g["ref"], "zh": g["label_zh"], "title": g["title"],
                      "explanation": g["explanation"], "ex": f"g{gid}"} for gid, g in grammar.items()},
    "sentences": sentences,
    "chars": char_lesson,
}
OUT_JSON.write_text(json.dumps(course, ensure_ascii=False, indent=1), encoding="utf-8")
OUT_JS.parent.mkdir(parents=True, exist_ok=True)
assign = ("window.MO_COURSE = " if LEVEL == 1 else
          f"window.MO_COURSES = window.MO_COURSES || {{}};\nwindow.MO_COURSES[{LEVEL}] = ")
OUT_JS.write_text(f"/* Generated by tools/build_course.py from content/hsk{LEVEL}/. Do not edit by hand.\n"
                  "   Sentences: Tatoeba (https://tatoeba.org), CC BY 2.0 FR. */\n"
                  + assign + json.dumps(course, ensure_ascii=False, separators=(",", ":")) + ";\n",
                  encoding="utf-8")

# ---------------------------------------------------------------- report
tatoeba_count = sum(1 for v in lesson_sentences.values() for sid in v if sid.startswith("t"))
authored_count = sum(1 for v in lesson_sentences.values() for sid in v if sid.startswith("a"))
lines = [
    f"# HSK {LEVEL_NAME} course: build report",
    "",
    "Generated by `tools/build_course.py`. Do not edit by hand.",
    "",
    "## Totals",
    "",
    f"- Units: {len(units)}, lessons: {len(lessons)}",
    f"- Words: {len(word_order)} (all taught exactly once)",
    f"- Grammar points: {len(grammar)} (all taught exactly once)",
    f"- Characters: {len(char_lesson)}",
    f"- Sentences in lessons: {authored_count} hand-written + {tatoeba_count} from Tatoeba, all in Italian and English",
    f"- Words with an example sentence: {len(examples)} / {len(word_order)}",
    (f"- Syllabus tasks covered: {len({t for u in units for t in u['tasks']})} / 59" if LEVEL == 1 else
     f"- Known words from lower levels: {len(known)}"),
    "",
    "## Units",
    "",
    "| Unit | Title | Lessons | Words | New characters | Grammar | Sentences |",
    "|---|---|---|---|---|---|---|",
]
for u in units:
    ls = u["lessons"]
    lines.append(f"| {u['id']} {u['icon']} | {u['title']['en']} | {len(ls)} | {sum(len(l['words']) for l in ls)} | "
                 f"{sum(len(l['chars']) for l in ls)} | {sum(len(l['grammar']) for l in ls)} | "
                 f"{sum(len(lesson_sentences[l['id']]) for l in ls)} |")
lines += ["", "## Lessons", "", "| Lesson | Title | Words | Grammar | Sentences |", "|---|---|---|---|---|"]
for l in lessons:
    lines.append(f"| {l['id']} | {l['title']['en']} | {' '.join(l['words'])} | {' '.join(l['grammar']) or '-'} | "
                 f"{len(lesson_sentences[l['id']])} |")
uncovered_tasks = sorted(set(range(1, 60)) - {t for u in units for t in u["tasks"]}) if LEVEL == 1 else []
lines += ["", "## Warnings", ""]
lines += [f"- {w}" for w in warnings] or ["- none"]
lines += [f"- Words without an example sentence ({len(missing_examples)}): {' '.join(missing_examples)}"] if missing_examples else []
lines += [f"- Syllabus tasks not linked to a unit: {', '.join(map(str, uncovered_tasks))}"] if uncovered_tasks else []
lines += ["", "Tatoeba sentences are written by volunteers: review them before publishing.", ""]
OUT_REPORT.write_text("\n".join(lines), encoding="utf-8")

print(f"OK: {len(units)} units, {len(lessons)} lessons, {len(word_order)} words, {len(grammar)} grammar points, "
      f"{len(char_lesson)} characters, {authored_count} hand-written + {tatoeba_count} Tatoeba sentences, "
      f"{len(examples)} word examples")
print(f"{len(warnings)} warnings, {len(missing_examples)} words without example -> see {OUT_REPORT.relative_to(ROOT)}")
