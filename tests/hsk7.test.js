/* Integrity checks for the generated HSK 7-9 course (app/data/course-hsk7.js).
   Run with: node --test tests/ */
const { checkLevel } = require('./level-checks.js');

/* 5600 syllabus entries = 5562 course words: the other entries share their characters with a word of HSK 1-6
   (a second reading or meaning of a word the learner already has), so they are not new course words */
checkLevel(7, { words: 5562, official: 5600, grammarFrom: 460, grammarTo: 593, firstUnit: 'u143' });
