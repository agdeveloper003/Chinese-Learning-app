"""Authoring helper: turn a draft of example sentences into an examples.tsv with generated pinyin.

Usage (from the project root):
    python -I -X utf8 tools/author_examples.py . <level> <draft.tsv> <output examples.tsv>

The draft has one line per sentence: word<TAB>zh<TAB>it<TAB>en. The pinyin is generated with the same word
split and rules as tools/build_course.py (一 / 不 tone changes, 过 guo after a verb, apostrophes). The script
reports words outside the course and sentences that need words taught after the example's word.
Check the result by eye: avoid characters whose reading depends on the meaning (地 dì, 只 zhǐ, 还 huán…)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from zh_text import PUNCT, load_verbs, pinyin, tokenize  # noqa: E402

ROOT, LEVEL, DRAFT, OUT = Path(sys.argv[1]), int(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4])
vocab, lesson_pos = {}, {}
pos = 0
for lv in range(1, LEVEL + 1):
    for line in (ROOT / f"content/hsk{lv}/words.tsv").read_text(encoding="utf-8").splitlines()[1:]:
        c = line.split("\t")
        vocab[c[0]] = c[1]
    if lv == LEVEL:
        n = 0
        for line in (ROOT / f"content/hsk{lv}/course.txt").read_text(encoding="utf-8").splitlines():
            if line.startswith("unit:"):
                unit = line.split("|")[0].split(":")[1].strip()
                n = 0
            if line.startswith("lesson:"):
                n += 1
                pos += 1
            if line.startswith("words:"):
                for w in line[6:].split():
                    lesson_pos[w] = (pos, f"{unit}-l{n}")
verbs = load_verbs(ROOT)

rows, problems = ["word\tzh\tpinyin\tit\ten"], 0
for n, line in enumerate(DRAFT.read_text(encoding="utf-8").splitlines(), 1):
    if not line.strip():
        continue
    c = line.split("\t")
    if len(c) != 4:
        print(f"line {n}: {len(c)} columns"); problems += 1; continue
    w, zh, it, en = c
    tok = tokenize(zh, vocab)
    bad = [t for t in tok if t not in vocab and t not in PUNCT and not t.isdigit()]
    if bad or w not in tok:
        print(f"line {n} {w}: {zh} -> {' '.join(tok)}  unknown: {bad}"); problems += 1; continue
    later = [t for t in tok if t in lesson_pos and lesson_pos[t][0] > lesson_pos[w][0]]
    if later:
        print(f"note line {n} {w} ({lesson_pos[w][1]}): later words {' '.join(f'{t}({lesson_pos[t][1]})' for t in later)}")
    rows.append(f"{w}\t{zh}\t{pinyin(tok, vocab, verbs)}\t{it}\t{en}")
dest = OUT
with open(dest, "w", encoding="utf-8", newline="\r\n") as f:
    f.write("\n".join(rows) + "\n")
print(len(rows) - 1, "examples ->", dest, "| problems:", problems)
