# 3 · Teaching method and course structure

## Principles

1. **Sounds first.** Pinyin and tones are trained from day one, because tone mistakes set in early. The path opens with a tone trainer (level 0).
2. **Spaced repetition (SRS).** Every word learned gets a memory card scheduled with **FSRS-4.5** (default parameters, 90 % target retention). It is open source and more accurate than SM-2 (classic Anki).
3. **Comprehensible input.** Example sentences only use words already taught. The build enforces it: a sentence is practised in the lesson of its latest word.
4. **Separate skills.** Recognising a word, hearing it, reading its character and writing it are distinct skills with distinct progress.
5. **Short sessions.** 5 to 10 minutes, with a daily goal (20 / 30 / 60 XP) and a streak, with no punishment for a missed day.
6. **Useful mistakes.** Every mistake shows the right answer, and the item comes back later in the same lesson.

## Content hierarchy

```
Level (HSK 1 … 6, 7-9)
 └── Unit (topic, e.g. "Hello!", "Numbers")              11 in HSK 1
      ├── Lesson (5-10 min)                              3-5 per unit, 40 in HSK 1
      │    ├── 4-10 new words
      │    ├── 0-4 grammar points
      │    ├── new characters (shown in the character catalogue)
      │    └── mixed exercises
      └── Unit review (all the unit's words)
Final test (all 300 words)
```

Before HSK 1 comes **level 0 · Foundations**: the four tones, practised in the tone trainer until 10 correct answers.

## Exercise types in the app

| Type | Trains | Notes |
|---|---|---|
| Learn card (character, pinyin, meaning, audio, example) | input | first meeting with a word |
| Grammar card (explanation + example) | grammar | each of the 70 points once |
| Meaning: character → meaning | reading | multiple choice |
| Character: meaning → character | recognition | multiple choice |
| Listen: audio → word | listening | multiple choice |
| Tones: pick the correct pinyin | pronunciation | wrong options differ only in tones |
| Sentence: Chinese → translation | comprehension | real sentences |
| Compose: build the sentence from word tiles | grammar, word order | |
| Tone trainer: hear a syllable, pick the tone | listening | separate tab |
| Writing: watch, trace (checked stroke by stroke), free | writing | 9,565 characters |
| Review deck (flip, again / good) | memory | FSRS intervals |

Lessons pass at 70 % accuracy. A mistake becomes the FSRS grade of the word: 0 mistakes = good, 1 = hard, 2+ = again.

## Data model

Every text shown to the user is a `Localized = { it, en }` object, because the app language is Italian **or** English.

```ts
Localized { it: string, en: string }
Course    { units: Unit[], words: { [hanzi]: Word }, grammar: { [id]: Grammar },
            sentences: { [id]: Sentence }, chars: { [char]: lessonId } }
Unit      { id, icon, title: Localized, goal: Localized, tasks: string[], lessons: Lesson[] }
Lesson    { id, title: Localized, words: string[], grammar: string[], chars: string[], sentences: string[] }
Word      { p: pinyin, it, en, lesson, ex: sentenceId }
Grammar   { ref, zh, title: Localized, explanation: Localized, ex: sentenceId }
Sentence  { id, zh, py, tok: string[], it, en, src, lesson }
Card      { d: difficulty, s: stability (days), last, due, reps, lapses }    // FSRS state
```

Pinyin in the source files uses `|` between the syllables of a word and a space between words (`nǐ|hǎo zài|jiàn`).
