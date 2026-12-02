/* Integrity checks for the generated HSK 2 course (app/data/course-hsk2.js).
   Run with: node --test tests/ */
const { checkLevel } = require('./level-checks.js');

/* 200 syllabus entries = 197 course words: 点2 is HSK 1's 点, 花1/花2 and 过 guò/guo are merged */
checkLevel(2, { words: 197, official: 200, grammarFrom: 71, grammarTo: 148, firstUnit: 'u12' });
