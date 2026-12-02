"""Word split and sentence pinyin shared by the authoring tools (author_examples.py, build_dialogues.py).

Same rules as tools/build_course.py: greedy longest match on the course words, 一 / 不 tone changes,
过 guo after a verb, apostrophes before a syllable that starts with a vowel."""
import csv
import re
import unicodedata

PUNCT = {"，": ",", "。": ".", "？": "?", "！": "!", "、": ",", "：": ":", "；": ";", "“": "\"", "”": "\""}
NUM = set("零一二三四五六七八九十百千两")
TONES = {c: t + 1 for v in ("āáǎà", "ēéěè", "īíǐì", "ōóǒò", "ūúǔù", "ǖǘǚǜ") for t, c in enumerate(v)}
VERBS_NOT_GUO = {"要", "会", "能", "可以", "想", "应该", "得"}


def cjk(ch):
    return "CJK UNIFIED IDEOGRAPH" in unicodedata.name(ch, "")


def load_vocab(root, level):
    """{word: pinyin} of HSK 1 … level, pinyin with "|" between syllables."""
    vocab = {}
    for lv in range(1, level + 1):
        for line in (root / f"content/hsk{lv}/words.tsv").read_text(encoding="utf-8").splitlines()[1:]:
            c = line.split("\t")
            vocab[c[0]] = c[1]
    return vocab


def load_verbs(root):
    verbs = set()
    for r in csv.DictReader(open(root / "data/hsk2025/words.csv", encoding="utf-8")):
        if "动" in r["词性"]:
            verbs.add(re.sub(r"\d", "", r["词语"]))
    return verbs


def tokenize(s, vocab, maxlen=None):
    maxlen = maxlen or max(map(len, vocab))
    out, i = [], 0
    while i < len(s):
        if cjk(s[i]):
            for size in range(min(maxlen, len(s) - i), 0, -1):
                if s[i:i + size] in vocab:
                    out.append(s[i:i + size]); i += size; break
            else:
                out.append(s[i]); i += 1
        elif s[i].isdigit():
            j = i
            while j < len(s) and s[j].isdigit():
                j += 1
            out.append(s[i:j]); i = j
        else:
            out.append(s[i]); i += 1
    return [t for t in out if t.strip()]


def first_tone(vocab, w):
    syl = re.split(r"[ |]", vocab[w])[0]
    return next((TONES[c] for c in syl.lower() if c in TONES), 0)


def token_pinyin(tokens, k, vocab, verbs):
    """Pinyin of the course word tokens[k] in its sentence, syllables joined by "|"."""
    t = tokens[k]
    p = vocab[t]
    nxt = tokens[k + 1] if k + 1 < len(tokens) and tokens[k + 1] in vocab else None
    prev = tokens[k - 1] if k else None
    if t == "过" and prev in verbs and prev not in VERBS_NOT_GUO:
        p = "guo"
    if t == "不" and nxt and first_tone(vocab, nxt) == 4:
        p = "bú"
    elif t == "一":
        if prev == "第" or prev in NUM or not nxt or nxt in NUM - {"百", "千"}:
            p = "yī"
        else:
            p = "yí" if first_tone(vocab, nxt) in (4, 0) else "yì"
    return p


def pinyin(tokens, vocab, verbs):
    parts = []
    for k, t in enumerate(tokens):
        if t in vocab:
            p = re.sub(r"\|(?=[aoeāáǎàōóǒòēéěè])", "'", token_pinyin(tokens, k, vocab, verbs)).replace("|", "")
            parts.append(("w", p))
        elif t in PUNCT:
            parts.append(("p", PUNCT[t]))
        else:
            parts.append(("w", t))
    out = ""
    for kind, v in parts:
        if kind == "p" and v != "\"":
            out += v
        else:
            out += ("" if not out else " ") + v
    chars, cap = list(out), True
    for i, c in enumerate(chars):
        if cap and c.isalpha():
            chars[i], cap = c.upper(), False
        elif c in ".?!":
            cap = True
    return "".join(chars)
