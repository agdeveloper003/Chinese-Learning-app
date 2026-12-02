# 7 · The HSK 3 course

Same sources, formats, build and app integration as HSK 2 ([06-hsk2-course.md](06-hsk2-course.md)). This page lists what is specific to HSK 3.

## Word and grammar lists

From the 2025 syllabus files in `data/hsk2025/` (https://github.com/ofou/HSK3.0, MIT):

- **Words:** rows whose level starts with `三级`: **500 entries → 491 course words.** Nine entries share their characters with a word already taught in HSK 1 or 2, so they are not new cards: 得 dé and 得 děi (HSK 2 has 得 de), 地 dì (HSK 2 地 de), 过去 "the past" (HSK 2 过去 "to go over"), 还 huán (HSK 1 还 hái), 会 "meeting" (HSK 1 会 "can"), 站 "to stand" (HSK 2 站 "station"), 长 zhǎng (HSK 2 长 cháng), 只 zhǐ "only" (HSK 1 只 zhī). The word list cannot hold two cards with the same characters; see *Open questions* below.
- **Grammar:** rows with level `三级`: **96 points**, syllabus numbers 149-244 → ids `G149` … `G244`.
- **Pinyin:** taken from the official list and split into syllables by a script (`|` between syllables, as in HSK 1), then checked: the same splitter reproduces every HSK 1 and HSK 2 entry.

## Course structure

17 units (`u24`-`u40`), 63 lessons, 491 words, 284 new characters (exactly the 284 of the syllabus), 96 grammar points, 279 hand-written + 265 Tatoeba sentences, 491/491 word examples. Full table in `content/hsk3/REPORT.md`.

| Unit | Topic |
|---|---|
| u24 人 | People around me (relatives, colleagues, meeting people) |
| u25 脸 | Appearance (face and body, comparisons with 跟…一样) |
| u26 屋 | At home (moving house, 把 and 被, housework) |
| u27 饿 | Food and drink |
| u28 季 | Seasons and nature (越来越, 如果…就…) |
| u29 北 | The city (compass points, directions) |
| u30 车 | Travelling (vehicles, holidays, the passive) |
| u31 课 | At school (subjects, 不但…而且…, 只有…才…) |
| u32 办 | At work |
| u33 康 | Health |
| u34 网 | Technology and numbers |
| u35 衣 | Clothes |
| u36 节 | Festivals and sport |
| u37 心 | Feelings |
| u38 久 | Time (先…然后…, 以前 / 以后) |
| u39 想 | Thinking and deciding (opinions, modal verbs) |
| u40 变 | A changing world |

## Build changes made for HSK 3

- More context rules for Tatoeba sentence pinyin, from HSK 2 on: 还 huán before 给 / 书 / 钱 / a pronoun, 种 zhòng (to plant), 干 gān (dry) are skipped.
- Apostrophe between syllables that start with a, o, e (kě'ài, nǚ'ér) in generated sentence pinyin, from HSK 2 on (HSK 1 output is unchanged, see below).

## Tests

`tests/hsk3.test.js` runs the same checks as HSK 2 through the shared helper `tests/level-checks.js`: every word taught once and not in a lower level, the list matches the syllabus, examples for every word, the 96 grammar points taught once, no sentence using a word before its lesson, no id clashing with HSK 1 or 2, lesson sizes.

## Open questions

- **Second readings.** 只 zhǐ, 还 huán, 长 zhǎng, 地 dì, 得 děi are important words that have no card of their own, because a card is identified by its characters. A sense-aware word id (for example `只#2`, shown as 只) would need changes in the build, the app and the saved progress. Until then, hand-written sentences that use these readings carry the right pinyin, and Tatoeba sentences with an unsafe reading are skipped.
- **HSK 1 pinyin.** Two HSK 1 Tatoeba sentences read 只 "only" as *zhī*, and HSK 1 sentence pinyin has no apostrophe (nǚér). Not changed, because the HSK 1 output was kept byte-identical; it can be fixed with one rebuild when that rule is lifted.
