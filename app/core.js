/* Mò core: pure logic shared by the app and the tests (no DOM access).
   Loaded in the browser as a classic script (window.Mo) and in Node with require(). */
(function (root) {
  'use strict';
  const Mo = root.Mo || (root.Mo = {});

  /* ---------------------------------------------------------------- utilities */
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[(Math.random() * a.length) | 0];
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const pad = n => String(n).padStart(2, '0');
  /* local calendar day, e.g. "2026-12-01" */
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  Mo.util = { shuffle, pick, clamp, dayKey, addDays };

  /* ---------------------------------------------------------------- pinyin and tones */
  const MARKS = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ' };
  const INFO = {};
  for (const [v, s] of Object.entries(MARKS)) {
    [...s].forEach((c, i) => { INFO[c] = { v, t: i + 1 }; INFO[c.toUpperCase()] = { v: v.toUpperCase(), t: i + 1 }; });
  }
  const toneOf = syl => { for (const c of syl) if (INFO[c]) return INFO[c].t; return 0; };
  const strip = s => [...s].map(c => (INFO[c] ? INFO[c].v : c)).join('');
  function markTone(syl, t) {
    const base = strip(syl);
    if (!t) return base;
    const lo = base.toLowerCase();
    let i = lo.search(/[ae]/);
    if (i < 0) i = lo.indexOf('ou');
    if (i < 0) for (let k = lo.length - 1; k >= 0; k--) if ('iouü'.includes(lo[k])) { i = k; break; }
    if (i < 0) return base;
    let m = MARKS[lo[i]][t - 1];
    if (base[i] !== lo[i]) m = m.toUpperCase();
    return base.slice(0, i) + m + base.slice(i + 1);
  }
  /* course pinyin: " " separates words, "|" separates syllables inside a word */
  const plain = p => p.replace(/\|/g, '');
  const syllables = p => p.split(/[ |]/).filter(Boolean);
  /* lowercase, no tones, no spaces: for search */
  const normalize = s => strip(s).toLowerCase().replace(/[\s|'’·-]/g, '').replace(/ü/g, 'v');
  /* wrong answers for a pinyin quiz: same syllables, different tones */
  function variants(p, n) {
    const toks = p.split(/([ |])/);
    const syl = toks.map((tk, i) => (i % 2 === 0 && /[aeiouü]/i.test(strip(tk)) ? i : -1)).filter(i => i >= 0);
    const right = plain(p), out = new Set();
    for (let guard = 0; out.size < n && guard < 100 && syl.length; guard++) {
      const t2 = [...toks];
      const changes = syl.length > 1 && Math.random() < 0.5 ? 2 : 1;
      shuffle(syl).slice(0, changes).forEach(i => {
        const cur = toneOf(t2[i]);
        let nt; do { nt = 1 + ((Math.random() * 4) | 0); } while (nt === cur);
        t2[i] = markTone(t2[i], nt);
      });
      const s = plain(t2.join(''));
      if (s !== right) out.add(s);
    }
    return [...out];
  }
  Mo.pinyin = { toneOf, strip, markTone, plain, syllables, normalize, variants };

  /* ---------------------------------------------------------------- typed answers (dialogues)
     The learner may type hanzi, pinyin or a mix of both. Pinyin needs the right letters only:
     tone marks, tone numbers, spaces, punctuation and capitals are ignored, and ü may be typed u or v.
     An accepted answer is { chars: '我是学生', syl: 'wo shi xue sheng' }: one plain syllable per character. */
  const IGNORED = /[\s.,!?;:'"’‘“”、，。！？；：…·()（）\-—~]/g;
  const cleanTyped = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[1-5]/g, '').replace(IGNORED, '').replace(/v/g, 'u');
  /* number of characters of the answer typed correctly from the start, and whether the whole answer matches */
  function matchTyped(input, ans) {
    const inp = cleanTyped(input), chars = [...ans.chars], syl = ans.syl.split(' ');
    let i = 0, k = 0;
    for (; k < chars.length && i < inp.length; k++) {
      if (inp[i] === chars[k]) i++;
      else if (inp.startsWith(syl[k], i)) i += syl[k].length;
      else break;
    }
    return { ok: k === chars.length && i === inp.length, upTo: k };
  }
  /* best match among the accepted answers of a turn */
  function checkTyped(input, answers) {
    let best = null;
    answers.forEach((a, n) => {
      const m = { ...matchTyped(input, a), n };
      if (!best || (m.ok && !best.ok) || (m.ok === best.ok && m.upTo > best.upTo)) best = m;
    });
    return best;
  }
  Mo.typed = { cleanTyped, matchTyped, checkTyped };

  /* ---------------------------------------------------------------- spaced repetition: FSRS-4.5
     Default parameters of FSRS-4.5; target retention 90 %. A card is
     { d: difficulty 1-10, s: stability in days, last: ms, due: ms, reps, lapses }. */
  const W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367,
    1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
  const DECAY = -0.5, FACTOR = 19 / 81, RETENTION = 0.9;
  const MINUTE = 60e3, DAY = 864e5;
  const clampD = d => clamp(d, 1, 10);
  const retrievability = (days, s) => Math.pow(1 + FACTOR * days / s, DECAY);
  const initD = g => clampD(W[4] - (g - 3) * W[5]);
  const initS = g => Math.max(W[g - 1], 0.1);
  const nextD = (d, g) => clampD(W[7] * initD(4) + (1 - W[7]) * (d - W[6] * (g - 3)));
  const recallS = (d, s, r, g) => s * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) *
    (Math.exp((1 - r) * W[10]) - 1) * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1));
  const forgetS = (d, s, r) => Math.min(s, W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp((1 - r) * W[14]));
  const intervalDays = s => Math.max(1, Math.round(s / FACTOR * (Math.pow(RETENTION, 1 / DECAY) - 1)));
  /* grade: 1 again, 2 hard, 3 good, 4 easy */
  function review(card, grade, now = Date.now()) {
    let d, s;
    if (!card || !card.reps) { d = initD(grade); s = initS(grade); }
    else {
      const r = retrievability(Math.max(0, (now - card.last) / DAY), card.s);
      d = nextD(card.d, grade);
      s = grade === 1 ? forgetS(card.d, card.s, r) : recallS(card.d, card.s, r, grade);
    }
    const due = grade === 1 ? now + 10 * MINUTE : now + intervalDays(s) * DAY;
    return { d, s, last: now, due, reps: (card ? card.reps : 0) + 1,
      lapses: (card ? card.lapses : 0) + (grade === 1 && card && card.reps ? 1 : 0) };
  }
  const preview = (card, now = Date.now()) => [1, 2, 3, 4].map(g => review(card, g, now).due - now);
  /* grade from a quiz: number of mistakes on the item */
  const gradeFromMistakes = m => (m === 0 ? 3 : m === 1 ? 2 : 1);
  Mo.srs = { review, preview, retrievability, gradeFromMistakes, MINUTE, DAY, W };

  /* ---------------------------------------------------------------- stroke matching
     Coordinates in the 1024 character box of Make Me a Hanzi (y grows upwards). */
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const polyLen = p => { let s = 0; for (let i = 1; i < p.length; i++) s += dist(p[i - 1], p[i]); return s; };
  function resample(p, n) {
    if (p.length < 2) return Array.from({ length: n }, () => p[0]);
    const d = [0];
    for (let i = 1; i < p.length; i++) d.push(d[i - 1] + dist(p[i - 1], p[i]));
    const L = d[d.length - 1], out = [];
    let j = 0;
    for (let i = 0; i < n; i++) {
      const at = (L * i) / (n - 1);
      while (j < d.length - 2 && d[j + 1] < at) j++;
      const r = (at - d[j]) / (d[j + 1] - d[j] || 1);
      out.push([p[j][0] + (p[j + 1][0] - p[j][0]) * r, p[j][1] + (p[j + 1][1] - p[j][1]) * r]);
    }
    return out;
  }
  /* Average distance between corresponding points of the drawn stroke and the expected median.
     Infinity when the start, the end or the overall direction do not match. Comparing
     corresponding points checks shape, length and direction together. */
  const FIT_OK = 175;
  function strokeFit(user, median) {
    const N = 32, U = resample(user, N), M = resample(median, N);
    if (dist(U[0], M[0]) > 240 || dist(U[N - 1], M[N - 1]) > 270) return Infinity;
    const vu = [U[N - 1][0] - U[0][0], U[N - 1][1] - U[0][1]], vm = [M[N - 1][0] - M[0][0], M[N - 1][1] - M[0][1]];
    const nu = Math.hypot(vu[0], vu[1]), nm = Math.hypot(vm[0], vm[1]);
    if (nu > 30 && nm > 30 && (vu[0] * vm[0] + vu[1] * vm[1]) / (nu * nm) < 0.2) return Infinity;
    let avg = 0;
    for (let i = 0; i < N; i++) avg += dist(U[i], M[i]);
    return avg / N;
  }
  Mo.strokes = { strokeFit, resample, polyLen, FIT_OK };

  /* ---------------------------------------------------------------- activity and streak
     days: { "2026-12-01": xp, ... } */
  function streak(days, today = new Date()) {
    let n = 0, d = new Date(today);
    if (!(days[dayKey(d)] > 0)) d = addDays(d, -1);     // today not done yet: count up to yesterday
    while (days[dayKey(d)] > 0) { n++; d = addDays(d, -1); }
    return n;
  }
  const lastDays = (days, n, today = new Date()) =>
    Array.from({ length: n }, (_, i) => { const d = addDays(today, i - n + 1); return { date: d, xp: days[dayKey(d)] || 0 }; });
  Mo.activity = { streak, lastDays };

  /* ---------------------------------------------------------------- course helpers */
  /* Ordered path: tones intro, then for each unit its lessons and a unit review, then the final test. */
  /* The learning path of one HSK level. Node ids are unique across levels: unit and lesson ids
     keep counting up (HSK 2 starts at u12); HSK 1 keeps its ids 'u0-l1' (tones) and 'final', so saved
     progress stays valid; higher levels have no tones node and a final test 'hsk{N}-final'. */
  function buildPath(course, level = 1) {
    const path = level === 1 ? [{ id: 'u0-l1', type: 'tones', unit: 'u0' }] : [];
    course.units.forEach(u => {
      u.lessons.forEach(l => path.push({ id: l.id, type: 'lesson', unit: u.id, lesson: l }));
      path.push({ id: `${u.id}-review`, type: 'review', unit: u.id, words: u.lessons.flatMap(l => l.words) });
    });
    path.push({ id: level === 1 ? 'final' : `hsk${level}-final`, type: 'final', unit: 'final', words: Object.keys(course.words) });
    return path;
  }
  Mo.course = { buildPath };

  if (typeof module !== 'undefined' && module.exports) module.exports = Mo;
})(typeof window !== 'undefined' ? window : globalThis);
