# 8 · The HSK 4 course

Same sources, formats, build and app integration as HSK 2 and 3 ([06-hsk2-course.md](06-hsk2-course.md), [07-hsk3-course.md](07-hsk3-course.md)). This page lists what is specific to HSK 4.

## Word and grammar lists

From the 2025 syllabus files in `data/hsk2025/` (https://github.com/ofou/HSK3.0, MIT):

- **Words:** rows whose level starts with `四级`: **1000 entries → 990 course words.** Seven entries share their characters with a word of HSK 1-3 (啊, 等 "and so on", 干 gàn, 两 liǎng "tael", 为 wéi, 着 zháo, 种 zhòng), and 空, 生, 重 are listed twice with two readings. The course teaches 空 kōng, 熟 shú and 重 zhòng "heavy" (重 chóng appears inside 重新).
- **Grammar:** rows with level `四级`: **95 points**, syllabus numbers 245-339 → ids `G245` … `G339`.
- **Pinyin:** official pinyin split into syllables by `tools/author_words.py`. New for HSK 4: interjection syllables (嗯 ǹg), alternatives such as `shú/shóu` (the first is taken) and an optional 4th column in the meanings draft to choose the reading to teach.

## Course structure

26 units (`u41`-`u66`), 132 lessons of 4-10 words, 990 words, 441 new characters, 95 grammar points, 781 hand-written + 278 Tatoeba sentences, 990/990 word examples. Full table in `content/hsk4/REPORT.md`.

| Unit | Topic |
|---|---|
| u41 家 | Family and generations |
| u42 性 | Character and looks |
| u43 心 | Feelings |
| u44 身 | Body and health |
| u45 味 | Food and flavours |
| u46 屋 | Home |
| u47 买 | Shopping |
| u48 工 | Work |
| u49 学 | Studying |
| u50 行 | Travelling |
| u51 天 | Nature and climate |
| u52 网 | Internet and media |
| u53 艺 | Arts, books and sport |
| u54 社 | Society |
| u55 想 | Opinions and ideas |
| u56 时 | Time |
| u57 数 | Quantities and measures |
| u58 生 | Everyday life |
| u59 友 | People and encounters |
| u60 动 | Actions |
| u61 物 | Describing things |
| u62 但 | But, however, even if (contrast and concession) |
| u63 并 | Linking ideas (addition, sequence) |
| u64 因 | Causes and conditions |
| u65 于 | Prepositions of written Chinese |
| u66 竟 | Adverbs (doubt, frequency, amount, degree) |

HSK 4 has many function words (conjunctions, prepositions, adverbs). The topic units come first; units u62-u66 group the function words, and most of the grammar points that need them are taught there, when their key words are known. A grammar point is always placed in or after the lesson of every word its example uses (the build checks this). Lessons with more than 10 words were split into parts "(1)", "(2)".

## Authoring notes

- Grammar explanations and examples were written from the syllabus examples (`例句` column of `grammar.csv`), simplified to the words already taught.
- The 2025 lists do not contain some everyday single characters as words (北京, 白, 红, 没 alone, 杯, 瓶, 度, 点儿…). Sentences avoid them, so that every token has a card and correct pinyin.
- Generated pinyin was checked by eye for characters with several readings. These hand corrections are applied after `author_examples.py`: 长 zhǎng in 长得 / 长大, 只 zhǐ "only", 地上 dìshang, 此地 dì, 三分之一 … yī, and in `grammar.json` 也得 děi, 拿不了 liǎo. Re-running the helper on the draft loses them, so re-apply them or edit `examples.tsv` directly.

## Tests

`tests/hsk4.test.js`: one `checkLevel(4, …)` call of the shared helper `tests/level-checks.js` (990 words, 1000 syllabus entries, G245-G339, first unit u41).
