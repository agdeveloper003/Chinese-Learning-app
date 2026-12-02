# 9 · The HSK 5 course

Same sources, formats, build and app integration as HSK 2-4 ([06-hsk2-course.md](06-hsk2-course.md), [08-hsk4-course.md](08-hsk4-course.md)). This page lists what is specific to HSK 5.

## Word and grammar lists

From the 2025 syllabus files in `data/hsk2025/` (https://github.com/ofou/HSK3.0, MIT):

- **Words:** rows whose level starts with `五级`: **1600 entries → 1579 course words.** 16 entries share their characters with a word of HSK 1-4 (a second reading or meaning of a word the learner already has), and 称, 处, 批, 调, 系 are listed twice with two readings. The course teaches 称 chēng, 处 chù, 批 pī, 调 tiáo and 系 xì.
- **Grammar:** rows with level `五级`: **70 points**, syllabus numbers 340-409 → ids `G340` … `G409`.
- **Pinyin:** official pinyin split into syllables by `tools/author_words.py`, as for HSK 4.

## Course structure

35 units (`u67`-`u101`), 174 lessons of 4-10 words, 1579 words, 431 new characters, 70 grammar points, 1400 hand-written + 206 Tatoeba sentences, 1579/1579 word examples. Full table in `content/hsk5/REPORT.md`.

| Unit | Topic |
|---|---|
| u67 亲 | Family and couples |
| u68 情 | Character and emotions |
| u69 身 | Body and health |
| u70 食 | Food and cooking |
| u71 屋 | The home |
| u72 城 | City and traffic |
| u73 旅 | Travel and shipping |
| u74 买 | Shopping and money |
| u75 工 | Work |
| u76 企 | Companies and business |
| u77 学 | School and university |
| u78 科 | Science and technology |
| u79 媒 | Media and news |
| u80 艺 | Arts and leisure |
| u81 赛 | Sport |
| u82 自 | Nature and the environment |
| u83 社 | Society and rules |
| u84 史 | History and traditions |
| u85 思 | Thinking and communicating |
| u86 变 | Change and development |
| u87 量 | Measures and quantities |
| u88 时 | Time |
| u89 位 | Space and position |
| u90 形 | Describing things |
| u91 动 | Gestures and actions |
| u92 事 | Problems and solutions |
| u93 关 | How things relate |
| u94 人 | People and life |
| u95 研 | Analysis and knowledge |
| u96 经 | Economy and services |
| u97 做 | Acting and reacting |
| u98 曾 | Adverbs of time and manner |
| u99 竟 | Adverbs of judgement |
| u100 凭 | Prepositions |
| u101 而 | Conjunctions |

As in HSK 4, topic units come first and the function words (adverbs, prepositions, conjunctions) are grouped in the last units (u98-u101). Most HSK 5 grammar points are fixed expressions and patterns (e.g. 没日没夜, 用不着, 不得, 开不得). Each point was placed in or after the lesson of every word its example uses; points whose example needs no new word were spread evenly over the units. Lessons with more than 10 words were split into parts "(1)", "(2)".

## Authoring notes

- The 2025 lists do not contain some everyday single characters as words (话, 没 alone, 杯, 瓶, 于, 未, 午, 精…). Sentences avoid them, so that every token has a card and correct pinyin. The G362 example (没日没夜) keeps 没, which gives the only "outside HSK 1-5" warning.
- `author_examples.py` splits sentences by greedy longest match, which can join characters across word boundaries (去世界 → 去世, 每个人 → 个人, 十分钟 → 十分, 这种植物 → 种植, 线下个月 → 线下). Such sentences were rewritten.
- Generated pinyin was checked by eye for characters with several readings. Hand corrections applied after `author_examples.py`: 长 zhǎng (长大, 长得), 只 zhǐ, 地上 dìshang, 得 dé / děi, 种 zhòng "to plant", 干 gān, 结 jiē, 为 wéi, 转 zhuàn, 着 zháo, 紧紧 jǐnjǐn, 慢慢 mànmàn, place names (上海, 长城), and 个 rén spacing in 每个人 / 几个人. In `grammar.json`: 没 méi, 用不着 yòng bu zháo, 不得 bu dé, 长大 zhǎng dà, 开不得 kāi bu dé, 慢慢 mànmàn, 摔倒 shuāidǎo. Re-running the helper on the draft loses them, so re-apply them or edit `examples.tsv` directly.
- The build reports 98 notes of the kind "the example for X is practised in a later lesson": the example uses a word taught later, so it is shown only once that word is known. They are warnings, not errors.

## Tests

`tests/hsk5.test.js`: one `checkLevel(5, …)` call of the shared helper `tests/level-checks.js` (1579 words, 1600 syllabus entries, G340-G409, first unit u67).
