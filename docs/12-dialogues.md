# 12 · Written dialogues

The **Dialogues** tab holds complete conversations that the learner writes, line by line. It replaced the Tones tab in the tab bar; the tone trainer is still the first node of the HSK 1 path.

## How it works in the app

- The list shows the dialogues of one level. The HSK chip in the header opens the same level picker as Learn, but it only changes the level shown in this tab, not the level being studied (levels without dialogues are greyed out). The list opens on the level being studied, and again after that level is changed. Each card shows the unit it belongs to, the number of lines to type and, once done, the best score. Dialogues are not locked: the unit tells the learner when the words are known.
- In a dialogue the partner's lines appear as chat bubbles, with hanzi, pinyin and audio; a tap shows the translation.
- For each of the learner's lines the bottom bar shows the line to say, in the interface language, and a text field.
  - **Help** shows the pinyin of the expected answer.
  - After **two wrong tries**, **Show the answer** writes the expected line in a dashed bubble and the dialogue goes on.
- Scoring: 10 XP for a line right at the first try without help, 5 XP for a line right later, 20 XP for finishing. The score saved in `S.dialogs[id]` is the share of lines right at the first try (the best one is kept).

## Typed answers

Many learners have no Chinese keyboard, so an answer may be typed:

- in hanzi (`我是学生`);
- in pinyin, with or without tone marks or tone numbers, with or without spaces (`wo shi xuesheng`, `Wǒ shì xuésheng`, `wo3 shi4`);
- as a mix of both (`我shi学sheng`).

Only the letters must be right. Capitals, punctuation and spaces are ignored, and ü may be typed `u`, `v` or `ü`.

`Mo.typed.checkTyped(input, answers)` in `app/core.js` does the matching:

- Each accepted answer carries its characters and one plain syllable per character (`chars: '我是学生'`, `syl: 'wo shi xue sheng'`).
- The input is walked character by character: at each position it must contain either the character or its syllable.
- The result says whether the whole answer matches and how many characters are right from the start. When an answer is only partly right, the app tells the learner how much of it is.

## Source format

One file per level, `content/hsk{N}/dialogues.txt` (N = 1-7, 7 = band 7-9). A missing file is skipped.

```
dialogue: d1-01 | u1 | Il primo giorno | The first day
scene: Il primo giorno di corso conosci una nuova persona. | On the first day of class you meet someone new.
A: 你是学生吗？ | Sei uno studente? | Are you a student?
B: 是，我是学生。 | Sì, sono uno studente. | Yes, I'm a student.
B+: 我是学生。
B+: 是。
```

- `A:` is a line of the partner; `B:` is a line the learner types; each `B+:` adds another accepted answer to the `B` line above it. A line is `zh | it | en`.
- A line may end with `| py=<pinyin>` to replace the generated pinyin, for example for 问问 wènwen. Add `| syl=<s1 s2 …>` as well when the letters change.
- The learner's lines are written with digits as characters (三十, not 30).

## Build

```powershell
python -I -X utf8 tools/build_dialogues.py
```

It writes `app/data/dialogues.js`, loaded the first time the tab opens. The service worker keeps a copy for offline use, network first like the HSK 2+ courses. Pinyin comes from `tools/zh_text.py`, the word split and pinyin rules shared with `tools/author_examples.py`, with one addition: a run of numerals is written as one word (十九 shíjiǔ).

The build stops with an error (listing every problem, nothing written) when:

- a line uses a character that is not a word of HSK 1 … N;
- an answer cannot be split into one syllable per character;
- an id is used twice, or a dialogue has no scene or no line for the learner.

Words taught after the dialogue's unit are reported as warnings. The HSK 1 dialogues have none.

## Content so far

One dialogue per unit, 0 build warnings:

- HSK 1: 11 dialogues (u1-u11).
- HSK 2: 12 dialogues (u12-u23).
- HSK 3: 17 dialogues (u24-u40).
- HSK 4: 26 dialogues (u41-u66).
- HSK 5: 35 dialogues (u67-u101).
- HSK 6: 41 dialogues (u102-u142).
- HSK 7-9: 72 dialogues (u143-u214).

Total: 214 dialogues, 1553 lines: one per unit, all levels.

## Tests

`tests/dialogues.test.js` checks the matching (hanzi, pinyin without tones, tone marks and numbers, a mix, ü, wrong and incomplete answers) and the generated data: complete lines, one syllable per character, and every answer matching itself in hanzi and in pinyin.
