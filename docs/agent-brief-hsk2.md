# Brief for a coding agent: build the HSK 2 course content

You are working on **Mò**, a dependency-free web app for learning Mandarin Chinese (Italian or English interface). The HSK 1 course is finished. Your job is to **write the HSK 2 course content and make the build pipeline produce it**, following exactly the same formats and quality rules as HSK 1. Another engineer will integrate HSK 2 into the app UI afterwards: **do not modify anything in `app/` except the generated file named below.**

Work from the project root. The shell is Windows (PowerShell, or Git Bash). Python scripts that print Chinese must run with `python -I -X utf8`.

## 1. Read first (do not skip)

1. `README.md` – project layout and commands.
2. `docs/03-method-and-course.md` – teaching principles and data model.
3. `docs/05-hsk1-course.md` – how the HSK 1 course is written, built and validated. **HSK 2 must follow it exactly.**
4. The four HSK 1 source files in `content/hsk1/` – `words.tsv`, `course.txt`, `grammar.json`, `examples.tsv`. Use them as the style reference for every file you write.
5. `tools/build_course.py` – the build. Read all of it before changing it.
6. `content/hsk1/REPORT.md` – what a good build report looks like.

## 2. Hard rules

- **Language of the project:** code, comments, file names, docs in **English**. Italian appears only as localized content (`it` columns and fields).
- **Do not touch:** `app/` (except creating `app/data/course-hsk2.js`), `data/` (raw datasets), `content/hsk1/`, `tests/core.test.js` (you may add a new test file).
- **No downloads and no new dependencies without asking the user first.** If you need a file from the internet, stop and ask, naming the file, the source URL and its size.
- **Never invent the official word list.** The words must come from an official or clearly sourced list (section 3). If you cannot get it, stop and ask the user.
- **The HSK 1 build output must not change.** Before you edit `tools/build_course.py`, copy `app/data/course.js` and `content/hsk1/course.json` somewhere temporary. After your changes, run the HSK 1 build and confirm both files are byte-identical (`fc /b` in PowerShell or `cmp` in Bash).
- All text files: UTF-8 without BOM, line endings consistent with the HSK 1 files, TSV columns separated by a single tab.

## 3. The HSK 2 word list and grammar points

Target: **HSK 2 of the 2025 exam syllabus (《HSK 考试大纲》, 2025)**, the same syllabus used for HSK 1 (HSK 1 = 300 words, 246 characters, 70 grammar points). HSK 2 adds the *new* words of level 2. Words already in `content/hsk1/words.tsv` are **known** and must not be repeated.

Where to get it, in order of preference:
1. A file the user gives you with the official HSK 2 list of the 2025 syllabus.
2. The GitHub repository `ofou/HSK3.0` (CSV lists per level). **Ask the user before downloading**, then put the file under `data/hsk2025/` and record the source URL and the licence in `data/README.md`.
3. Fallback only if the user agrees: level 2 of the 2021 standard from `data/processed/hsk2021_words.json` (entries with `"hsk3": 2`, 750 words). State clearly in the report that this is the 2021 list, not the 2025 one.

Cross-check: every HSK 2 word's pinyin must match the official list. For characters with several readings, use the reading of the HSK list (e.g. 个 = gè, 还 = hái, 得 = de or děi depending on the word).

Grammar points: the HSK 2 grammar list of the same syllabus. Number them **continuing from HSK 1**: `G71`, `G72`, … so ids never clash. If you cannot obtain the official list, stop and ask.

## 4. Files to write in `content/hsk2/`

Same formats as `content/hsk1/`:

### `words.tsv`
Header `hanzi	pinyin	it	en`. One line per new HSK 2 word.
- Pinyin: tone marks, `|` between the syllables of a word (`péng|you`), neutral tone without a mark, `ü` written as `ü`, erhua as in HSK 1.
- `it` and `en`: short dictionary meanings, the most common sense for an HSK 2 learner, natural Italian (not a literal translation of the English). Follow the HSK 1 conventions for verbs and measure words.

