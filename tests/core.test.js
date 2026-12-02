/* Unit tests for app/core.js and integrity checks for the generated course data.
   Run with: node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const Mo = require('../app/core.js');
const { pinyin: PY, srs, strokes, activity, course, util } = Mo;

/* Load a browser script that assigns to window.* in a sandbox. */
function loadBrowserScript(file) {
  const ctx = { window: { Mo: {} } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), ctx);
  return ctx.window;
}

test('pinyin: tone detection, stripping and marking', () => {
  assert.equal(PY.toneOf('mā'), 1);
  assert.equal(PY.toneOf('nǚ'), 3);
  assert.equal(PY.toneOf('de'), 0);
  assert.equal(PY.strip('Zhōngguó'), 'Zhongguo');
  assert.equal(PY.markTone('hao', 3), 'hǎo');
  assert.equal(PY.markTone('gou', 3), 'gǒu');
  assert.equal(PY.markTone('xie', 4), 'xiè');
  assert.equal(PY.markTone('gui', 4), 'guì');
  assert.equal(PY.markTone('liu', 2), 'liú');
  assert.equal(PY.markTone('nü', 3), 'nǚ');
  assert.equal(PY.markTone('Ma', 1), 'Mā');
  assert.equal(PY.markTone('mā', 0), 'ma');
});

test('pinyin: syllables, plain form and search normalization', () => {
  assert.deepEqual(PY.syllables('nǐ|hǎo zài|jiàn'), ['nǐ', 'hǎo', 'zài', 'jiàn']);
  assert.equal(PY.plain('nǐ|hǎo'), 'nǐhǎo');
  assert.equal(PY.normalize('Nǐ hǎo'), 'nihao');
  assert.equal(PY.normalize('nǚ’ér'), 'nver');
});

test('pinyin: variants keep the syllables and change only tones', () => {
  for (let i = 0; i < 20; i++) {
    const v = PY.variants('xué|shēng', 3);
    assert.ok(v.length >= 1 && v.length <= 3);
    for (const s of v) {
      assert.notEqual(s, 'xuéshēng');
      assert.equal(PY.strip(s), 'xuesheng');
    }
    assert.equal(new Set(v).size, v.length);
  }
});

test('srs: first reviews follow the FSRS-4.5 initial stability', () => {
  const now = Date.UTC(2026, 0, 1);
  const again = srs.review(null, 1, now);
  assert.equal(again.due - now, 10 * srs.MINUTE);
  assert.equal(again.reps, 1);
  assert.equal(again.lapses, 0);
  const good = srs.review(null, 3, now);
  assert.ok(Math.abs(good.s - srs.W[2]) < 1e-9);
  assert.ok(good.due > now + srs.DAY);
  const easy = srs.review(null, 4, now);
  assert.ok(easy.due > good.due);
});

test('srs: intervals grow on success and shrink on a lapse', () => {
  let now = Date.UTC(2026, 0, 1);
  let card = srs.review(null, 3, now);
  let prev = card.due - now;
  for (let i = 0; i < 4; i++) {
    now = card.due;
    card = srs.review(card, 3, now);
    const iv = card.due - now;
    assert.ok(iv > prev, `interval ${i} should grow`);
    prev = iv;
  }
  now = card.due;
  const lapsed = srs.review(card, 1, now);
  assert.equal(lapsed.lapses, 1);
  assert.ok(lapsed.s < card.s);
  assert.ok(lapsed.d > card.d);
  const p = srs.preview(card, now);
  assert.ok(p[0] < p[1] && p[1] <= p[2] && p[2] < p[3]);
  assert.deepEqual([0, 1, 2, 5].map(srs.gradeFromMistakes), [3, 2, 1, 1]);
});

