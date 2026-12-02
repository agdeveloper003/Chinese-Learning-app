# 11 · The HSK 7-9 course

Same sources, formats, build and app integration as HSK 2-6 ([06-hsk2-course.md](06-hsk2-course.md), [10-hsk6-course.md](10-hsk6-course.md)). This page lists what is specific to band 7-9. In the tools the band is level 7 (`build_course.py --level 7`); the app shows it as "HSK 7-9".

## Word and grammar lists

From the 2025 syllabus files in `data/hsk2025/` (https://github.com/ofou/HSK3.0, MIT):

- **Words:** rows whose level starts with `七`: **5600 entries → 5562 course words.** The other entries share their characters with a word of HSK 1-6, as a second reading or meaning of a word the learner already has.
- **Reading choices** for entries with more than one reading: 挨 ái, 大意 dàyì, 担 dān, 缝 féng, 晃 huàng, 闷 mēn, 蒙 méng, 拧 níng, 呛 qiāng, 制服 (noun), 自负 (verb).
- **Grammar:** **134 points**, ids `G460` … `G593`.
- **Pinyin:** official pinyin split into syllables by `tools/author_words.py`, as for HSK 4-6.

## Course structure

The course has:

- 72 units (`u143`-`u214`) and 695 lessons of 4-10 words;
- 5562 words, 1148 new characters and 134 grammar points;
- 5417 hand-written and 106 Tatoeba sentences;
- an example sentence for each of the 5562 words.

The full table is in `content/hsk7/REPORT.md`.

Large topics are split into numbered units of at most 12 lessons, for example "Emotions (1)" … "(3)". Lesson titles are "<topic> (n)".

| Units | Topic |
|---|---|
| u143 亲 | Family and relationships |
| u144-u146 情 | Emotions |
| u147-u150 性 | Character and behaviour |
| u151 身 | The body |
| u152 医 | Health and medicine |
| u153-u156 居 | Home, food and daily life |
| u157 城 | City and transport |
| u158 旅 | Travel and leisure |
| u159 买 | Shopping and trade |
| u160-u161 钱 | Money and finance |
| u162-u163 职 | Work and careers |
| u164 企 | Business and management |
| u165 学 | Education |
| u166 科 | Science |
| u167 技 | Technology and the internet |
| u168 媒 | Media and news |
| u169 艺 | Arts and entertainment |
| u170 文 | Language and literature |
| u171 体 | Sport and games |
| u172-u173 地 | Geography and nature |
| u174 天 | Weather, environment and disasters |
| u175 农 | Farming, animals and plants |
| u176-u177 社 | Society |
| u178 政 | Politics and the state |
| u179-u180 法 | Law and crime |
| u181-u182 史 | History, culture and traditions |
| u183 战 | War and the military |
| u184 量 | Quantities and measures |
| u185-u186 时 | Time |
| u187 位 | Space and shapes |
| u188-u191 形 | Describing things |
| u192-u196 动 | Actions and movements |
| u197-u199 言 | Speaking and communicating |
| u200-u203 思 | Thinking and knowledge |
| u204-u205 变 | Change and development |
| u206-u208 事 | Situations and problems |
| u209 助 | Help and protection |
| u210 成 | Success and failure |
| u211 德 | Morals and values |
| u212 争 | Conflict and competition |
| u213 竟 | Adverbs |
| u214 于 | Conjunctions and particles |

### How the course file is generated

Every word was tagged with a topic code in `work/hsk7/topics-NN.txt`. `work/hsk7/make_course.py` turns the tags into `content/hsk7/course.txt`:

- inside a topic, words keep their syllabus order;
- lessons have about 8 words, and units have at most 12 lessons;
- each grammar point goes in the lesson of the last band 7-9 word its example uses;
- the 71 points whose example needs no band 7-9 word are spread evenly over the units.

To move a word, change its tag and re-run the script. The script overwrites `course.txt`.

## Authoring notes

### Example sentences

Each sentence uses only words of HSK 1-6 plus band 7-9 words of the same or an earlier lesson. The sentences were written in batches of about 300 words and checked with `author_examples.py` until each batch had 0 problems.

### Characters that are not words

The rule from HSK 5-6 still applies: a character that is not a course word on its own is avoided, so that every token has a card and correct pinyin. Frequent cases at this level:

- **Instead of the bare character:** 没有 instead of 没 alone; 一点儿 instead of 点儿; 这个成语 instead of 这句话; 过年 instead of 春节.
- **Single characters avoided:** 话, 杯, 瓶, 屋, 旗, 价, 馆, 校, 物, 师, 习, 获, 售, 帽, 失, 意, 木.
- **Words chosen instead:** 案件 instead of 案子, 警察 instead of 警方.

### Tokenizer traps

`author_examples.py` splits sentences by greedy longest match, which can join characters across a word boundary. Sentences where that happened were rewritten:

| Sentence text | Wrongly read as |
|---|---|
| 是非法 | 是非 |
| 着火炬 | 着火 |
| 拿着手枪 | 着手 |
| 担负着重要 | 着重 |
| 打算盘 | 打算 |
| 出差错 | 出差 |
| 你好歹 | 你好 |
| 不容许 | 不容 |
| 老公司 | 老公 |
| 中学习 | 中学 |
| 了解决 | 了解 |
| 这种植物 | 种植 |
| 不光彩 | 不光 |
| 举手表决 | 手表 |
| 有一把手枪 | 把手 |
| 不同意 | 不同 |

When the target word was itself part of a longer word (翻身, 解围, 沾光, 钻空子, 脱身), the sentence was restructured so that the word stands alone.

### Pinyin corrections

Generated pinyin was checked by eye for characters with several readings. About 95 corrections were applied after `author_examples.py`, including:

- 长 zhǎng (市长, 会长, 长出了, 长见识);
- 只 zhǐ (只等, 只会, 只受了);
- 倒 dǎo (向前倒, 绊倒), 当 dàng (当诱饵), 中 zhòng (中了别人的计);
- 空 kòng (空位子), 假 jià (放了假), 缝 fèng (一道缝), 干 gān (绞干), 为 wéi (转化为, 归结为);
- tone sandhi and word spacing: 一下子 yíxiàzi, 散落了一地 yí dì, 随地 suídì, 地上 dìshang, 周一 zhōuyī, 不予 bùyǔ.

Re-running the helper on the draft loses these corrections. Re-apply them or edit `examples.tsv` directly.

### Build warnings

The build reports 197 warnings:

- **188** of the kind "the example for X is practised in a later lesson". The example uses a word taught later, so it is shown only once that word is known.
- **9** grammar examples that keep a character that is not a course word, because the pattern itself needs it: 话 in G505-G507 (话是这么说, 话又说回来, 换句话说), 简而言之 (G508), 综上所述 (G521), 也罢 (G529), 莫过于 (G542), 视……而定 (G545), 凡……均…… (G567).

They are warnings, not errors.

## Tests

`tests/hsk7.test.js` makes one `checkLevel(7, …)` call of the shared helper `tests/level-checks.js`. The parameters are 5562 words, 5600 syllabus entries, grammar G460-G593, and first unit u143.
