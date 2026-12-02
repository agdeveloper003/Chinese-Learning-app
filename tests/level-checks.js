/* Shared integrity checks for a generated course of level N > 1 (app/data/course-hsk{N}.js).
   Used by tests/hsk2.test.js, tests/hsk3.test.js, … (this file is not a test file itself). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const Mo = require('../app/core.js');

const ROOT = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const PUNCT = /^[，。？！、：；“”‘’（）…—·,.?!:;"'()]$/;
const LEVEL_PREFIX = { 2: '二级', 3: '三级', 4: '四级', 5: '五级', 6: '六级', 7: '七-九级' };

/* Load every course file up to `level` in one sandbox, as the browser does. */
function loadCourses(level) {
  const ctx = { window: {} };
  vm.runInNewContext(read('app/data/course.js'), ctx);
  for (let n = 2; n <= level; n++) vm.runInNewContext(read(`app/data/course-hsk${n}.js`), ctx);
  const courses = { 1: ctx.window.MO_COURSE };
  for (let n = 2; n <= level; n++) courses[n] = ctx.window.MO_COURSES[n];
  return courses;
}

/**
 * @param {number} level        HSK level (7 = band 7-9)
 * @param {object} expect       { words, official, grammarFrom, grammarTo, firstUnit }
 *   words: course words of the level; official: entries of the level in the syllabus list;
 *   grammarFrom / grammarTo: first and last grammar number; firstUnit: id of the first unit.
 */
function checkLevel(level, expect) {
  const name = `hsk${level}`;
  const courses = loadCourses(level);
  const C = courses[level];
  const lower = Object.keys(courses).map(Number).filter(n => n < level).map(n => courses[n]);
  const lowerWord = w => lower.some(c => c.words[w]);
  const lessons = C.units.flatMap(u => u.lessons);
  const lowerLessons = lower.flatMap(c => c.units.flatMap(u => u.lessons));

  test(`${name}: every word is new and taught exactly once`, () => {
    const words = Object.keys(C.words);
    assert.equal(C.level, `HSK ${level === 7 ? '7-9' : level}`);
    assert.equal(words.length, expect.words);
    for (const w of words) assert.ok(!lowerWord(w), `${w} is not a word of a lower level`);
    const taught = lessons.flatMap(l => l.words);
    assert.equal(taught.length, words.length, 'no word is taught twice');
    assert.deepEqual(new Set(taught), new Set(words));
    const lessonIds = new Set(lessons.map(l => l.id));
    for (const w of words) {
      const d = C.words[w];
      assert.ok(lessonIds.has(d.lesson), `${w} has a lesson of this level`);
      assert.ok(d.p && d.it && d.en, `${w} has pinyin and translations`);
      assert.ok(d.ex && C.sentences[d.ex], `${w} has an example sentence`);
      assert.ok(C.sentences[d.ex].tok.includes(w), `the example of ${w} contains it`);
    }
  });

  test(`${name}: the word list matches the 2025 syllabus`, () => {
    /* every entry of the official list is taught at this level or is already a word of a lower level
       (homographs such as 点2 / 花1 花2 differ only by the sense number, which the course drops) */
    const rows = read('data/hsk2025/words.csv').split(/\r?\n/).slice(1).filter(Boolean).map(l => l.split(','));
    const official = rows.filter(r => r[1].startsWith(LEVEL_PREFIX[level])).map(r => r[2].replace(/\d/g, ''));
    assert.equal(official.length, expect.official);
    for (const w of official) assert.ok(C.words[w] || lowerWord(w), `${w} is in the course`);
    for (const w of Object.keys(C.words)) assert.ok(official.includes(w), `${w} is an official word of the level`);
    const tsv = read(`content/${name}/words.tsv`).split(/\r?\n/).slice(1).filter(Boolean);
    assert.equal(tsv.length, expect.words);
  });

  test(`${name}: every grammar point is taught once, ids continue from the lower levels`, () => {
    const ids = Object.keys(C.grammar);
    assert.equal(ids.length, expect.grammarTo - expect.grammarFrom + 1);
    for (let n = expect.grammarFrom; n <= expect.grammarTo; n++) assert.ok(C.grammar[`G${n}`], `G${n} exists`);
    for (const g of ids) assert.ok(!lower.some(c => c.grammar[g]), `${g} does not clash with a lower level`);
    const used = lessons.flatMap(l => l.grammar);
    assert.equal(used.length, ids.length);
    assert.deepEqual(new Set(used), new Set(ids));
    for (const g of ids) assert.ok(C.sentences[C.grammar[g].ex], `${g} has an example`);
  });

  test(`${name}: no sentence uses a word of this level before it is taught`, () => {
    const order = Object.fromEntries(lessons.map((l, i) => [l.id, i]));
    for (const s of Object.values(C.sentences)) {
      assert.ok(s.zh && s.py && s.it && s.en, `sentence ${s.id} is complete`);
      assert.ok(order[s.lesson] !== undefined, `sentence ${s.id} belongs to a lesson of this level`);
      for (const tok of s.tok) {
        if (C.words[tok]) {
          assert.ok(order[C.words[tok].lesson] <= order[s.lesson], `${s.id} uses "${tok}" before it is taught`);
        } else if (!s.src.grammar) {   // grammar examples may contain a personal name (a build warning)
          assert.ok(lowerWord(tok) || PUNCT.test(tok) || /^\d+$/.test(tok), `${s.id}: "${tok}" is a course word`);
        }
      }
    }
    for (const l of lessons) {
      for (const id of l.sentences) assert.equal(C.sentences[id].lesson, l.id, `${id} is practised in ${l.id}`);
    }
  });

  test(`${name}: ids are unique and do not clash with lower levels`, () => {
    const ids = new Set([...lower.flatMap(c => c.units.map(u => u.id)), ...lowerLessons.map(l => l.id)]);
    for (const u of C.units) assert.ok(!ids.has(u.id), `${u.id} is a new unit id`);
    for (const l of lessons) assert.ok(!ids.has(l.id), `${l.id} is a new lesson id`);
    assert.equal(C.units[0].id, expect.firstUnit, 'the unit numbering continues');
    assert.equal(new Set(lessons.map(l => l.id)).size, lessons.length);
    for (const id of Object.keys(C.sentences)) assert.ok(!lower.some(c => c.sentences[id]), `sentence ${id} is new`);
    for (const ch of Object.keys(C.chars)) assert.ok(!lower.some(c => c.chars[ch]), `${ch} is a new character`);

    /* path nodes: no tones node, its own final test, no clash with the paths of lower levels */
    const p = Mo.course.buildPath(C, level);
    const lowerNodes = new Set(Object.keys(courses).map(Number).filter(n => n < level)
      .flatMap(n => Mo.course.buildPath(courses[n], n).map(x => x.id)));
    assert.equal(p[0].type, 'lesson');
    assert.equal(p[p.length - 1].id, `hsk${level}-final`);
    for (const n of p) assert.ok(!lowerNodes.has(n.id), `path node ${n.id} is unique`);
    assert.equal(new Set(p.map(n => n.id)).size, p.length);
  });

  test(`${name}: lessons have a reasonable size`, () => {
    for (const l of lessons) {
      assert.ok(l.words.length >= 4 && l.words.length <= 10, `${l.id} has 4-10 words`);
      assert.ok(l.grammar.length <= 4, `${l.id} has at most 4 grammar points`);
      assert.ok(l.sentences.length >= 3, `${l.id} has at least 3 sentences`);
    }
  });
}

module.exports = { checkLevel, loadCourses };
