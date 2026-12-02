# 6 · The HSK 2 course

The HSK 2 course follows the same formats, rules and build as HSK 1 ([05-hsk1-course.md](05-hsk1-course.md)). This page lists only what is specific to HSK 2 and to levels above 1.

## Source of the word and grammar lists

The 2025 exam syllabus (《HSK 考试大纲》, released 2025-11, in force from 2026-07), from the CSV files of https://github.com/ofou/HSK3.0 (MIT licence, a mirror of the official query system at https://www.chinesetest.cn/syllabus), saved in `data/hsk2025/` (see [data/README.md](../data/README.md)).

- **Words:** the rows of `words.csv` whose level starts with `二级`: **200 entries**.
- **Grammar:** the rows of `grammar.csv` with level `二级`: **78 points**, syllabus numbers 71-148. The ids continue the HSK 1 numbering and equal the syllabus number: `G71` … `G148`.
- Every word's pinyin was checked against the official list (`hsk2.test.js` also checks that every official entry is in the course).

### Homographs: 200 entries, 197 words

The syllabus separates the senses of a word with a digit (`点1`, `点2`). A course word is identified by its characters, so:

| Entry | Decision |
|---|---|
| 点2 (diǎn, to order food) | Already taught in HSK 1 as 点 (o'clock); not a new HSK 2 word |
| 花1 (to spend) + 花2 (flower) | One word: 花 huā "flower; to spend" |
| 过 guò (to pass) + 过 guo (experience particle) | One word: 过 guò; the meaning explains the particle reading. Sentence pinyin reads 过 as *guo* after a verb (see below) |

## Course structure

12 units (`u12`-`u23`, continuing the HSK 1 numbering), 39 lessons, 197 words, 123 new characters, 78 grammar points, 86 hand-written + 151 Tatoeba sentences, 197/197 word examples. The full table is in `content/hsk2/REPORT.md`, regenerated at every build.

| Unit | Topic |
|---|---|
| u12 爷 | People and family |
| u13 路 | Where is it? (directions, places) |
| u14 站 | Transport and travel |
| u15 出 | Coming and going (directional complements) |
| u16 周 | Time goes by |
| u17 球 | Sport and hobbies |
| u18 色 | Colours and shopping (comparisons) |
| u19 鱼 | Eating out (choice questions) |
| u20 考 | School and exams |
| u21 药 | Health and weather |
| u22 床 | Home and the internet (着, 地) |
| u23 因 | Why? (because, although, so) |

The `tasks:` field of the units is empty: the task list of the 2025 syllabus (`任务.csv`) has not been downloaded yet.

## Build changes for levels above 1

`python -I -X utf8 tools/build_course.py --level 2` (levels 1-6, and 7 for the band 7-9):

- **Known words.** The `words.tsv` of all lower levels count as already taught: sentences and examples may use them anywhere. The `words` object of `course-hsk2.js` contains only HSK 2 words.
- **Outputs.** `content/hsk2/course.json`, `content/hsk2/REPORT.md`, `app/data/course-hsk2.js` (`window.MO_COURSES[2]`). HSK 1 still writes `app/data/course.js` (`window.MO_COURSE`), byte-identical to before.
- **Unique ids.** Hand-written sentences are `a2-<n>`; Tatoeba sentences already used by a lower level are not reused (the app merges the sentences of all loaded levels).
- **Readings that depend on the context.** Tatoeba sentences get generated pinyin, so the build uses the parts of speech of the syllabus to read 过 as *guo* after a verb (otherwise *guò*). It skips sentences where 得, 地, 着, 长, 打, 只 or 玩笑 cannot be read safely (for example 只 "only", 长大, 我得走了).
- **Counts.** The `syllabus` string comes from the official table in `data/hsk2025/README.md`.

## App integration

- The level is chosen with the **HSK chip on Home** or the **level row in Profile**. `data/course-hsk{N}.js` is loaded on demand and cached by the service worker for offline use.
- The path shows one level at a time; HSK 2 has no tones node and its final test is `hsk2-final`. HSK 1 keeps its node ids, so saved progress is unchanged.
- The dictionary and the spaced-repetition review include the words of every level opened so far.
- `READY` in `app/app.js` lists the levels with a built course file.

## Tests

`tests/hsk2.test.js`: every HSK 2 word taught exactly once and not in HSK 1, the list matches the syllabus, every word with an example, the 78 grammar points taught once, no sentence using an HSK 2 word before its lesson, and unit, lesson, sentence and path ids that never clash with HSK 1.
