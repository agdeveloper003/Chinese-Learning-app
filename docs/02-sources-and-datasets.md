# 2 · Open sources and datasets

The course needs **structured data with a clear licence**. This is the map of the sources considered and of the ones in use.

> ✅ **Downloaded on 1 December 2026** into `data/`: complete-hsk-vocabulary, Make Me a Hanzi, Tatoeba (Chinese, Italian, English). Details, counts and limits in [data/README.md](../data/README.md).

## HSK vocabulary

| Source | Content | Format | Licence | Notes |
|---|---|---|---|---|
| [drkameleon/complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) | Every HSK 2.0 **and** 3.0 word with level, pinyin, English meanings, radicals, frequency, parts of speech | JSON (`complete.json`) | MIT | **In use.** Its HSK 3.0 data comes from elkmovie/hsk30 |
| [ivankra/hsk30](https://github.com/ivankra/hsk30) | Cleaned HSK 3.0 list: 11,092 entries, pinyin, POS, traditional, variants | CSV | to check | Good for cross-checks |
| [elkmovie/hsk30](https://github.com/elkmovie/hsk30) | Transcription of standard GF 0025-2021 (words, characters, grammar) | text / CSV | to check | Upstream source |
| [krmanik/HSK-3.0](https://github.com/krmanik/HSK-3.0) | HSK 3.0 lists + Anki decks | various | to check | Useful for comparison |

The HSK 1 word list of the app (`content/hsk1/words.tsv`) is the 300-word list of the 2025 exam syllabus, checked word by word against the official list.

## Dictionary and meanings

| Source | Content | Licence | Notes |
|---|---|---|---|
| [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) | About 120,000 Chinese → English entries | CC BY-SA 4.0 | De facto standard. Must be credited; changes must be shared under the same licence |
| [HanDeDict](https://handedict.zydeo.net) | Chinese → German | CC BY-SA | Same format as CEDICT |
| **Italian** | There is no open Chinese → Italian dictionary of comparable quality | — | The Italian meanings of the HSK 1 words are **written by hand** in `content/hsk1/words.tsv` |

> **Two app languages.** The interface is in Italian **or** English. English meanings come from `complete-hsk-vocabulary` and CC-CEDICT; Italian ones are written for the course. Tatoeba sentences are kept only when they have **both** translations (it + en).

## Characters, strokes and writing

| Source | Content | Licence | Notes |
|---|---|---|---|
| [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) | SVG stroke outlines, stroke order, decomposition, radicals and etymology for ~9,500 characters | Graphics: Arphic Public License · Data: LGPL | **In use** for stroke animation and stroke checking (9,565 characters) |
| [Hanzi Writer](https://hanziwriter.org) | JS library to animate strokes and run writing quizzes | MIT (data from Make Me a Hanzi) | Not used: the app has its own lighter writer on the same data |
| [Unihan (Unicode)](https://www.unicode.org/charts/unihan.html) | Character properties: radical, stroke count, readings | Unicode License | Reliable metadata |

## Example sentences

| Source | Content | Licence | Notes |
|---|---|---|---|
| [Tatoeba](https://tatoeba.org) | Translated Chinese sentences, including **Italian**, some with audio | CC BY 2.0 FR (audio has its own licences) | **In use.** Sentences are filtered by level: only those whose words are all known at that point of the course are kept |

Where Tatoeba has nothing suitable, the course uses **hand-written sentences** (`content/hsk1/examples.tsv`), validated by the build like every other sentence.

## Grammar

| Source | Content | Licence | Notes |
|---|---|---|---|
| 2025 HSK exam syllabus | 70 grammar points for HSK 1 | official document | Defines **what** to teach |
| Standard GF 0025-2021, grammar appendix | 572 points, by level | official document | Reference for later levels |
| [Chinese Grammar Wiki](https://resources.allsetlearning.com/chinese/grammar/) | A1-C1 explanations with examples | to check (probably not reusable) | Reference only: the app's explanations are written for the course, in Italian and English |

## Audio and pronunciation

| Option | Pros | Cons |
|---|---|---|
| **Web Speech API** (system zh-CN voice) | Free, built into the browser, **in use** | Quality varies by device; isolated tones are sometimes imprecise |
| Cloud TTS (Azure Neural, Google Cloud TTS) | Natural voices, tone control via SSML | Paid, needs a backend |
| Recorded syllables (e.g. the *Tone Perfect* database, Michigan State Univ.) | Correct tones, native speakers | Licence to check |