### `course.txt`
Same syntax and comment header as HSK 1.
- **Unit ids continue the HSK 1 numbering: `u12`, `u13`, …** (HSK 1 uses `u1`–`u11`). Lesson ids are derived automatically (`u12-l1`, …).
- About 10-12 topic units, 3-5 lessons each, **4-10 new words per lesson**, 0-4 grammar points per lesson.
- Topics: follow the communicative tasks and topics of the HSK 2 syllabus; reference the task numbers on the `unit:` line (`tasks: …`).
- Order: frequent and concrete words first; a word that a grammar point's example needs comes in the same lesson or earlier.
- Every HSK 2 word exactly once, every HSK 2 grammar point exactly once.

### `grammar.json`
Same object shape as HSK 1: `id`, `ref` (the number in the syllabus list), `label_zh`, `title {it, en}`, `explanation {it, en}`, `example {zh, pinyin, it, en}`.
- Explanations: 1-3 sentences, written for a beginner, in both languages. Write them yourself; do not copy text from websites (licences).
- **The example may only use HSK 1 words plus HSK 2 words taught up to that lesson.** The build checks this.
- Personal names are allowed in grammar examples (they produce a warning), but keep them rare.

### `examples.tsv`
Header `word	zh	pinyin	it	en`. Hand-written example sentences.
- Write one for every word that ends up without an example after the first build (the report lists them), and for any word whose only Tatoeba example is poor.
- Only course words (HSK 1 + HSK 2), no names, natural everyday Chinese, 4-15 characters.
- Sentence pinyin: capital first letter, spaces between words, Chinese punctuation mirrored (`Nǐ jiào shénme míngzi?`), apply the tone changes of 一 and 不 (`yí gè`, `bú shì`), keep the dictionary tone of other syllables (no 3rd-tone sandhi marks).

## 5. Build changes (`tools/build_course.py`)

Make the script work for any level, keeping the HSK 1 output identical:

- Add an optional argument `--level N` (default `1`). Source folder `content/hsk{N}/`.
- **Known vocabulary:** for level N > 1, load the `words.tsv` of all lower levels. Those words count as already taught (as if in a lesson before the first one) for tokenizing, choosing Tatoeba sentences and validating examples.
- Outputs for level N > 1: `content/hsk{N}/course.json`, `content/hsk{N}/REPORT.md`, and `app/data/course-hsk{N}.js` containing `window.MO_COURSES = window.MO_COURSES || {}; window.MO_COURSES[N] = {...};`. For level 1 keep the current outputs (`app/data/course.js`, `window.MO_COURSE`) unchanged.
- The `syllabus` string and the counts in the report come from the data, not hard-coded "300 words".
- The `words` object of an HSK 2 course contains only HSK 2 words; lower-level words appear in sentence tokens only.
- Keep every existing check and error message. Update the usage docstring at the top of the file.

## 6. Validate

1. `python -I -X utf8 tools/build_course.py` → same output as before (byte-identical, see section 2).
2. `python -I -X utf8 tools/build_course.py --level 2` → no errors. Read every warning in `content/hsk2/REPORT.md` and fix what can be fixed (missing examples, lessons with fewer than 3 sentences).
3. Add `tests/hsk2.test.js` (Node built-in `node:test`, same style as `tests/core.test.js`): every HSK 2 word taught exactly once, none of them in HSK 1, every word with an example sentence, every grammar point taught once, no sentence uses an HSK 2 word before its lesson, all lesson ids unique and not clashing with HSK 1.
4. `node --test tests/` → everything passes.
5. Spot-check 20 random sentences in `content/hsk2/course.json`: natural Chinese, correct pinyin, faithful Italian and English translations.

## 7. Deliverables and final report

Files: `content/hsk2/{words.tsv, course.txt, grammar.json, examples.tsv, course.json, REPORT.md}`, `app/data/course-hsk2.js`, the updated `tools/build_course.py`, `tests/hsk2.test.js`, a short new `docs/06-hsk2-course.md` (source of the word list, counts, differences from HSK 1), and `data/README.md` updated if you added a dataset.

Finish with a report to the user containing:
- the source of the word list and of the grammar list (with URL), and whether it is the 2025 syllabus or a fallback;
- counts: units, lessons, words, characters, grammar points, hand-written and Tatoeba sentences, word examples;
- confirmation that the HSK 1 output is byte-identical and that all tests pass (paste the `node --test` summary);
- every build warning still open, and why;
- any doubt you could not resolve (ambiguous readings, words missing from the datasets, grammar points you were unsure how to place).

Do not report the work as done if a test fails or the HSK 1 output changed: say what is failing instead.
