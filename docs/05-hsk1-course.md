# 5 · The HSK 1 course

The HSK 1 course is written as plain text files in `content/hsk1/` and compiled into the app by `tools/build_course.py`. Nothing in `app/data/course.js` is edited by hand.

## Source files

| File | Content |
|---|---|
| `words.tsv` | The 300 words: `hanzi`, `pinyin`, `it`, `en`. Pinyin uses `\|` between syllables and a space between words |
| `course.txt` | Units, lessons, the words of each lesson, the grammar points of each lesson, the syllabus tasks of each unit |
| `grammar.json` | The 70 grammar points: syllabus label, title, explanation (it + en), one example sentence |
| `examples.tsv` | Hand-written example sentences: `word`, `zh`, `pinyin`, `it`, `en` |

`course.txt` format:

```
unit:   u1 | 好 | Saluti e presentazioni | Greetings and introductions | tasks: 1 2 3 21
goal:   Saluti, ringrazi, … | Greet, thank, apologise, and say your name and where you are from.
lesson: Ciao e grazie | Hello and thanks | grammar: G9 G45
words:  你好 你 我 您 好 再见 谢谢 不客气 对不起 没关系
```

## What the build checks

The build stops with an error when:
- a word is missing, duplicated or unknown, or a grammar point is missing, duplicated or unknown;
- a grammar example uses a word taught after the lesson of that grammar point;
- a hand-written sentence uses a word outside the course.

A hand-written example that needs words from later lessons is allowed: the word card shows it as a preview (with pinyin and translation), but the sentence is only *practised* in the lesson of its latest word. The build lists these cases as warnings.

The unit tests (`node --test tests/`) check the compiled course again: 300 words taught exactly once, every word with an example, the 70 grammar points taught once, and no sentence using a word before it is taught.

## How sentences are chosen

1. Tatoeba sentences (simplified Chinese, with both an Italian and an English translation, 3-16 characters) are split into words by greedy longest match over the 300 course words.
2. A sentence is usable only if all its words are course words. It is assigned to the lesson of its latest word.
3. Each lesson keeps up to 8 Tatoeba sentences; hand-written sentences come first.
4. Every word gets one example sentence: a hand-written one if there is one, otherwise the shortest sentence of its own lesson.
5. Pinyin for Tatoeba sentences is generated from the words, with the tone changes of 一 and 不.

## Current numbers

11 units, 40 lessons, 300 words, 248 characters (246 of the syllabus plus 店 and 饺 from compound words), 70 grammar points, 124 hand-written + 217 Tatoeba sentences, 300/300 word examples, 59/59 syllabus tasks. See `content/hsk1/REPORT.md` for the full table, regenerated at every build.

## Character catalogue

`tools/build_characters.py` builds the character catalogue (`app/data/characters.js`) and the stroke files (`app/data/strokes/*.js`, one per block of 64 code points, loaded on demand). HSK 1 characters are grouped by course unit; the other bands are grouped by radical topic, ordered by HSK level and frequency.
