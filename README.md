# 墨 Mò · learn Chinese for the HSK

A calm, "paper and ink" web app for learning Mandarin Chinese, built around the official HSK exam syllabus (2025). Seven levels are ready: **HSK 1** (300 words, 246 characters, 70 grammar points), **HSK 2** (200 more words, 78 grammar points), **HSK 3** (500 more words, 96 grammar points), **HSK 4** (1000 more words, 95 grammar points), **HSK 5** (1600 more words, 70 grammar points), **HSK 6** (1800 more words, 50 grammar points) and **HSK 7-9** (5600 more words, 134 grammar points). The interface is in **Italian or English**.

- **Path**: a tone trainer, then 11 units / 40 lessons for HSK 1, 12 units / 39 lessons for HSK 2 and 17 units / 63 lessons for HSK 3, 26 units / 132 lessons for HSK 4, 35 units / 174 lessons for HSK 5, 41 units / 235 lessons for HSK 6, 72 units / 695 lessons for HSK 7-9, with mixed exercises (meaning, character, listening, tones, sentences, sentence building), a review per unit and a final test per level. Switch level from the HSK chip on Home or from the Profile.
- **Dialogues**: complete written conversations, one per unit (HSK 1 to 7-9: 214 dialogues). The learner types each line in characters or in pinyin, without tone marks if they like: only the letters have to be right.
- **Review**: every word learned is scheduled with FSRS-4.5 spaced repetition.
- **Characters**: a catalogue of 9,565 characters by level and topic, each with stroke-order animation and handwriting practice checked stroke by stroke.
- **Profile**: progress per level, skills, weekly activity, a dictionary of the words of the levels you opened, settings, credits.
- Works offline and can be installed as an app (PWA). No dependencies, no build step for the app itself.

## Run it

Serve the `app/` folder with any static server, then open the address in a browser:

```powershell
python -m http.server 5180 --directory app
```

Then open http://localhost:5180. (Opening `app/index.html` directly from disk also works, but offline mode and installation need a server.)

## Project layout

```
app/                  the web app (open index.html)
  index.html, styles.css, app.js     screens and interaction
  core.js             pure logic: pinyin, FSRS, stroke matching, streaks (also used by the tests)
  i18n.js             all interface strings, Italian and English
  sw.js, manifest.webmanifest, icons/   offline mode and installation
  data/               generated: course.js (HSK 1), course-hsk2.js … course-hsk7.js (7 = HSK 7-9), characters.js, strokes/*.js, plus tones.js
content/hsk1/         the HSK 1 course, written by hand (words, lessons, grammar, example sentences)
content/hsk2/ … hsk7/  the HSK 2-6 and 7-9 courses, same files
data/                 downloaded datasets and processed files (see data/README.md)
tools/                Python scripts that turn data/ and content/ into app/data/
tests/                unit tests (node --test)
docs/                 documentation: HSK standard, sources, method, design, course
```

## Rebuild the data

Only needed after changing `content/` or the datasets. From the project root:

```powershell
python -I -X utf8 tools/prepare_data.py data
```
```powershell
python -I -X utf8 tools/build_course.py
```
```powershell
python -I -X utf8 tools/build_course.py --level 2
```
```powershell
python -I -X utf8 tools/build_course.py --level 3
```
```powershell
python -I -X utf8 tools/build_characters.py
```
```powershell
python -I -X utf8 tools/build_dialogues.py
```
```powershell
python -X utf8 tools/make_icons.py
```

`build_course.py` validates the course (every word and grammar point taught exactly once, no sentence using a word before it is taught) and writes `content/hsk{N}/REPORT.md`. Without `--level` it builds HSK 1.

## Tests

```powershell
node --test tests/
```

## Credits

Word and grammar lists: the 2025 HSK syllabus via ofou/HSK3.0 (MIT). Word data: complete-hsk-vocabulary (MIT) and CC-CEDICT (CC BY-SA 4.0). Stroke data: Make Me a Hanzi (Arphic Public License, LGPL). Example sentences: Tatoeba (CC BY 2.0 FR). Details in [data/README.md](data/README.md) and in the app under Profile → Credits.
