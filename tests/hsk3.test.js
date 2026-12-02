/* Integrity checks for the generated HSK 3 course (app/data/course-hsk3.js).
   Run with: node --test tests/ */
const { checkLevel } = require('./level-checks.js');

/* 500 syllabus entries = 491 course words: 9 entries (得 dé/děi, 地 dì, 过去 "the past", 还 huán, 会 "meeting",
   站 "to stand", 长 zhǎng, 只 zhǐ) share their characters with a word of HSK 1 or HSK 2 */
checkLevel(3, { words: 491, official: 500, grammarFrom: 149, grammarTo: 244, firstUnit: 'u24' });
