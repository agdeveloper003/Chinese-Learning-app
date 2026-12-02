# Documentation · Mò, a Chinese learning app

Reference material behind the course content and the interface.

| # | Document | What it covers |
|---|---|---|
| 1 | [HSK standard](01-hsk-standard.md) | HSK 2.0, the 2021 standard (HSK 3.0, 9 levels), the 2025 exam syllabus used for HSK 1 |
| 2 | [Sources and datasets](02-sources-and-datasets.md) | Open HSK lists, dictionaries, stroke data, sentences, audio, with their licences |
| 3 | [Method and course design](03-method-and-course.md) | Teaching principles, spaced repetition, Level → Unit → Lesson, exercise types, data model |
| 4 | [Interface design](04-interface-design.md) | "Paper and ink" style, colour tokens, typography, motion, screens |
| 5 | [The HSK 1 course](05-hsk1-course.md) | How the HSK 1 course is written, built and validated |
| 6 | [The HSK 2 course](06-hsk2-course.md) | HSK 2: word and grammar sources, homographs, build changes for higher levels, level switch in the app |
| 7 | [The HSK 3 course](07-hsk3-course.md) | HSK 3: word list and homographs, structure, open questions about second readings |
| 8 | [The HSK 4 course](08-hsk4-course.md) | HSK 4: word list, topic units then function-word units, lesson splitting, pinyin corrections |
| 9 | [The HSK 5 course](09-hsk5-course.md) | HSK 5: word list, 35 units, grammar placement, tokenizer traps, pinyin corrections |
| 10 | [The HSK 6 course](10-hsk6-course.md) | HSK 6: word list, 41 units, tokenizer traps, pinyin corrections |
| 11 | [The HSK 7-9 course](11-hsk7-9-course.md) | HSK 7-9: word list, 72 units generated from topic tags, tokenizer traps, pinyin corrections |
| 12 | [Written dialogues](12-dialogues.md) | The Dialogues tab: source format, build checks, how typed answers in hanzi or pinyin are matched |
| — | [Data](../data/README.md) | Downloaded datasets (HSK, Make Me a Hanzi, Tatoeba), processed files, counts, known limits, licences |

## Decisions so far

- **Reference standard:** HSK 3.0. The courses follow the 2025 exam syllabus (《HSK 考试大纲》): HSK 1 = 300 words, 246 characters, 70 grammar points; HSK 2 = 200 new words, 78 grammar points; HSK 3 = 500 new words, 96 grammar points; HSK 4 = 1000 new words, 95 grammar points; HSK 5 = 1600 new words, 70 grammar points; HSK 6 = 1800 new words, 50 grammar points; HSK 7-9 = 5600 new words, 134 grammar points.
- **App language (interface, meanings, explanations):** **Italian or English**, chosen by the user. On first launch a screen suggests the device language; it can be changed later in the Profile. Every user-facing text exists in both languages (`{ it, en }`).
- **Project language:** code, comments, file names and documentation are in English. Italian appears only as localized content (the `it` fields and the Italian UI strings).
- **Characters:** simplified. Traditional characters are a possible future option.
- **Technology:** a dependency-free web app (HTML/CSS/JS) that works as an installable PWA, in [`../app/`](../app/index.html).

## Next steps

1. Native audio recordings to replace the system text-to-speech voice where it is weak (isolated tones).
2. A human review of the Tatoeba sentences and of the Italian translations before a public release.
