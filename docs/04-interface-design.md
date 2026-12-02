# 4 · Interface guidelines

**Guiding idea: "paper and ink".** A calm rice-paper page, the Chinese character as the star, a single cinnabar-red accent (the colour of seals, 印章). Animations are soft and short: they confirm an action, they do not entertain.

## Principles

- **One action per screen.** During an exercise there is only one thing to do.
- **The hanzi is the hero.** Large, centred, with plenty of white space around it.
- **Colour has a meaning.** Cinnabar marks the main action and progress. Pinyin uses the tone colours, nothing else.
- **Motion gives feedback.** Staggered entrances, answers that "bounce", progress that fills up. `prefers-reduced-motion` is respected.
- **Mobile-first.** A 420 px column; on desktop the app appears as a centred "page".

## Tokens

| Token | Light | Dark |
|---|---|---|
| `--paper` background | `#F6F3EC` | `#141311` |
| `--surface` cards | `#FFFDF8` | `#1D1B18` |
| `--ink` text | `#1C1B18` | `#EEE9DE` |
| `--ink-soft` secondary text | `#6E6A61` | `#A39E92` |
| `--line` borders | `#E6E0D3` | `#2E2B26` |
| `--cinnabar` accent | `#D8432C` | `#EF5B42` |
| `--jade` correct | `#2E8B6E` | `#45B08E` |
| `--gold` XP, reviews | `#C9962B` | `#C9962B` |

**Tone colours** (pinyin, tone curves, trainer):
1st `#E0533D` · 2nd `#E0961B` · 3rd `#2E9E6B` · 4th `#3A6ED8` · neutral `#8C877D`

**Typography**
- Interface: `Inter` / system font (Segoe UI on Windows, SF on Apple).
- Study hanzi: a **Kai (楷体)** font, because it shows the handwritten shape and so the real strokes. Fallback to Song/Serif.
- Scale: 12 · 14 · 16 · 20 · 28 · 40 · hanzi 96-160.

**Shapes and motion**
- Radii 14 / 22 / 30 / 999 px. Very light, warm shadows.
- Standard curve `cubic-bezier(.2,.8,.2,1)`, durations 180 / 320 / 600 ms. A "spring" curve for feedback.

## Interface language

- **Italian or English.** On first launch the *Scegli la lingua / Choose your language* screen suggests the device language; it can be changed in *Profile → App language*.
- All strings live in `app/i18n.js` (`Mo.STR.it` / `Mo.STR.en`): `t('key')` returns the text in the chosen language, and the fixed texts of `index.html` use the `data-i18n` and `data-i18n-aria` attributes. A unit test checks that both languages have the same keys.
- English words are on average shorter than Italian ones and vice versa in places: components never have widths designed for one language.

## Screens

0. **Language choice** (first launch only): two cards, Italian 意 and English 英.
1. **Home / Path**: greeting, daily-goal ring, streak, cards due for review, "Continue", the path of lesson nodes grouped by unit, with a review star per unit and the final test trophy. A **Map** button above the path (and a floating one while scrolling) opens a sheet with every unit of the level, its progress and a "go to the current lesson" button; tapping a unit scrolls the path to it, which matters for long levels (HSK 7-9 has 73 units).
2. **Lesson**: progress bar, mixed exercises (see [03-method-and-course.md](03-method-and-course.md)), feedback sheet, end screen with XP, accuracy, time and confetti.
3. **Review**: a deck of cards due today, flipped by tap and sorted by swipe (again / good), with real FSRS intervals; a practice session when nothing is due.
4. **Tones**: hear a syllable, pick one of the four drawn curves, animation of the correct curve. Opened from the first node of the HSK 1 path, with a back button; it is no longer a tab.
4b. **Dialogues** (tab): written conversations, see [12-dialogues.md](12-dialogues.md). A list per level (the HSK chip in the header opens the level picker of Learn, for this tab only), then a chat screen: the partner's lines appear as bubbles (tap for the translation, speaker for the audio), and for each of the learner's lines a bar at the bottom shows what to say and a text field. Help shows the pinyin; after two wrong tries the answer can be shown.
5. **Characters**: a catalogue of 9,565 characters in five bands (HSK 1 by unit, HSK 2-3, HSK 4-6, HSK 7-9, beyond HSK), each split into topic sections grouped by radical (people, water, hand, speech…), simple characters first. Search by character, pinyin or meaning. Sections render lazily as they scroll into view.
6. **Character view (writing)**: 米字格 grid whose red frame coincides with the rounded border of the box. Three modes:
   - **Watch**: strokes animate in order. Each stroke is "brushed" in cinnabar along its median, then turns to ink; numbers appear at each starting point.
   - **Trace**: the user writes one stroke at a time and the app compares it with the expected one (start, end, shape and direction). A correct stroke sets in ink; a wrong one flashes red, and a stroke from later in the order shows a "wrong order" notice. After 2 mistakes on the same stroke an animated hint plays. At the end the character turns jade green, with XP and confetti if there were no mistakes.
   - **Free**: a brush over the faint model, with a stroke counter.

   Below the box: the illustrated stroke order (one thumbnail per stroke) and the course words that contain the character. Stroke data comes from Make Me a Hanzi, split into small files loaded on demand.
7. **Profile**: HSK level progress, skill statistics, weekly chart, dictionary of the 300 words (with a detail sheet per word), settings (app language, theme, daily goal, audio speed, install, credits and licences, reset).