test('strokes: matching accepts shaky strokes and rejects wrong ones', () => {
  const median = [[100, 500], [900, 500]];               // horizontal stroke, left to right
  const shaky = Array.from({ length: 30 }, (_, i) => [110 + i * 27, 500 + (i % 2 ? 40 : -40)]);
  assert.ok(strokes.strokeFit(shaky, median) < strokes.FIT_OK);
  assert.equal(strokes.strokeFit([[900, 500], [100, 500]], median), Infinity);   // reversed
  assert.equal(strokes.strokeFit([[500, 100], [500, 900]], median), Infinity);   // vertical
  const dot = [[400, 600], [450, 540]];
  assert.ok(strokes.strokeFit([[405, 595], [452, 545]], dot) < strokes.FIT_OK);
  assert.equal(strokes.strokeFit([[450, 540], [400, 600]], dot), Infinity);       // reversed dot
  const r = strokes.resample([[0, 0], [10, 0]], 11);
  assert.equal(r.length, 11);
  assert.deepEqual(r[5], [5, 0]);
});

test('activity: streak counts consecutive days, today optional', () => {
  const today = new Date(2026, 11, 1, 12);
  const k = n => util.dayKey(util.addDays(today, n));
  assert.equal(activity.streak({}, today), 0);
  assert.equal(activity.streak({ [k(-1)]: 10, [k(-2)]: 5 }, today), 2);
  assert.equal(activity.streak({ [k(0)]: 3, [k(-1)]: 10, [k(-3)]: 5 }, today), 2);
  const week = activity.lastDays({ [k(0)]: 7 }, 7, today);
  assert.equal(week.length, 7);
  assert.equal(week[6].xp, 7);
  assert.equal(util.dayKey(new Date(2026, 0, 5)), '2026-01-05');
});

test('course data: complete and consistent', () => {
  const C = loadBrowserScript('app/data/course.js').MO_COURSE;
  const words = Object.keys(C.words);
  assert.equal(words.length, 300);
  assert.equal(Object.keys(C.grammar).length, 70);

  const lessons = C.units.flatMap(u => u.lessons);
  const lessonIds = new Set(lessons.map(l => l.id));
  const taught = lessons.flatMap(l => l.words);
  assert.equal(taught.length, 300, 'every word is taught exactly once');
  assert.equal(new Set(taught).size, 300);
  for (const w of words) {
    const d = C.words[w];
    assert.ok(lessonIds.has(d.lesson), `${w} has a lesson`);
    assert.ok(d.p && d.it && d.en, `${w} has pinyin and translations`);
    assert.ok(d.ex && C.sentences[d.ex], `${w} has an example sentence`);
  }
  const usedGrammar = new Set(lessons.flatMap(l => l.grammar));
  for (const g of Object.keys(C.grammar)) {
    assert.ok(usedGrammar.has(g), `${g} is taught in a lesson`);
    assert.ok(C.sentences[C.grammar[g].ex], `${g} has an example`);
  }

  /* a sentence never uses a word taught after its lesson */
  const order = Object.fromEntries(lessons.map((l, i) => [l.id, i]));
  for (const s of Object.values(C.sentences)) {
    assert.ok(s.zh && s.py && s.it && s.en, `sentence ${s.id} is complete`);
    for (const tok of s.tok || []) {
      if (C.words[tok] && s.lesson && order[s.lesson] !== undefined) {
        assert.ok(order[C.words[tok].lesson] <= order[s.lesson], `${s.id} uses "${tok}" before it is taught`);
      }
    }
  }

  const p = course.buildPath(C);
  assert.equal(p[0].type, 'tones');
  assert.equal(p[p.length - 1].type, 'final');
  assert.equal(p.filter(n => n.type === 'review').length, C.units.length);
  assert.equal(p.filter(n => n.type === 'lesson').length, lessons.length);
});

test('i18n: Italian and English have the same keys', () => {
  const { it, en } = loadBrowserScript('app/i18n.js').Mo.STR;
  assert.deepEqual(Object.keys(it).filter(k => !(k in en)), []);
  assert.deepEqual(Object.keys(en).filter(k => !(k in it)), []);
});
