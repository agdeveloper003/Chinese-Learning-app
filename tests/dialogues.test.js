/* Typed answers (Mo.typed) and integrity of the generated dialogues (app/data/dialogues.js).
   Run with: node --test tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const Mo = require('../app/core.js');
const { checkTyped } = Mo.typed;

function loadBrowserScript(file) {
  const ctx = { window: { Mo: {} } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), ctx);
  return ctx.window;
}

test('typed answers: hanzi, pinyin without tones, or a mix; only the letters must be right', () => {
  const answers = [{ chars: '我是学生', syl: 'wo shi xue sheng' }, { chars: '女儿', syl: 'nu er' }];
  const ok = s => checkTyped(s, answers).ok;
  assert.ok(ok('我是学生。'), 'hanzi with punctuation');
  assert.ok(ok('wo shi xuesheng'), 'pinyin without tones');
  assert.ok(ok('Wǒ shì xuésheng.'), 'pinyin with tone marks and capitals');
  assert.ok(ok('wo3 shi4 xue2 sheng'), 'tone numbers');
  assert.ok(ok('我shi学sheng'), 'mix of hanzi and pinyin');
  assert.ok(ok('nv er') && ok('nü er') && ok('nu er'), 'ü typed as v, ü or u');
  assert.ok(!ok('wo si xue sheng'), 'a wrong letter');
  assert.ok(!ok('wo shi xue'), 'an incomplete answer');
  assert.equal(checkTyped('wo si xue sheng', answers).upTo, 1, 'reports how far the answer is right');
});

test('dialogues data: every line is complete and every typed answer can be matched', () => {
  const { MO_DIALOGUES: dialogues } = loadBrowserScript('app/data/dialogues.js');
  assert.ok(dialogues.length >= 11);
  const ids = new Set();
  for (const d of dialogues) {
    assert.ok(!ids.has(d.id), `duplicate id ${d.id}`); ids.add(d.id);
    assert.ok(d.title.it && d.title.en && d.scene.it && d.scene.en, `${d.id}: title and scene`);
    assert.ok(d.turns.some(t => t.who === 'B'), `${d.id}: a line for the learner`);
    for (const t of d.turns) {
      assert.ok(t.zh && t.py && t.it && t.en, `${d.id}: ${t.zh} complete`);
      if (t.who !== 'B') continue;
      assert.ok(t.answers.length >= 1, `${d.id}: ${t.zh} has answers`);
      for (const a of t.answers) {
        assert.equal(a.syl.split(' ').length, [...a.chars].length, `${d.id}: ${a.zh} one syllable per character`);
        assert.ok(checkTyped(a.zh, [a]).ok && checkTyped(a.syl, [a]).ok, `${d.id}: ${a.zh} matches itself`);
      }
    }
  }
});
