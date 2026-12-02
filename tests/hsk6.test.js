/* Integrity checks for the generated HSK 6 course (app/data/course-hsk6.js).
   Run with: node --test tests/ */
const { checkLevel } = require('./level-checks.js');

/* 1800 syllabus entries = 1777 course words: 17 entries share their characters with a word of HSK 1-5
   (a second reading or meaning of a word the learner already has), and 局, 卷, 料, 露, 散, 吐 are listed twice
   with two readings, so each is taught once (jú, juǎn, liào, lù, sàn, tǔ) */
checkLevel(6, { words: 1777, official: 1800, grammarFrom: 410, grammarTo: 459, firstUnit: 'u102' });
