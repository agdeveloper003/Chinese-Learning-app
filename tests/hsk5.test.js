/* Integrity checks for the generated HSK 5 course (app/data/course-hsk5.js).
   Run with: node --test tests/ */
const { checkLevel } = require('./level-checks.js');

/* 1600 syllabus entries = 1579 course words: 16 entries share their characters with a word of HSK 1-4
   (a second reading or meaning of a word the learner already has), and 称, 处, 批, 调, 系 are listed twice
   with two readings, so each is taught once (chēng, chù, pī, tiáo, xì) */
checkLevel(5, { words: 1579, official: 1600, grammarFrom: 340, grammarTo: 409, firstUnit: 'u67' });
