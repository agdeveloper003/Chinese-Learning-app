/* Integrity checks for the generated HSK 4 course (app/data/course-hsk4.js).
   Run with: node --test tests/ */
const { checkLevel } = require('./level-checks.js');

/* 1000 syllabus entries = 990 course words: 7 entries (啊, 等 "and so on", 干 gàn, 两 liǎng "tael", 为 wéi, 着 zháo,
   种 zhòng) share their characters with a word of HSK 1-3, and 空, 生, 重 are listed twice with two readings */
checkLevel(4, { words: 990, official: 1000, grammarFrom: 245, grammarTo: 339, firstUnit: 'u41' });
