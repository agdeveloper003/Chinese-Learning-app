"""Build the written dialogues of every level into app/data/dialogues.js.

Usage (from the project root):
    python -I -X utf8 tools/build_dialogues.py

Source: content/hsk{N}/dialogues.txt (N = 1-7, 7 = band 7-9), missing files are skipped. Format:

    dialogue: d1-01 | u1 | <title it> | <title en>
    scene: <scene it> | <scene en>
    A: 你好！ | Ciao! | Hello!                 a line of the partner
    B: 你好！ | Ciao! | Hello!                 a line the learner types
    B+: 您好！                                  another accepted answer for the B line above
    # comment

A line may end with "| py=<pinyin>" to replace the generated pinyin (for a character whose reading
depends on the meaning); add "| syl=<s1 s2 …>" too when the letters change.

Checks: every word belongs to HSK 1 … N, and B lines (and their alternatives) contain only course words,
so the app can match pinyin typed without tones letter by letter. Words taught after the dialogue's unit
are reported as warnings. The app shows a dialogue's level and unit; it does not lock it."""
import json
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from zh_text import PUNCT, cjk, load_verbs, pinyin, token_pinyin, tokenize  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "app" / "data" / "dialogues.js"
NUMERALS = set("零一二三四五六七八九十百千万亿两")


def letters(p):
    """plain lowercase letters of a pinyin syllable: tone marks removed, ü written u"""
    return re.sub(r"[^a-z]", "", unicodedata.normalize("NFD", p).lower())


def unit_order(level):
    """{word: unit index} and {unit id: unit index} of the levels up to `level`"""
    word_unit, units, k = {}, {}, 0
    for lv in range(1, level + 1):
        for line in (ROOT / f"content/hsk{lv}/course.txt").read_text(encoding="utf-8").splitlines():
            if line.startswith("unit:"):
                k += 1
                units[line.split("|")[0].split(":")[1].strip()] = k
            elif line.startswith("words:"):
                for w in line[6:].split():
                    word_unit[w] = k
    return word_unit, units


def char_syllables(tokens, vocab, verbs):
    """one plain syllable per character of the course-word tokens (punctuation skipped)"""
    chars, syl = [], []
    for k, t in enumerate(tokens):
        if t in PUNCT or not any(cjk(c) for c in t):
            continue
        if t not in vocab:
            raise ValueError(f"{t}: not a course word")
        s = re.split(r"[ |]", token_pinyin(tokens, k, vocab, verbs))
        if len(s) == len(t) - 1 and t.endswith("儿") and s[-1].endswith("r"):   # erhua: 哪儿 nǎr
            s = s[:-1] + [s[-1][:-1], "r"]
        if len(s) != len(t):
            raise ValueError(f"{t}: {len(t)} characters but pinyin {vocab[t]}")
        chars.extend(t)
        syl.extend(letters(x) for x in s)
    return "".join(chars), " ".join(syl)


