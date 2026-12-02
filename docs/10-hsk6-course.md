# 10 · The HSK 6 course

Same sources, formats, build and app integration as HSK 2-5 ([06-hsk2-course.md](06-hsk2-course.md), [09-hsk5-course.md](09-hsk5-course.md)). This page lists what is specific to HSK 6.

## Word and grammar lists

From the 2025 syllabus files in `data/hsk2025/` (https://github.com/ofou/HSK3.0, MIT):

- **Words:** rows whose level starts with `六级`: **1800 entries → 1777 course words.**
  - 17 entries share their characters with a word of HSK 1-5, as a second reading or meaning of a word the learner already has: 乘, 冲 chòng, 待, 地方, 副, 该, 划, 结 jiē, 结果, 落 là, 扇, 升, 所, 炸, 支, 中 zhòng, 转 zhuàn.
  - 局, 卷, 料, 露, 散 and 吐 are listed twice with two readings. The course teaches 局 jú, 卷 juǎn, 料 liào, 露 lù, 散 sàn and 吐 tǔ.
- **Grammar:** rows with level `六级`: **50 points**, syllabus numbers 410-459 → ids `G410` … `G459`.
- **Pinyin:** official pinyin split into syllables by `tools/author_words.py`, as for HSK 4-5.

## Course structure

The course has:

- 41 units (`u102`-`u142`) and 235 lessons of 4-10 words;
- 1777 words, 413 new characters and 50 grammar points;
- 1650 hand-written and 132 Tatoeba sentences;
- an example sentence for each of the 1777 words.

The full table is in `content/hsk6/REPORT.md`.

| Unit | Topic |
|---|---|
| u102 亲 | Family and relationships |
| u103 情 | Emotions |
| u104 性 | Character and attitudes |
| u105 身 | The body |
| u106 医 | Health and medicine |
| u107 食 | Food |
| u108 居 | Home and daily life |
| u109 城 | City and transport |
| u110 旅 | Travel |
| u111 买 | Shopping and consumption |
| u112 钱 | Money and finance |
| u113 职 | Work |
| u114 企 | Companies |
| u115 学 | Education |
| u116 科 | Science |
| u117 技 | Technology |
| u118 媒 | Media |
| u119 艺 | Arts |
| u120 文 | Language and literature |
| u121 体 | Sport |
| u122 地 | Geography |
| u123 天 | Weather and disasters |
| u124 环 | Environment and energy |
| u125 农 | Farming, animals and plants |
| u126 社 | Society |
| u127 政 | State and law |
| u128 史 | History and traditions |
| u129 战 | War and conflict |
| u130 量 | Measures and amounts |
| u131 时 | Time |
| u132 位 | Space and shapes |
| u133 形 | Describing things |
| u134 动 | Actions |
| u135 言 | Communicating |
| u136 思 | Thinking |
| u137 变 | Change |
| u138 事 | Situations and problems |
| u139 助 | Helping and protecting |
| u140 成 | Success and failure |
| u141 竟 | Adverbs |
| u142 于 | Conjunctions and prepositions |

The layout follows HSK 4-5:

- Topic units come first, and the function words are grouped in the last two units (u141-u142).
- Each grammar point is placed in or after the lesson of every word its example uses. Points whose example needs no new word are spread evenly over the units.
- Lessons with more than 10 words are split into parts "(1)", "(2)"…

## Authoring notes

### Characters that are not words

The 2025 lists do not contain some everyday characters as words, so sentences avoid them. That way every token has a card and correct pinyin.

- **Places and festivals:** 北京, 上海, 苏州, 杭州, 四川, 春节, 中秋.
- **Single characters:** 话, 没 alone, 儿, 杯, 瓶, 午, 京, 物, 语, 价, 馆, 界, 校, 思.
- **Words whose characters are not on the lists:** 英语, 发型, 双胞胎, 蜡烛, 风筝.

于 and 未 are HSK 6 words, so from this level on sentences may use them.

### Tokenizer traps

`author_examples.py` splits sentences by greedy longest match. It can join characters across word boundaries; sentences where it did were rewritten:

| Sentence text | Wrongly read as |
|---|---|
| 有时候 | 有时 |
| 不同意 | 不同 |
| 每天下午 | 天下 |
| 这种植物 | 种植 |
| 大都市 | 大都 |
| 要不要 | 要不 |
| 有关系 | 有关 |
| 有关联 | 有关 |
| 有限度 | 有限 |
| 有名气 | 有名 |
| 往后退 | 往后 |
| 河流入 | 河流 |
| 显得 | swallows 显 |

### Pinyin corrections

Generated pinyin was checked by eye for characters with several readings. Corrections applied after `author_examples.py`:

- 只 zhǐ (只在, 只看, 只用, 只卖, 只限);
- 种 zhòng "to plant" (种水稻, 种小麦, 种满了), keeping zhǒng in 这种水果;
- 得 dé (夺得了, 得了…块), 背 bèi, 好多了, 顾不上, 分不清;
- word spacing: 熊猫, 班长 bānzhǎng, 家族, 电量, 有序地上车 de shàng.

In `grammar.json`: 开玩笑 wánxiào, 好不容易 hǎo bù róngyì, 头上来, 老张 Lǎo Zhāng.

Re-running the helper on the draft loses these corrections. Re-apply them or edit `examples.tsv` directly.

### Build warnings

The build reports 58 notes of the kind "the example for X is practised in a later lesson". The example uses a word taught later, so it is shown only once that word is known. They are warnings, not errors.

## Tests

`tests/hsk6.test.js` makes one `checkLevel(6, …)` call of the shared helper `tests/level-checks.js`. The parameters are 1777 words, 1800 syllabus entries, grammar G410-G459, and first unit u102.