def build_level(level, problems, warnings):
    src = ROOT / f"content/hsk{level}/dialogues.txt"
    if not src.exists():
        return []
    from zh_text import load_vocab
    vocab = load_vocab(ROOT, level)
    verbs = load_verbs(ROOT)
    word_unit, units = unit_order(level)
    out, cur = [], None

    def fail(n, msg):
        problems.append(f"{src.relative_to(ROOT)} line {n}: {msg}")

    def parse_line(n, text):
        fields = [f.strip() for f in text.split("|")]
        opts = {f.split("=", 1)[0]: f.split("=", 1)[1] for f in fields if re.match(r"^(py|syl)=", f)}
        fields = [f for f in fields if not re.match(r"^(py|syl)=", f)]
        zh = fields[0]
        tok = tokenize(zh, vocab)
        bad = [t for t in tok if t not in vocab and t not in PUNCT and not t.isdigit() and any(cjk(c) for c in t)]
        if bad:
            fail(n, f"{zh}: not course words {bad} (split: {' '.join(tok)})")
        later = sorted({t for t in tok if t in word_unit and cur and word_unit[t] > units.get(cur["unit"], 0)})
        if later:
            warnings.append(f"{cur['id']} line {n}: {zh} uses words taught after {cur['unit']}: {' '.join(later)}")
        return fields, opts, zh, join_numbers(tok)

    def join_numbers(tok):
        """十 九 -> 十九 (pinyin shíjiǔ): a run of numeral characters is written as one word"""
        out, k = [], 0
        while k < len(tok):
            j = k
            while j < len(tok) and tok[j] in NUMERALS:
                j += 1
            if j - k >= 2:
                run = "".join(tok[k:j])
                vocab.setdefault(run, "|".join(token_pinyin(tok, i, vocab, verbs) for i in range(k, j)))
                out.append(run); k = j
            else:
                out.append(tok[k]); k += 1
        return out

    def answer(n, zh, tok, opts):
        if any(c.isdigit() for c in zh):
            fail(n, f"{zh}: write numbers in characters in the learner's lines")
        try:
            chars, syl = char_syllables(tok, vocab, verbs)
        except ValueError as e:
            fail(n, str(e)); return None
        if "syl" in opts:
            syl = opts["syl"]
        if len(syl.split()) != len(chars):
            fail(n, f"{zh}: {len(chars)} characters, syllables '{syl}'"); return None
        return {"zh": zh, "py": opts.get("py") or pinyin(tok, vocab, verbs), "chars": chars, "syl": syl}

    for n, raw in enumerate(src.read_text(encoding="utf-8").splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        key, _, rest = line.partition(":")
        rest = rest.strip()
        if key == "dialogue":
            f = [x.strip() for x in rest.split("|")]
            if len(f) != 4:
                fail(n, "dialogue: id | unit | title it | title en"); continue
            if f[1] not in units:
                fail(n, f"unknown unit {f[1]}")
            cur = {"id": f[0], "level": level, "unit": f[1], "title": {"it": f[2], "en": f[3]}, "turns": []}
            out.append(cur)
        elif key == "scene" and cur:
            f = [x.strip() for x in rest.split("|")]
            cur["scene"] = {"it": f[0], "en": f[1]}
        elif key in ("A", "B") and cur:
            fields, opts, zh, tok = parse_line(n, rest)
            if len(fields) != 3:
                fail(n, "line: zh | it | en"); continue
            turn = {"who": key, "zh": zh, "py": opts.get("py") or pinyin(tok, vocab, verbs), "it": fields[1], "en": fields[2]}
            if key == "B":
                a = answer(n, zh, tok, opts)
                turn["answers"] = [a] if a else []
            cur["turns"].append(turn)
        elif key == "B+" and cur:
            if not cur["turns"] or cur["turns"][-1]["who"] != "B":
                fail(n, "B+ must follow a B line"); continue
            fields, opts, zh, tok = parse_line(n, rest)
            a = answer(n, zh, tok, opts)
            if a:
                cur["turns"][-1]["answers"].append(a)
        else:
            fail(n, f"unexpected line: {line[:40]}")
    for d in out:
        if "scene" not in d:
            problems.append(f"{d['id']}: no scene")
        if not any(t["who"] == "B" for t in d["turns"]):
            problems.append(f"{d['id']}: no line for the learner")
    return out


def main():
    problems, warnings, dialogues = [], [], []
    for level in range(1, 8):
        dialogues += build_level(level, problems, warnings)
    ids = [d["id"] for d in dialogues]
    dup = {i for i in ids if ids.count(i) > 1}
    if dup:
        problems.append(f"duplicate ids: {' '.join(sorted(dup))}")
    for w in warnings:
        print("warning:", w)
    if problems:
        print("\n".join(problems))
        sys.exit(f"{len(problems)} problems, nothing written")
    js = ("/* Generated by tools/build_dialogues.py from content/hsk{N}/dialogues.txt. Do not edit by hand. */\n"
          "window.MO_DIALOGUES = " + json.dumps(dialogues, ensure_ascii=False, separators=(",", ":")) + ";\n")
    OUT.write_text(js, encoding="utf-8")
    turns = sum(len(d["turns"]) for d in dialogues)
    print(f"OK: {len(dialogues)} dialogues, {turns} lines, {len(warnings)} warnings -> {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
