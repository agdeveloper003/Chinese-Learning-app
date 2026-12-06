/* Mò web app: screens and interaction.
   Logic lives in core.js, strings in i18n.js, course data in data/course.js and
   data/course-hsk{N}.js (generated, the higher levels loaded on demand). */
(() => {
  'use strict';

  const VERSION = '1.7.5';
  const Mo = window.Mo, t = Mo.t, tr = Mo.tr;
  const { shuffle, pick, dayKey } = Mo.util;
  const PY = Mo.pinyin, SRS = Mo.srs;
  const TONES = window.MO_TONES;

  /* ================================================================ HSK levels
     HSK 1 is always loaded (data/course.js); higher levels come from data/course-hsk{N}.js on demand.
     Word, sentence, grammar, unit and lesson ids are unique across levels, so the loaded courses are
     merged for lookups (dictionary, review, word cards), while the path shows one level at a time. */
  const LEVELS = [1, 2, 3, 4, 5, 6, 7];          // 7 = band 7-9
  const READY = [1, 2, 3, 4, 5, 6, 7];                 // levels with a built course file in data/
  const levelName = n => (n === 7 ? '7-9' : String(n));
  const courseOf = n => (n === 1 ? window.MO_COURSE : (window.MO_COURSES || {})[n]);
  let LEVEL = 1, COURSE, WORDS, ALL, PATH, UNIT, LESSON, GRAMMAR, SENTENCES, CHAR_LEVEL;
  function useLevel(n) {
    const loaded = LEVELS.filter(courseOf);
    const merge = key => Object.assign({}, ...loaded.map(k => courseOf(k)[key]));
    LEVEL = courseOf(n) ? n : 1;
    COURSE = courseOf(LEVEL);
    WORDS = merge('words'); ALL = Object.keys(WORDS);
    SENTENCES = merge('sentences'); GRAMMAR = merge('grammar');
    CHAR_LEVEL = Object.assign({}, ...loaded.map(k => Object.fromEntries(Object.keys(courseOf(k).chars).map(ch => [ch, k]))));
    UNIT = Object.fromEntries(loaded.flatMap(k => courseOf(k).units.map(u => [u.id, u])));
    LESSON = Object.fromEntries(loaded.flatMap(k => courseOf(k).units.flatMap(u => u.lessons.map(l => [l.id, l]))));
    PATH = Mo.course.buildPath(COURSE, LEVEL);
  }
  useLevel(1);
  const PASS = 0.7, GOALS = [20, 30, 60], RATES = [0.6, 0.85];

  /* ================================================================ DOM helpers */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = html => { const tpl = document.createElement('template'); tpl.innerHTML = html.trim(); return tpl.content.firstElementChild; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const vibrate = p => { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const app = $('#app');
  const loadScript = src => new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => { s.remove(); rej(new Error(src)); };
    document.head.appendChild(s);
  });
  const loadLevel = n => (courseOf(n) ? Promise.resolve() : loadScript(`data/course-hsk${n}.js?v=${VERSION}`));

  /* ================================================================ icons */
  const ICON = {
    speaker: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/></svg>',
    trophy: '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7"/></svg>',
    flame: '<svg viewBox="0 0 24 24"><path class="flame" d="M12 2.5c1.2 3.6 5.5 5.6 5.5 10.6a5.5 5.5 0 0 1-11 0c0-2.4 1.1-4.1 2.5-5.4.2 1.8 1.1 2.9 2.4 3.4-.9-3.1-.3-6 .6-8.6z"/></svg>',
    undo: '<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    flip: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z"/></svg>',
    bulb: '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21.5h4"/><path d="M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.6.5 1 1.2 1 2V16h5.6v-.2c0-.8.4-1.5 1-2A6.5 6.5 0 0 0 12 2.5z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
    map: '<svg viewBox="0 0 24 24"><path d="M3.5 6.5l5.5-2.5 6 2.5 5.5-2.5v13.5l-5.5 2.5-6-2.5-5.5 2.5z"/><path d="M9 4v13.5M15 6.5V20"/></svg>',
  };
  const enso = () => '<svg class="enso" viewBox="0 0 200 200"><path pathLength="1" d="M100 18a82 82 0 1 1-58 24"/></svg>';

  /* ================================================================ state (localStorage) */
  const KEY = 'mo-app-v2';
  const detectLang = () => ((navigator.language || '').toLowerCase().startsWith('it') ? 'it' : 'en');
  const fresh = () => ({ v: 2, lang: null, theme: 'auto', goal: 30, rate: 0.85, xp: 0, days: {}, done: {}, cards: {},
    written: {}, grammar: {}, dialogs: {}, stats: { quiz: [0, 0], listen: [0, 0] }, toneHits: 0, level: 1, levels: [1] });
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.v === 2) return Object.assign(fresh(), s);
      const old = JSON.parse(localStorage.getItem('mo-demo-v1'));   // keep language and theme of the demo
      if (old) return Object.assign(fresh(), { lang: old.lang || null, theme: old.theme || 'auto' });
    } catch (e) { /* unreadable storage: start fresh */ }
    return fresh();
  }
  let S = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode: no persistence */ } };
  const firstRun = !S.lang;
  if (firstRun) S.lang = detectLang();
  Mo.lang = S.lang;

  const todayXp = () => S.days[dayKey()] || 0;
  const addXp = n => { S.xp += n; S.days[dayKey()] = todayXp() + n; save(); };
  const isDone = id => !!S.done[id];
  const markDone = (id, acc) => { S.done[id] = { acc, at: Date.now() }; save(); };
  const currentNode = () => PATH.find(n => !isDone(n.id));
  const learned = () => Object.keys(S.cards).filter(w => WORDS[w]);   // words of the loaded levels
  const dueWords = (now = Date.now()) => learned().filter(w => S.cards[w].due <= now).sort((a, b) => S.cards[a].due - S.cards[b].due);
  const rateWord = (w, grade) => { S.cards[w] = SRS.review(S.cards[w], grade); };
  const mean = w => tr({ it: WORDS[w].it, en: WORDS[w].en });
  const sentence = id => SENTENCES[id];
  /* link to the Tatoeba page of a sentence taken from Tatoeba (attribution, CC BY 2.0 FR) */
  const exSrc = ex => (ex && ex.src && ex.src.tatoeba
    ? `<a class="ex-src" href="https://tatoeba.org/sentences/show/${+ex.src.tatoeba}" target="_blank" rel="noopener">${t('tatoeba_link')} · #${+ex.src.tatoeba}</a>` : '');
  const sentTr = s => (Mo.lang === 'en' ? s.en : s.it);

  /* ================================================================ pinyin display */
  const pyHTML = p => p.split(' ').map(w =>
    `<span class="pyw">${w.split('|').map(s => `<span class="t${PY.toneOf(s)}">${esc(s)}</span>`).join('')}</span>`).join('');
  const sizeBy = (w, a) => a[Math.min([...w].length, a.length) - 1];

  /* ================================================================ audio (system voice) */
  /* tts.ok: speech can be tried. Safari on iPhone/iPad often lists no voices at all (and never fires
     voiceschanged), yet speaks Chinese when the utterance only says lang = zh-CN. So an empty voice list
     still counts as ok; only a list without any Chinese voice means there is none. */
  const tts = { voice: null, ok: false, u: null };
  const hasTTS = 'speechSynthesis' in window;
  function chooseVoice() {
    if (!hasTTS) return;
    const vs = speechSynthesis.getVoices();
    tts.voice = vs.find(v => /zh[-_]CN/i.test(v.lang) && /xiaoxiao|natural|online/i.test(v.name))
      || vs.find(v => /zh[-_]CN/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang)) || null;
    tts.ok = !!tts.voice || !vs.length;
  }
  function initVoices() {
    if (!hasTTS) return;
    chooseVoice();
    speechSynthesis.addEventListener('voiceschanged', chooseVoice);
    /* iOS speaks only after a first utterance started by a tap: unlock it with a silent one */
    const unlock = () => {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0; u.lang = 'zh-CN';
      speechSynthesis.speak(u);
      if (!tts.voice) chooseVoice();
    };
    addEventListener('pointerdown', unlock, { once: true, capture: true });
  }
  function say(text, btn) {
    if (!hasTTS) return false;
    if (!tts.voice) chooseVoice();
    if (!tts.ok) return false;
    /* play through the iOS silent switch (Safari 16.4+) */
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* not supported */ }
    /* Safari drops an utterance queued right after cancel(): cancel only when something is playing */
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN'; u.rate = S.rate;
    if (tts.voice) u.voice = tts.voice;
    tts.u = u;   // keep a reference: Safari can garbage-collect it and skip onend
    if (btn) {
      btn.classList.add('playing');
      const off = () => btn.classList.remove('playing');
      u.onend = off; u.onerror = off; setTimeout(off, 4000);
    }
    speechSynthesis.speak(u);
    return true;
  }
  const speakBtn = (cls = '') => `<button class="speak ${cls}" aria-label="${t('listen')}">${ICON.speaker}</button>`;

  /* ================================================================ theme and language */
  const darkMQ = matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    const th = S.theme === 'auto' ? (darkMQ.matches ? 'dark' : 'light') : S.theme;
    document.documentElement.dataset.theme = th;
    $('meta[name=theme-color]').content = th === 'dark' ? '#141311' : '#F6F3EC';
  }
  darkMQ.addEventListener('change', applyTheme);
  function applyLang() {
    Mo.lang = S.lang;
    document.documentElement.lang = S.lang;
    $$('[data-i18n]').forEach(e => { e.innerHTML = t(e.dataset.i18n); });
    $$('[data-i18n-aria]').forEach(e => e.setAttribute('aria-label', t(e.dataset.i18nAria)));
    movePill();
  }

  /* ================================================================ navigation */
  const screensEl = $('#screens');
  let cur = null;
  function show(name, builder, opts = {}) {
    const node = builder(opts);
    node.classList.add('screen');
    $$('[data-s]', node).forEach((e, i) => e.style.setProperty('--i', Math.min(i, 12)));
    screensEl.appendChild(node);
    const old = cur;
    cur = { node, name, opts };
    app.classList.toggle('immersive', !!opts.immersive);
    if (!opts.immersive) setTab(opts.tab || name);
    hideSheet();
    closeModal();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      node.classList.add('active');
      if (node._mounted) node._mounted();
    }));
    if (old) {
      if (old.node._cleanup) old.node._cleanup();
      old.node.classList.remove('active');
      old.node.classList.add('leave');
      setTimeout(() => old.node.remove(), 380);
    }
  }
  const TABS = { home: Home, dict: Dict, dialogs: Dialogs, chars: Chars, profile: Profile };
  const go = (name, opts) => show(name, TABS[name], opts);
  const openReview = () => show('review', Review, { tab: 'home' });   // reached from the Learn page
  function setTab(name) {
    $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    movePill();
  }
  function movePill() {
    const a = $('.tab.active'), pill = $('#tabPill');
    if (!a) return;
    pill.style.width = a.offsetWidth + 'px';
    pill.style.transform = `translateX(${a.offsetLeft}px)`;
  }
  $$('.tab').forEach(b => b.addEventListener('click', () => { if (!cur || cur.name !== b.dataset.tab) go(b.dataset.tab); }));
  addEventListener('resize', movePill);

  /* ================================================================ toast, feedback sheet, modal, confetti */
  let toastTimer;
  function toast(msg) {
    const tt = $('#toast');
    tt.innerHTML = msg;
    tt.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => tt.classList.remove('show'), 2400);
  }
  function showSheet(ok, title, detail, onNext) {
    const s = $('#sheet');
    s.className = 'sheet ' + (ok ? 'ok' : 'ko');
    s.innerHTML = `<div class="row"><div class="badge">${ok ? ICON.check : ICON.x}</div>
      <div><h3>${title}</h3><div class="det">${detail}</div></div></div>
      <button class="btn block ${ok ? 'jade' : 'primary'}">${t('continue')}</button>`;
    requestAnimationFrame(() => s.classList.add('show'));
    $('button', s).onclick = () => { hideSheet(); onNext(); };
  }
  function hideSheet() { $('#sheet').classList.remove('show'); }

  function openModal(html, onMount) {
    const m = $('#modal');
    m.innerHTML = `<div class="modal-bg"></div><div class="modal" role="dialog" aria-modal="true">
      <button class="icon-btn modal-close" aria-label="${t('close')}">${ICON.close}</button>${html}</div>`;
    m.classList.add('show');
    $('.modal-bg', m).onclick = closeModal;
    $('.modal-close', m).onclick = closeModal;
    if (onMount) onMount($('.modal', m));
  }
  function closeModal() { const m = $('#modal'); if (m) m.classList.remove('show'); }

  function confetti() {
    const c = $('#confetti'), ctx = c.getContext('2d'), dpr = devicePixelRatio || 1;
    const W = c.clientWidth, H = c.clientHeight;
    c.width = W * dpr; c.height = H * dpr; ctx.scale(dpr, dpr);
    const cs = getComputedStyle(document.documentElement);
    const colors = ['--cinnabar', '--gold', '--jade', '--t4', '--t2'].map(v => cs.getPropertyValue(v).trim());
    const P = Array.from({ length: 150 }, () => ({
      x: W / 2 + (Math.random() - 0.5) * 80, y: H * 0.38, vx: (Math.random() - 0.5) * 13, vy: -Math.random() * 15 - 4,
      w: 6 + Math.random() * 6, h: 8 + Math.random() * 9, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: pick(colors),
    }));
    const t0 = performance.now();
    (function frame(now) {
      const dt = now - t0;
      ctx.clearRect(0, 0, W, H);
      for (const p of P) {
        p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.globalAlpha = Math.max(0, 1 - dt / 2600);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)));
        ctx.restore();
      }
      if (dt < 2600) requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
    })(t0);
  }
  function countUp(node, to, dur, fmt) {
    const t0 = performance.now();
    const f = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      node.textContent = fmt(Math.round(to * e));
      if (k < 1) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }
  const fmtInterval = ms => {
    const m = ms / SRS.MINUTE, h = m / 60, d = h / 24;
    if (h < 1) return t('iv_min', Math.max(1, Math.round(m)));
    if (d < 1) return t('iv_h', Math.round(h));
    if (d < 31) return t('iv_d', Math.round(d));
    if (d < 365) return t('iv_mo', Math.round(d / 30));
    return t('iv_y', Math.round(d / 365));
  };
  const fmtWhen = ms => {
    const m = Math.max(1, Math.round(ms / SRS.MINUTE));
    if (m < 60) return t('in_minutes', m);
    if (m < 60 * 24) return t('in_hours', Math.round(m / 60));
    return t('in_days', Math.round(m / 1440));
  };

  /* ================================================================ word detail */
  function openWord(w) {
    const d = WORDS[w], ex = d.ex && sentence(d.ex), lesson = LESSON[d.lesson];
    openModal(`<div class="wd">
        <div class="wd-head"><span class="han wd-han">${w}</span>${speakBtn()}</div>
        <div class="py pyl">${pyHTML(d.p)}</div>
        <div class="wd-mean">${esc(mean(w))}</div>
        ${ex ? `<div class="example"><div class="ex-row"><div class="zh">${ex.zh}</div>${speakBtn('sm')}</div>
          <div class="pyx">${esc(ex.py)}</div><div class="itx">${esc(sentTr(ex))}</div>${exSrc(ex)}</div>` : ''}
        <div class="wd-chars">${[...w].map(ch => `<button class="chip-btn han" data-ch="${ch}">${ch}<small>${t('open_char')}</small></button>`).join('')}</div>
        <p class="muted small wd-lesson">${t('lesson_of', ...(lesson.id.match(/\d+/g) || [lesson.id, '']))} · ${esc(tr(lesson.title))}</p>
      </div>`, m => {
      const [b1, b2] = $$('.speak', m);
      b1.onclick = () => say(w, b1);
      if (b2) b2.onclick = () => say(ex.zh, b2);
      $$('.chip-btn', m).forEach(b => b.onclick = () => openChar(b.dataset.ch, [...w]));
      say(w, b1);
    });
  }

  function openCredits() {
    openModal(`<div class="credits"><h2>${t('credits')}</h2><p class="muted">${t('credits_intro')}</p>
      ${t('credits_list').map(([h, p]) => `<div class="credit-item"><b>${esc(h)}</b><p>${esc(p)}</p></div>`).join('')}
      <p class="muted small">Mò ${VERSION}</p></div>`);
  }

  /* ================================================================ first launch: language */
  function LangPick() {
    const sug = S.lang;
    const opt = (l, han, py, name, desc) => `<button class="lp-opt ${l === sug ? 'suggested' : ''}" data-l="${l}" data-s>
        <span class="lp-badge"><span class="han">${han}</span></span>
        <span class="lp-txt"><b>${name}</b><span>${desc}</span><span class="py">${pyHTML(py)}</span></span>${ICON.arrow}
      </button>`;
    const node = el(`<section class="langpick">
      <div class="lp-mark" data-s>${enso()}<span class="han">文</span></div>
      <div class="eyebrow" data-s><span class="han">选择语言</span> · Lingua · Language</div>
      <h1 data-s>Scegli la lingua<br><span class="muted">Choose your language</span></h1>
      <div class="lp-opts">
        ${opt('it', '意', 'Yì|dà|lì|yǔ', 'Italiano', 'L’app sarà in italiano')}
        ${opt('en', '英', 'Yīng|yǔ', 'English', 'The app will be in English')}
      </div>
      <p class="lp-foot muted" data-s>Puoi cambiarla dal Profilo · You can change it in Profile</p>
    </section>`);
    $$('.lp-opt', node).forEach(b => b.onclick = () => {
      if (node.dataset.chosen) return;
      node.dataset.chosen = '1';
      b.classList.add('chosen');
      S.lang = b.dataset.l; save(); applyLang();
      vibrate(15);
      setTimeout(() => go('home'), 450);
    });
    return node;
  }

  /* ================================================================ HOME / PATH */
  function greeting() {
    const h = new Date().getHours(), g = t('greet');
    return h < 12 ? ['早上好', g[0]] : h < 18 ? ['下午好', g[1]] : ['晚上好', g[2]];
  }
  const nodeTitle = n => (n.type === 'tones' ? t('tones_lesson') : n.type === 'review' ? t('review_node')
    : n.type === 'final' ? t('final_node', levelName(LEVEL)) : tr(n.lesson.title));
  const nodeChar = n => (n.type === 'tones' ? '声' : n.type === 'final' ? '完' : n.type === 'review' ? UNIT[n.unit].icon : n.lesson.words[0][0]);
  function openNode(n) {
    if (n.type === 'tones') show('tones', Tones, { tab: 'home' });   // the tone trainer opens from the path
    else show('lesson', Lesson, { immersive: true, mode: n.type, node: n });
  }

  /* Map of a long list (the path of Learn, the dialogues of a level): a "Map" button in a .path-bar,
     a floating .map-fab shown once the bar is scrolled past, and a sheet listing every row.
     Tapping a row closes the sheet and scrolls `node` to target(id). */
  function mapNav(node, { title, sub, pct, nowId, rows, target }) {
    $('.path-bar .units-done', node).textContent = sub;
    const jump = id => {
      const el = target(id);
      if (!el) return;
      const dy = el.getBoundingClientRect().top - node.getBoundingClientRect().top - 12;
      node.scrollTo({ top: node.scrollTop + dy, behavior: Math.abs(dy) < 4000 ? 'smooth' : 'instant' });   // long lists: no long glide
    };
    const open = () => openModal(`<div class="roadmap"><h2>${esc(title)}</h2>
      <p class="muted">${esc(sub)}</p>
      <div class="rm-bar"><i style="width:${Math.round(pct * 100)}%"></i></div>
      ${nowId ? `<button class="btn primary block rm-now">${t('roadmap_now')} ${ICON.arrow}</button>` : ''}
      <div class="rm-list">${rows.map(r => `<button class="rm-row ${r.st}" data-u="${r.id}"><span class="rm-icon han">${r.icon}</span>
          <span class="rm-txt">${r.small ? `<small>${esc(r.small)}</small>` : ''}<b>${esc(r.name)}</b></span>
          <span class="rm-count">${r.st === 'done' ? ICON.check : r.count}</span></button>`).join('')}</div></div>`, m => {
      $$('.rm-row', m).forEach(b => b.onclick = () => { closeModal(); jump(b.dataset.u); });
      const now = $('.rm-now', m);
      if (now) now.onclick = () => { closeModal(); jump(nowId); };
      const curRow = $('.rm-row.current', m);
      if (curRow) m.scrollTop = curRow.offsetTop - m.clientHeight / 2;
    });
    const fab = $('.map-fab', node), bar = $('.path-bar', node);
    $('.map-btn', node).onclick = fab.onclick = open;
    node.onscroll = () => fab.classList.toggle('show', node.scrollTop > bar.offsetTop);
  }
  const mapBar = label => `<div class="path-bar" data-s><div><b>${label}</b><span class="units-done"></span></div>
        <button class="chip map-btn">${ICON.map}${t('roadmap')}</button></div>`;
  const mapFab = () => `<button class="map-fab" aria-label="${t('roadmap')}" tabindex="-1">${ICON.map}</button>`;

  function Home() {
    const [zh, hi] = greeting();
    const nl = currentNode();
    const goal = S.goal, today = todayXp(), pct = Math.min(1, today / goal);
    const due = dueWords().length;
    const streak = Mo.activity.streak(S.days);
    const nextLevel = LEVELS.find(n => n > LEVEL && READY.includes(n));   // offered when this level is finished
    const unitLabel = n => (n.unit === 'u0' ? t('unit0') : n.unit === 'final' ? t('final_unit')
      : `${t('unit', n.unit.slice(1))} · ${esc(tr(UNIT[n.unit].title))}`);
    const node = el(`<section>
      <header class="top" data-s>
        <div><div class="eyebrow"><span class="han">${zh}</span> · ${hi}</div><h1>${S.xp ? t('home_title') : t('home_title_new')}</h1></div>
        <div class="top-chips">
          <button class="chip level-chip" aria-label="${t('level_pick')}">HSK ${levelName(LEVEL)}</button>
          <div class="chip" title="${t('streak_title')}">${ICON.flame}${streak}</div>
        </div>
      </header>
      <div class="card today" data-s>
        <div class="ring"><svg viewBox="0 0 70 70"><circle class="bg" cx="35" cy="35" r="29"/><circle class="fg" cx="35" cy="35" r="29" pathLength="1"/></svg><div class="val">${Math.round(pct * 100)}%</div></div>
        <div class="txt"><b>${t('goal')}</b><span>${today} / ${goal} XP · ${pct >= 1 ? t('goal_done') : t('goal_left', goal - today)}</span></div>
      </div>
      ${due ? `<button class="card due-card" data-s><span class="due-n">${due}</span><span class="due-txt">${t('due_cta', due)}</span><span class="go-sm">${t('due_go')} ${ICON.arrow}</span></button>`
        : `<button class="card due-card idle" data-s><span class="due-n han">复</span><span class="due-txt">${t('review')}<small>${t('review_card_sub', 0)}</small></span><span class="go-sm">${ICON.arrow}</span></button>`}
      <div class="hero" data-s role="button" tabindex="0">
        <div class="hero-mark">${enso()}<span class="han" style="font-size:52px">${nl ? nodeChar(nl) : '完'}</span></div>
        <div class="meta">
          <div class="eyebrow">${nl ? unitLabel(nl) : t('path_done')}</div>
          <h2>${nl ? esc(nodeTitle(nl)) : t('all_done', levelName(LEVEL))}</h2>
          <span class="go">${nl ? (S.xp ? t('continue') : t('start')) : nextLevel ? t('next_level', levelName(nextLevel)) : t('review_cta')} ${ICON.arrow}</span>
        </div>
      </div>
      ${mapBar(t('roadmap_path'))}
      <div class="path"></div>
      ${mapFab()}
    </section>`);

    const path = $('.path', node);
    const offsets = [0, 52, 0, -52];
    let k = 0;
    const groups = (LEVEL === 1 ? [{ id: 'u0', title: t('unit0'), sub: t('unit0_sub'), icon: '声' }] : [])
      .concat(COURSE.units.map(u => ({ id: u.id, num: t('unit', u.id.slice(1)), name: tr(u.title), title: `${t('unit', u.id.slice(1))} · ${tr(u.title)}`, sub: tr(u.goal), icon: u.icon })))
      .concat([{ id: 'final', title: t('final_unit'), sub: t('final_sub', Object.keys(COURSE.words).length), icon: '完' }]);
    groups.forEach(g => {
      const nodes = PATH.filter(n => n.unit === g.id);
      const done = nodes.filter(n => isDone(n.id)).length;
      Object.assign(g, { done, total: nodes.length, current: nodes.includes(nl) });
      const unit = el(`<div class="unit" data-s data-u="${g.id}">
        <div class="unit-head"><div class="unit-icon han">${g.icon}</div>
          <div class="unit-meta"><h2>${esc(g.title)}</h2><div class="sub">${esc(g.sub)}</div></div>
          <span class="count">${done}/${nodes.length}</span></div>
        <div class="nodes"></div></div>`);
      nodes.forEach(n => {
        const st = isDone(n.id) ? 'done' : n === nl ? 'current' : 'locked';
        const special = n.type === 'review' ? ICON.star : n.type === 'final' ? ICON.trophy : null;
        const inner = st === 'done' ? ICON.check : st === 'locked' ? (special || ICON.lock) : (special || `<span class="han">${nodeChar(n)}</span>`);
        const w = el(`<div class="node-wrap" style="--x:${offsets[k++ % 4]}px">
          ${st === 'current' ? `<span class="bubble">${S.xp ? t('continue') : t('start')}</span>` : ''}
          <button class="node ${st} ${n.type}" aria-label="${esc(nodeTitle(n))}">${inner}</button>
          <span class="node-label">${esc(nodeTitle(n))}</span></div>`);
        $('.node', w).onclick = e => {
          if (st === 'locked') {
            const b = e.currentTarget; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
            toast(t('locked')); vibrate(20);
          } else openNode(n);
        };
        $('.nodes', unit).appendChild(w);
      });
      path.appendChild(unit);
    });

    /* map: every unit of the level in one sheet; tapping one scrolls the path to it */
    const unitsDone = groups.filter(g => g.done === g.total).length;
    mapNav(node, {
      title: t('roadmap_title', levelName(LEVEL)), sub: t('roadmap_sub', unitsDone, groups.length),
      pct: unitsDone / groups.length, nowId: nl && nl.unit, target: id => $(`.unit[data-u="${id}"]`, node),
      rows: groups.map(g => {
        const st = g.done === g.total ? 'done' : g.current ? 'current' : '';
        return { id: g.id, icon: g.icon, small: g.num, name: g.num ? g.name : g.title, st, count: st === 'done' ? '' : `${g.done}/${g.total}` };
      }),
    });

    const hero = $('.hero', node);
    hero.onclick = () => (nl ? openNode(nl) : nextLevel ? setLevel(nextLevel) : openReview());
    hero.onkeydown = e => { if (e.key === 'Enter') hero.onclick(); };
    $('.due-card', node).onclick = openReview;
    $('.level-chip', node).onclick = () => openLevelPicker();
    node._mounted = () => { $('.ring .fg', node).style.strokeDashoffset = String(1 - pct); };
    return node;
  }

  /* ================================================================ LESSON / QUIZ ENGINE
     modes: lesson (new words), review (unit review), final (HSK 1 test), practice (free practice) */
  function distract(w, n) {
    const d = WORDS[w];
    const ok = x => x !== w && mean(x) !== mean(w) && PY.normalize(WORDS[x].p) !== PY.normalize(d.p);
    const len = [...w].length;
    const same = shuffle(ALL.filter(x => ok(x) && [...x].length === len));
    const other = shuffle(ALL.filter(x => ok(x) && [...x].length !== len));
    return [...same, ...other].slice(0, n);
  }
  const wordsOnly = s => s.tok.filter(x => WORDS[x] || /^\d+$/.test(x));
  const composable = s => { const n = wordsOnly(s).length; return n >= 3 && n <= 7; };
  function sentenceSteps(ids, nChoose, nCompose) {
    const pool = shuffle(ids.map(sentence).filter(Boolean));
    const steps = pool.slice(0, nChoose).map(s => ({ k: 'sentence', s: s.id }));
    const used = new Set(steps.map(x => x.s));
    pool.filter(s => !used.has(s.id) && composable(s)).slice(0, nCompose).forEach(s => steps.push({ k: 'compose', s: s.id }));
    return steps;
  }
  function lessonSteps(l) {
    const steps = [], words = l.words;
    for (let i = 0; i < words.length; i += 2) {
      const chunk = words.slice(i, i + 2);
      chunk.forEach(w => steps.push({ k: 'learn', w }));
      shuffle(chunk).forEach(w => steps.push({ k: pick(['meaning', 'listen']), w }));
    }
    l.grammar.forEach(g => steps.push({ k: 'grammar', g }));
    const mix = ['hanzi', 'tone', 'meaning', 'listen'];
    shuffle(words).forEach((w, i) => steps.push({ k: mix[i % mix.length], w }));
    return steps.concat(sentenceSteps(l.sentences, 2, 1));
  }
  function quizSteps(words, n, sentIds, nChoose, nCompose) {
    const types = ['meaning', 'hanzi', 'listen', 'tone'];
    const steps = shuffle(words).slice(0, n).map((w, i) => ({ k: types[i % types.length], w }));
    return shuffle(steps.concat(sentenceSteps(sentIds || [], nChoose, nCompose)));
  }

  function Lesson({ mode, node: pathNode }) {
    const lesson = mode === 'lesson' ? pathNode.lesson : null;
    let steps, words;
    if (mode === 'lesson') { words = lesson.words; steps = lessonSteps(lesson); }
    else if (mode === 'review') { words = pathNode.words; steps = quizSteps(words, 12, UNIT[pathNode.unit].lessons.flatMap(l => l.sentences), 2, 1); }
    else if (mode === 'final') { words = pathNode.words; steps = quizSteps(words, 30, COURSE.units.flatMap(u => u.lessons.flatMap(l => l.sentences)), 3, 2); }
    else { words = shuffle(learned()).slice(0, 10); steps = quizSteps(words, 10, [], 0, 0); }
    const scored = mode !== 'lesson';
    let idx = 0, correct = 0, answered = 0, gained = 0;
    const mistakes = {};
    const t0 = Date.now();
    const node = el(`<section class="lesson">
      <div class="lesson-top">
        <button class="icon-btn close" aria-label="${t('close')}">${ICON.close}</button>
        <div class="progress"><i></i></div>
        <div class="xp-chip">+0 XP</div>
      </div>
      <div class="stage"></div>
    </section>`);
    const stage = $('.stage', node), bar = $('.progress i', node), xpEl = $('.xp-chip', node);
    $('.close', node).onclick = () => go('home');

    function render() {
      bar.style.width = (idx / steps.length) * 100 + '%';
      const old = $('.step', stage);
      const make = () => {
        stage.innerHTML = '';
        const s = steps[idx];
        stage.appendChild(s ? STEP[s.k](s) : finish());
        node.scrollTop = 0;
      };
      if (old) { old.classList.add('out'); setTimeout(make, 220); } else make();
    }
    const next = () => { idx++; render(); };

    function answer(ok, s) {
      answered++;
      S.stats.quiz[0]++;
      if (ok) S.stats.quiz[1]++;
      if (s.k === 'listen' && tts.ok) { S.stats.listen[0]++; if (ok) S.stats.listen[1]++; }
      if (ok) {
        correct++; gained += 10;
        xpEl.textContent = `+${gained} XP`;
        xpEl.classList.remove('bump'); void xpEl.offsetWidth; xpEl.classList.add('bump');
        vibrate(15);
      } else {
        vibrate([30, 40, 30]);
        if (s.w) mistakes[s.w] = (mistakes[s.w] || 0) + 1;
        if (!scored && !s.retry) steps.push({ ...s, retry: true });
      }
      let detail;
      if (s.w) detail = `<span class="han">${s.w}</span> <span class="py">${pyHTML(WORDS[s.w].p)}</span> · ${esc(mean(s.w))}`;
      else { const sn = sentence(s.s); detail = `<span class="han">${sn.zh}</span><br>${esc(sentTr(sn))}`; }
      showSheet(ok, ok ? pick(t('ok_titles')) : t('ko_title'), detail, next);
    }
    function wire(v, s) {
      const opts = $$('.opt', v), box = $('.opts', v);
      opts.forEach(b => b.onclick = () => {
        const ok = b.dataset.ok === '1';
        box.classList.add('locked');
        b.classList.add(ok ? 'correct' : 'wrong');
        if (!ok) opts.find(o => o.dataset.ok === '1').classList.add('correct');
        answer(ok, s);
      });
    }
    const hanOpts = (s, opts) => `<div class="opts grid2">${opts.map((w, i) =>
      `<button class="opt han-opt" data-ok="${w === s.w ? 1 : 0}" style="--i:${i}"><span class="k">${i + 1}</span>
        <span class="han" style="font-size:${sizeBy(w, [48, 40, 30])}px">${w}</span></button>`).join('')}</div>`;
    const sayOn = (v, text) => { const b = $('.speak', v); if (b) b.onclick = () => say(text, b); };

    const STEP = {
      learn(s) {
        const d = WORDS[s.w], ex = d.ex && sentence(d.ex);
        const v = el(`<div class="step">
          <span class="tag">${t('new_word')}</span>
          <div class="flip"><div class="flip-inner">
            <div class="face front">
              ${speakBtn()}
              <span class="han big ${[...s.w].length === 1 ? 'tianzi' : ''}" style="font-size:${sizeBy(s.w, [140, 108, 80])}px">${s.w}</span>
              <span class="hint">${ICON.flip} ${t('tap_flip')}</span>
            </div>
            <div class="face back">
              ${speakBtn()}
              <span class="han mid" style="font-size:${sizeBy(s.w, [56, 52, 44])}px">${s.w}</span>
              <span class="py pyl">${pyHTML(d.p)}</span>
              <span class="mean">${esc(mean(s.w))}</span>
              ${ex ? `<div class="example"><div class="zh">${ex.zh}</div><div class="pyx">${esc(ex.py)}</div><div class="itx">${esc(sentTr(ex))}</div>${exSrc(ex)}</div>` : ''}
            </div>
          </div></div>
          <button class="btn block primary next">${t('flip')}</button>
        </div>`);
        const flip = $('.flip', v), btn = $('.next', v);
        const turn = () => {
          flip.classList.toggle('on');
          btn.textContent = flip.classList.contains('on') ? t('got_it') : t('flip');
          if (flip.classList.contains('on') && ex) setTimeout(() => say(ex.zh), 500);
        };
        flip.onclick = e => { if (!e.target.closest('.speak, .ex-src')) turn(); };
        $$('.speak', v).forEach(b => b.onclick = () => say(s.w, b));
        btn.onclick = () => (flip.classList.contains('on') ? next() : turn());
        setTimeout(() => say(s.w, $('.speak', v)), 450);
        return v;
      },
      grammar(s) {
        const g = GRAMMAR[s.g], ex = sentence(g.ex);
        S.grammar[s.g] = 1; save();
        const v = el(`<div class="step">
          <span class="tag gtag">${t('grammar')} · ${esc(g.zh)}</span>
          <div class="card gcard">
            <h2>${esc(tr(g.title))}</h2>
            <p class="gexp">${esc(tr(g.explanation))}</p>
            <div class="example"><div class="ex-row"><div class="zh">${ex.zh}</div>${speakBtn('sm')}</div>
              <div class="pyx">${esc(ex.py)}</div><div class="itx">${esc(sentTr(ex))}</div>${exSrc(ex)}</div>
          </div>
          <button class="btn block primary next">${t('got_it')}</button>
        </div>`);
        sayOn(v, ex.zh);
        $('.next', v).onclick = next;
        setTimeout(() => say(ex.zh, $('.speak', v)), 500);
        return v;
      },
      meaning(s) {
        const opts = shuffle([s.w, ...distract(s.w, 3)]);
        const v = el(`<div class="step">
          <div class="prompt">${t('q_meaning')}</div>
          <div class="q-hero"><span class="han" style="font-size:${sizeBy(s.w, [104, 84, 64])}px">${s.w}</span>${speakBtn()}</div>
          <div class="opts">${opts.map((w, i) => `<button class="opt" data-ok="${w === s.w ? 1 : 0}" style="--i:${i}"><span class="k">${i + 1}</span>${esc(mean(w))}</button>`).join('')}</div>
        </div>`);
        sayOn(v, s.w);
        wire(v, s);
        return v;
      },
      hanzi(s) {
        const v = el(`<div class="step">
          <div class="prompt">${t('q_hanzi', esc(mean(s.w)))}</div>
          <div class="prompt-sub">${t('q_hanzi_sub')}</div>
          ${hanOpts(s, shuffle([s.w, ...distract(s.w, 3)]))}
        </div>`);
        wire(v, s);
        return v;
      },
      listen(s) {
        const voice = tts.ok;
        const v = el(`<div class="step">
          <div class="prompt">${voice ? t('q_listen') : t('q_read')}</div>
          <div class="prompt-sub">${voice ? t('q_listen_sub') : t('q_read_sub')}</div>
          <div class="q-hero">${voice ? speakBtn('xl') : `<span class="py pyl">${pyHTML(WORDS[s.w].p)}</span>`}</div>
          ${hanOpts(s, shuffle([s.w, ...distract(s.w, 3)]))}
        </div>`);
        if (voice) { const b = $('.speak', v); b.onclick = () => say(s.w, b); setTimeout(() => say(s.w, b), 400); }
        wire(v, s);
        return v;
      },
      tone(s) {
        const d = WORDS[s.w], right = PY.plain(d.p);
        const opts = shuffle([right, ...PY.variants(d.p, 3)]);
        const v = el(`<div class="step">
          <div class="prompt">${t('q_tone')}</div>
          <div class="prompt-sub">${t('q_tone_sub')}</div>
          <div class="q-hero"><span class="han" style="font-size:${sizeBy(s.w, [104, 84, 64])}px">${s.w}</span>${speakBtn()}</div>
          <div class="opts">${opts.map((o, i) => `<button class="opt py" data-ok="${o === right ? 1 : 0}" style="--i:${i}"><span class="k">${i + 1}</span>${esc(o)}</button>`).join('')}</div>
        </div>`);
        sayOn(v, s.w);
        wire(v, s);
        return v;
      },
      sentence(s) {
        const sn = sentence(s.s);
        const others = shuffle(Object.values(SENTENCES).filter(x => x.id !== sn.id && sentTr(x) !== sentTr(sn)
          && Math.abs(x.zh.length - sn.zh.length) < 6)).slice(0, 3);
        const opts = shuffle([sn, ...others]);
        const v = el(`<div class="step">
          <div class="prompt">${t('q_sentence')}</div>
          <div class="sent-card card"><div class="ex-row"><div class="sent-zh">${sn.zh}</div>${speakBtn('sm')}</div>
            <div class="pyx">${esc(sn.py)}</div></div>
          <div class="opts">${opts.map((o, i) => `<button class="opt" data-ok="${o === sn ? 1 : 0}" style="--i:${i}"><span class="k">${i + 1}</span>${esc(sentTr(o))}</button>`).join('')}</div>
        </div>`);
        sayOn(v, sn.zh);
        setTimeout(() => say(sn.zh, $('.speak', v)), 400);
        wire(v, s);
        return v;
      },
      compose(s) {
        /* each tile shows the word and its pinyin, so learners who cannot read hanzi yet can still build the sentence */
        const tileHTML = (w, attr, cls = '') => `<button class="tile ${cls}" data-w="${w}" ${attr}><span class="han">${w}</span>${WORDS[w] ? `<small class="py">${pyHTML(WORDS[w].p)}</small>` : ''}</button>`;
        const sn = sentence(s.s), target = wordsOnly(sn);
        const tiles = shuffle(target.map((w, i) => ({ w, i })));
        const v = el(`<div class="step">
          <div class="prompt">${t('q_compose')}</div>
          <div class="prompt-sub">${t('q_compose_sub', esc(sentTr(sn)))}</div>
          <div class="answer-line" aria-live="polite"></div>
          <div class="tiles">${tiles.map(x => tileHTML(x.w, `data-i="${x.i}"`)).join('')}</div>
          <div class="compose-actions"><button class="btn ghost clr">${t('clear_tiles')}</button><button class="btn primary chk" disabled>${t('check')}</button></div>
        </div>`);
        const line = $('.answer-line', v), chk = $('.chk', v);
        const chosen = [];
        const refresh = () => {
          line.innerHTML = chosen.map((b, k) => tileHTML(b.dataset.w, `data-k="${k}"`, 'placed')).join('');
          chk.disabled = chosen.length !== target.length;
          $$('.placed', line).forEach(p => p.onclick = () => { const b = chosen.splice(+p.dataset.k, 1)[0]; b.classList.remove('used'); refresh(); });
        };
        $$('.tiles .tile', v).forEach(b => b.onclick = () => {
          if (b.classList.contains('used')) return;
          b.classList.add('used'); chosen.push(b); refresh();
          say(b.dataset.w);
        });
        $('.clr', v).onclick = () => { chosen.splice(0).forEach(b => b.classList.remove('used')); refresh(); };
        chk.onclick = () => {
          const ok = chosen.map(b => b.dataset.w).join('') === target.join('');
          $$('.tile', v).forEach(b => { b.disabled = true; });
          line.classList.add(ok ? 'right' : 'wrong');
          say(sn.zh);
          answer(ok, s);
        };
        return v;
      },
    };

    function finish() {
      const acc = answered ? correct / answered : 1;
      const accPct = Math.round(acc * 100);
      const passed = !scored || mode === 'practice' || acc >= PASS;
      const xp = gained + (mode === 'lesson' ? 20 : passed ? 30 : 0);
      addXp(xp);
      const secs = Math.round((Date.now() - t0) / 1000);
      /* spaced repetition: every word met in the session gets a grade from its mistakes */
      const met = mode === 'lesson' ? words : [...new Set(steps.filter(s => s.w).map(s => s.w))];
      met.forEach(w => { if (mode === 'lesson' || S.cards[w]) rateWord(w, SRS.gradeFromMistakes(mistakes[w] || 0)); });
      if (passed && mode !== 'practice') markDone(pathNode.id, accPct);
      save();
      bar.style.width = '100%';
      const title = mode === 'lesson' || mode === 'practice' ? t('done_title') : passed ? t('passed') : t('failed');
      const sub = mode === 'lesson' ? `${esc(tr(lesson.title))} · ${t('new_words', words.length)}`
        : mode === 'review' ? t('review_title_unit') : mode === 'final' ? t('final_title', levelName(LEVEL)) : t('practice');
      const v = el(`<div class="step">
        <div class="done-wrap">
          <div class="done-mark">${enso()}<span class="han">${passed ? '好' : '再'}</span></div>
          <h1>${title}</h1>
          <p class="muted">${sub}</p>
          ${passed ? '' : `<p class="muted">${t('need', Math.round(PASS * 100))}</p>`}
          <div class="stats">
            <div class="stat gold"><b data-c="${xp}">0</b><span>XP</span></div>
            <div class="stat jade"><b data-c="${accPct}" data-f="%">0</b><span>${t('accuracy')}</span></div>
            <div class="stat ink"><b>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</b><span>${t('time')}</span></div>
          </div>
        </div>
        <div class="done-actions">
          ${passed ? '' : `<button class="btn ghost retry">${t('retry')}</button>`}
          <button class="btn primary cont">${t('continue')}</button>
        </div>
      </div>`);
      setTimeout(() => {
        if (passed) confetti();
        $$('[data-c]', v).forEach(b => countUp(b, +b.dataset.c, 900, x => x + (b.dataset.f || '')));
      }, 350);
      $('.cont', v).onclick = () => go('home');
      const r = $('.retry', v);
      if (r) r.onclick = () => show('lesson', Lesson, { immersive: true, mode, node: pathNode });
      return v;
    }

    render();
    node._cleanup = () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); };
    return node;
  }

  /* ================================================================ REVIEW (spaced repetition) */
  function Review() {
    const queue = dueWords().slice(0, 20);
    const total = queue.length;
    let doneN = 0;
    if (!total) {
      const known = learned();
      const nextDue = known.map(w => S.cards[w].due).sort((a, b) => a - b)[0];
      const node = el(`<section>
        <header class="top has-back" data-s><button class="icon-btn back-btn" aria-label="${t('back')}">${ICON.back}</button><div class="grow"><div class="eyebrow"><span class="han">复习</span> · ${t('review')}</div><h1>${t('review_title')}</h1></div></header>
        <div class="empty" data-s><span class="han">${known.length ? '完' : '学'}</span>
          <h2>${known.length ? t('review_done') : t('review_empty')}</h2>
          <p class="muted">${known.length ? t('next_due', fmtWhen(nextDue - Date.now())) : t('review_empty_sub')}</p></div>
        ${known.length >= 4 ? `<button class="card practice-card" data-s><span class="han">练</span><span class="pc-txt"><b>${t('practice')}</b><small class="muted">${t('practice_sub')}</small></span>${ICON.arrow}</button>` : ''}
      </section>`);
      const p = $('.practice-card', node);
      if (p) p.onclick = () => show('lesson', Lesson, { immersive: true, mode: 'practice' });
      $('.back-btn', node).onclick = () => go('home');
      return node;
    }
    const node = el(`<section>
      <header class="top has-back" data-s>
        <button class="icon-btn back-btn" aria-label="${t('back')}">${ICON.back}</button><div class="grow"><div class="eyebrow"><span class="han">复习</span> · ${t('review')}</div><h1>${t('review_title')}</h1></div>
        <div class="chip"><span class="left">${total}</span>&nbsp;${t('to_go')}</div>
      </header>
      <div class="progress" data-s><i></i></div>
      <div class="deck" data-s></div>
      <div class="rate dim" data-s>
        ${['again', 'hard', 'good', 'easy'].map((k, i) => `<button class="${k}" data-g="${i + 1}">${t(k)}<small></small></button>`).join('')}
      </div>
      <p class="notice" data-s>${t('review_note')}</p>
    </section>`);
    const deck = $('.deck', node), rate = $('.rate', node);
    $('.back-btn', node).onclick = () => go('home');

    function renderDeck() {
      deck.innerHTML = '';
      $('.left', node).textContent = total - doneN;
      $('.progress i', node).style.width = (doneN / total) * 100 + '%';
      rate.classList.add('dim');
      if (!queue.length) {
        rate.style.display = 'none';
        deck.innerHTML = `<div class="empty"><span class="han">完</span><h2>${t('review_done')}</h2></div>`;
        confetti();
        return;
      }
      const iv = SRS.preview(S.cards[queue[0]]);
      $$('.rate small', node).forEach((s, i) => { s.textContent = fmtInterval(iv[i]); });
      queue.slice(0, 3).forEach((w, d) => {
        const ex = WORDS[w].ex && sentence(WORDS[w].ex);
        const c = el(`<div class="rcard" style="--d:${d}">
          <span class="stamp l">${t('again')}</span><span class="stamp r">${t('good')}</span>
          <span class="han" style="font-size:${sizeBy(w, [110, 88, 64])}px">${w}</span>
          <div class="back"><span class="py pyl">${pyHTML(WORDS[w].p)}</span><span class="mean">${esc(mean(w))}</span>
            ${ex ? `<span class="rex han">${ex.zh}</span><span class="rex-tr">${esc(sentTr(ex))}</span>` : ''}</div>
          <span class="tap">${t('tap_flip')}</span>
        </div>`);
        deck.prepend(c);
      });
      bindTop();
    }
    function flipTop(card) {
      if (card.classList.contains('flipped')) return;
      card.classList.add('flipped');
      $('.tap', card).style.opacity = 0;
      rate.classList.remove('dim');
      say(queue[0]);
    }
    function decide(grade, card) {
      const dir = grade <= 2 ? -1 : 1;
      card.style.transition = 'transform .45s cubic-bezier(.2,.8,.2,1), opacity .4s';
      card.style.transform = `translate(${dir * 520}px, -40px) rotate(${dir * 24}deg)`;
      card.style.opacity = 0;
      const w = queue.shift();
      rateWord(w, grade);
      if (grade === 1) queue.push(w); else doneN++;
      addXp(2);
      vibrate(10);
      setTimeout(renderDeck, 320);
    }
    function bindTop() {
      const card = deck.lastElementChild;
      let sx = 0, sy = 0, dx = 0, dragging = false;
      const sl = $('.stamp.l', card), sr = $('.stamp.r', card);
      card.addEventListener('pointerdown', e => {
        try { card.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
        sx = e.clientX; sy = e.clientY; dx = 0; dragging = true; card.classList.add('dragging');
      });
      card.addEventListener('pointermove', e => {
        if (!dragging) return;
        dx = e.clientX - sx;
        card.style.transform = `translate(${dx}px, ${(e.clientY - sy) * 0.2}px) rotate(${dx / 18}deg)`;
        sl.style.opacity = Math.min(1, Math.max(0, -dx / 100));
        sr.style.opacity = Math.min(1, Math.max(0, dx / 100));
      });
      const up = () => {
        if (!dragging) return;
        dragging = false; card.classList.remove('dragging');
        if (Math.abs(dx) > 110) decide(dx > 0 ? 3 : 1, card);
        else {
          card.style.transform = ''; sl.style.opacity = 0; sr.style.opacity = 0;
          if (Math.abs(dx) < 6) flipTop(card);
        }
      };
      card.addEventListener('pointerup', up);
      card.addEventListener('pointercancel', up);
    }
    $$('.rate button', node).forEach(b => b.onclick = () => {
      const c = deck.lastElementChild;
      if (c && c.classList.contains('rcard')) decide(+b.dataset.g, c);
    });
    renderDeck();
    return node;
  }

  /* ================================================================ TONE TRAINER */
  const CURVES = { 1: 'M6 7 L54 7', 2: 'M6 21 L54 7', 3: 'M6 21 C 18 38, 32 38, 54 12', 4: 'M6 7 L54 34' };
  const curveSVG = n => `<svg viewBox="0 0 60 40"><line class="guide" x1="2" y1="7" x2="58" y2="7"/><line class="guide" x1="2" y1="34" x2="58" y2="34"/>
    <path class="c" pathLength="1" d="${CURVES[n]}" style="stroke:var(--t${n})"/></svg>`;
  function Tones() {
    let set, tone, locked = false, score = 0, total = 0, streak = 0, timer;
    const legend = TONES[0].chars.map(([ch, m], i) => [PY.markTone('ma', i + 1), i + 1, `${ch} ${tr(m)}`]);
    const node = el(`<section>
      <header class="top has-back" data-s>
        <button class="icon-btn back-btn" aria-label="${t('back')}">${ICON.back}</button>
        <div class="grow"><div class="eyebrow"><span class="han">声调</span> · ${t('trainer')}</div><h1>${t('tones_title')}</h1></div>
        <div class="chip" title="${t('in_a_row')}">${ICON.flame}<span class="sn">0</span></div>
      </header>
      <div class="card tone-card" data-s>
        <button class="listen-btn" aria-label="${t('listen_syl')}">${ICON.speaker}</button>
        <div class="syl"></div><div class="syl-sub"></div>
        <div class="tones4">${[1, 2, 3, 4].map(n => `<button class="tone-opt" data-t="${n}">${curveSVG(n)}<span>${t('tone_names')[n - 1]}</span></button>`).join('')}</div>
      </div>
      <div class="notice nv" data-s hidden>${t('no_voice')}</div>
      <div class="section-title" data-s><h2>${t('cheat')}</h2><span class="muted sc small">${t('correct_of', 0, 0)}</span></div>
      <div class="tone-legend" data-s>${legend.map(([p, n, m]) => `<div><b class="t${n}">${p}</b><span class="muted">${esc(m)}</span></div>`).join('')}</div>
    </section>`);
    const sylEl = $('.syl', node), sub = $('.syl-sub', node), grid = $('.tones4', node), lb = $('.listen-btn', node);
    const opts = $$('.tone-opt', node);
    function play() { if (!say(set.chars[tone - 1][0], lb)) $('.nv', node).hidden = false; }
    function round() {
      set = pick(TONES); tone = 1 + ((Math.random() * 4) | 0); locked = false;
      grid.classList.remove('locked');
      opts.forEach(o => o.classList.remove('correct', 'wrong'));
      sylEl.innerHTML = `${set.base}<span class="muted">?</span>`;
      sub.textContent = t('pick_tone');
      play();
    }
    lb.onclick = play;
    $('.back-btn', node).onclick = () => go('home');
    opts.forEach(o => o.onclick = () => {
      if (locked) return;
      locked = true; grid.classList.add('locked');
      const ok = +o.dataset.t === tone;
      total++;
      opts[tone - 1].classList.add('correct');
      if (!ok) o.classList.add('wrong');
      if (ok) { score++; streak++; S.toneHits++; addXp(2); vibrate(15); } else { streak = 0; vibrate([30, 40, 30]); }
      const unlocked = S.toneHits >= 10 && !isDone('u0-l1');
      if (unlocked) { markDone('u0-l1', 100); toast(t('tones_unlocked')); }
      save();
      const [ch, m] = set.chars[tone - 1];
      sylEl.innerHTML = `<span class="reveal t${tone}">${PY.markTone(set.base, tone)}</span>`;
      sub.innerHTML = `<span class="han">${ch}</span>${esc(tr(m))}`;
      $('.sn', node).textContent = streak;
      $('.sc', node).textContent = t('correct_of', score, total);
      if (streak && streak % 5 === 0) { confetti(); if (!unlocked) toast(t('streak_toast', streak)); }
      timer = setTimeout(round, ok ? 1300 : 2300);
    });
    node._mounted = round;
    node._cleanup = () => { clearTimeout(timer); if ('speechSynthesis' in window) speechSynthesis.cancel(); };
    return node;
  }

  /* ================================================================ CHARACTERS: catalogue */
  let charsReady = null;
  const ensureChars = () => charsReady || (charsReady = window.MO_CHARS ? Promise.resolve()
    : loadScript(`data/characters.js?v=${VERSION}`).catch(e => { charsReady = null; throw e; }));
  const strokeCache = {}, shardLoads = {};
  window.MO_STROKE_SHARD = data => Object.assign(strokeCache, data);
  function loadStrokes(ch) {
    if (strokeCache[ch]) return Promise.resolve(strokeCache[ch]);
    const key = (ch.codePointAt(0) >> 6).toString(16).padStart(4, '0');
    if (!shardLoads[key]) shardLoads[key] = loadScript(`data/strokes/${key}.js`).catch(e => { delete shardLoads[key]; throw e; });
    return shardLoads[key].then(() => { if (!strokeCache[ch]) throw new Error('no strokes for ' + ch); return strokeCache[ch]; });
  }
  const charInfo = ch => (window.MO_CHARS && window.MO_CHARS.info[ch]) || null;
  const charMean = info => (Mo.lang === 'it' && info[2] ? info[2] : info[1]);

  let charsScroll = 0, charsBand = 'hsk1';
  function Chars() {
    const node = el(`<section class="chars">
      <header class="top" data-s><div><div class="eyebrow"><span class="han">汉字</span> · ${t('chars_title')}</div><h1>${t('chars_title')}</h1></div>
        <span class="chip ccount"></span></header>
      <label class="search-wrap" data-s>${ICON.search}<input class="search" type="search" placeholder="${t('chars_search')}" aria-label="${t('search_label')}"></label>
      <div class="band-chips" data-s></div>
      <div class="cbody"><div class="loading"><span class="spinner"></span>${t('chars_loading')}</div></div>
    </section>`);
    const body = $('.cbody', node), input = $('.search', node);
    let io;
    ensureChars().then(build).catch(() => { body.innerHTML = `<p class="notice">${t('strokes_error')}</p>`; });

    function tile(ch) {
      const info = charInfo(ch);
      const py = info ? PY.plain(info[0]).split('/')[0] : '';
      return `<button class="ctile ${S.written[ch] ? 'done' : ''}" data-c="${ch}" aria-label="${ch} ${esc(py)}"><span class="han">${ch}</span><small>${esc(py)}</small></button>`;
    }
    function build() {
      const { bands, sections } = window.MO_CHARS;
      if (!bands.some(b => b.id === charsBand)) charsBand = bands[0].id;
      const label = b => (b.id === 'rare' ? t('band_other') : tr(b.title));
      const chips = $('.band-chips', node);
      chips.style.setProperty('--n', bands.length);
      chips.innerHTML = bands.map(b => `<button class="bchip" data-b="${b.id}">${esc(label(b))}</button>`).join('');
      const byId = Object.fromEntries(sections.map(s => [s.id, s]));
      $$('.bchip', node).forEach(b => b.onclick = () => {
        if (b.dataset.b === charsBand) return;
        charsBand = b.dataset.b; charsScroll = 0;
        showBand();
        node.scrollTo({ top: 0 });
      });
      function showBand() {
        if (io) io.disconnect();
        $$('.bchip', node).forEach(b => b.classList.toggle('on', b.dataset.b === charsBand));
        const secs = sections.filter(s => s.band === charsBand);
        $('.ccount', node).textContent = t('chars_count', secs.reduce((a, s) => a + [...s.chars].length, 0));
        const res = $('.cresults', node);
        body.innerHTML = `<div class="band">${secs.map(s => `<div class="csec" data-id="${s.id}">
          <div class="csec-head"><div><h3>${esc(tr(s.title))}</h3><span class="muted small">${esc(tr(s.sub))}</span></div>
            ${s.radicals ? `<span class="rad han">${s.radicals}</span>` : ''}</div>
          <div class="cgrid" style="min-height:${Math.min(Math.ceil([...s.chars].length / 5), 6) * 74}px"></div></div>`).join('')}</div>`;
        if (res) body.prepend(res);
        $('.band', body).hidden = !!input.value.trim();
        io = new IntersectionObserver(entries => entries.forEach(e => {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          renderSection(e.target, byId[e.target.dataset.id]);
        }), { root: node, rootMargin: '400px 0px' });
        $$('.csec', body).forEach(s => io.observe(s));
      }
      showBand();
      if (charsScroll) requestAnimationFrame(() => { node.scrollTop = charsScroll; });
    }
    const LIMIT = 30;
    function renderSection(secEl, s, all) {
      const chars = [...s.chars], grid = $('.cgrid', secEl);
      const shown = all || s.band === 'hsk1' ? chars : chars.slice(0, LIMIT);
      grid.innerHTML = shown.map(tile).join('');
      grid.style.minHeight = '';
      const more = $('.more-btn', secEl);
      if (more) more.remove();
      if (shown.length < chars.length) {
        const b = el(`<button class="btn ghost more-btn">${t('show_all', chars.length)}</button>`);
        b.onclick = () => renderSection(secEl, s, true);
        secEl.appendChild(b);
      }
    }
    function search(q) {
      const nq = PY.normalize(q), lq = q.trim().toLowerCase();
      $$('.band, .band-chips', node).forEach(e => { e.hidden = !!q.trim(); });
      let res = $('.cresults', node);
      if (!q.trim()) { if (res) res.remove(); return; }
      if (!res) { res = el('<div class="cresults"></div>'); body.prepend(res); }
      const info = window.MO_CHARS.info, out = [];
      for (const ch in info) {
        const [py, en, it] = info[ch];
        const pys = PY.normalize(py).split('/');
        if (q.includes(ch) || (nq && /^[a-z]+$/.test(nq) && pys.some(p => p === nq || (nq.length > 1 && p.startsWith(nq))))
          || (lq.length > 2 && ((en && en.toLowerCase().includes(lq)) || (it && it.toLowerCase().includes(lq))))) out.push(ch);
        if (out.length >= 150) break;
      }
      out.sort((a, b) => (info[a][4] || 9) - (info[b][4] || 9));
      res.innerHTML = `<p class="muted small">${out.length ? t('results', out.length) : t('no_results')}</p><div class="cgrid">${out.map(tile).join('')}</div>`;
    }
    let st;
    input.addEventListener('input', () => { clearTimeout(st); st = setTimeout(() => window.MO_CHARS && search(input.value), 160); });
    body.addEventListener('click', e => {
      const b = e.target.closest('.ctile');
      if (!b) return;
      charsScroll = node.scrollTop;
      openChar(b.dataset.c, $$('.ctile', b.closest('.cgrid')).map(x => x.dataset.c));
    });
    node._cleanup = () => { if (io) io.disconnect(); };
    return node;
  }
  function openChar(ch, list) {
    ensureChars().catch(() => {}).finally(() => show('char', CharView, { ch, list: list || [ch], tab: 'chars', immersive: true }));
  }

  /* ================================================================ CHARACTERS: writing view */
  let uidSeq = 0;
  function charSVG(data) {
    const id = 'mo' + (++uidSeq);
    const svg = el(`<svg class="pad-char" viewBox="0 0 1024 1024" aria-hidden="true">
      <defs>${data.s.map((s, i) => `<clipPath id="${id}-${i}"><path d="${s}"/></clipPath>`).join('')}</defs>
      <g transform="scale(1,-1) translate(0,-900)">
        <g class="outline">${data.s.map(s => `<path d="${s}"/>`).join('')}</g>
        <g class="fills">${data.s.map(s => `<path d="${s}"/>`).join('')}</g>
        <g class="sweeps">${data.m.map((m, i) => `<path clip-path="url(#${id}-${i})" d="M${m.map(q => q.join(' ')).join(' L')}"/>`).join('')}</g>
      </g>
      <g class="nums">${data.m.map((m, i) => `<g><circle cx="${m[0][0]}" cy="${900 - m[0][1]}" r="42"/><text x="${m[0][0]}" y="${900 - m[0][1]}">${i + 1}</text></g>`).join('')}</g>
    </svg>`);
    return {
      svg, n: data.s.length, medians: data.m, lens: data.m.map(Mo.strokes.polyLen), anims: new Set(),
      outline: $('.outline', svg), fills: $$('.fills path', svg), sweeps: $$('.sweeps path', svg), nums: $$('.nums > g', svg),
    };
  }
  function sweep(C, i, { dur = 500, color = 'cin', after = 'fill' } = {}) {
    const p = C.sweeps[i], len = C.lens[i] + 160;
    p.getAnimations().forEach(a => a.cancel());
    p.setAttribute('class', color);
    p.style.strokeDasharray = `${len} ${len}`;
    p.style.opacity = after === 'fade' ? 0.5 : 1;
    const a = p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: dur, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
    C.anims.add(a);
    return a.finished.then(() => {
      C.anims.delete(a);
      if (after === 'fill') { C.fills[i].classList.add('on'); p.style.opacity = 0; }
      else p.animate([{ opacity: 0.5 }, { opacity: 0 }], { duration: 600, delay: 250, fill: 'forwards' });
    }, () => {});
  }
  function resetChar(C) {
    if (!C) return;
    C.anims.forEach(a => a.cancel()); C.anims.clear();
    C.sweeps.forEach(p => { p.getAnimations().forEach(a => a.cancel()); p.style.opacity = 0; });
    C.fills.forEach(f => f.classList.remove('on'));
    C.nums.forEach(g => g.classList.remove('on'));
    C.svg.classList.remove('done');
  }

  function CharView({ ch, list }) {
    const pos0 = Math.max(0, list.indexOf(ch));
    const w0 = WORDS[ch];
    const info = charInfo(ch) || [w0 ? w0.p : '', w0 ? w0.en : '', w0 ? w0.it : null, 0, CHAR_LEVEL[ch] || 0];
    const inWords = ALL.filter(w => w.includes(ch));
    let C = null, mode = 'watch', mounted = false, strokes = [], curS = null, W = 0, fadeT = 0, playToken = 0;
    let trace = { k: 0, miss: 0, mistakes: 0, done: false };
    const showEnNote = Mo.lang === 'it' && !info[2] && info[1];
    const node = el(`<section class="charview">
      <div class="cv-top">
        <button class="icon-btn cv-back" aria-label="${t('back')}">${ICON.back}</button>
        <div class="cv-nav"><button class="icon-btn prev" aria-label="‹" ${pos0 > 0 ? '' : 'disabled'}>${ICON.back}</button>
          <span class="muted small">${pos0 + 1} / ${list.length}</span>
          <button class="icon-btn nxt" aria-label="›" ${pos0 < list.length - 1 ? '' : 'disabled'}>${ICON.next}</button></div>
      </div>
      <div class="cv-head" data-s>
        <span class="han cv-han">${ch}</span>
        <div class="cv-meta"><span class="py pyl">${pyHTML(info[0] || '')}</span>
          <span class="cv-mean">${esc(charMean(info) || '')}${showEnNote ? ` <small class="muted">(${t('meaning_en_only')})</small>` : ''}</span>
          <span class="cv-chips"><span class="chip-sm">${t('level', info[4])}</span>${info[3] ? `<span class="chip-sm">${t('n_strokes', info[3])}</span>` : ''}</span></div>
        ${speakBtn()}
      </div>
      <div class="seg modes" data-s>${['watch', 'trace', 'free'].map(m => `<button data-m="${m}" class="${m === mode ? 'on' : ''}">${t('mode_' + m)}</button>`).join('')}</div>
      <p class="pad-hint muted" data-s></p>
      <div class="pad-wrap" data-s>
        <svg class="pad-grid" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <line x1="0" y1="50" x2="100" y2="50" vector-effect="non-scaling-stroke"/><line x1="50" y1="0" x2="50" y2="100" vector-effect="non-scaling-stroke"/>
          <line x1="0" y1="0" x2="100" y2="100" vector-effect="non-scaling-stroke"/><line x1="100" y1="0" x2="0" y2="100" vector-effect="non-scaling-stroke"/>
        </svg>
        <div class="pad-char-slot"><div class="loading"><span class="spinner"></span>${t('strokes_loading')}</div></div>
        <canvas class="pad" aria-label="${t('pad')}"></canvas>
      </div>
      <div class="pad-info" data-s><span class="strokes"></span></div>
      <div class="pad-tools" data-s></div>
      <div class="section-title" data-s><h2>${t('stroke_order')}</h2></div>
      <div class="order" data-s></div>
      ${inWords.length ? `<div class="section-title" data-s><h2>${t('in_words')}</h2></div>
        <div class="wchips" data-s>${inWords.map(w => `<button class="chip-btn han" data-w="${w}">${w}<small>${esc(mean(w))}</small></button>`).join('')}</div>` : ''}
      <p class="credit muted" data-s>${t('strokes_credit')}</p>
    </section>`);
    const wrap = $('.pad-wrap', node), slot = $('.pad-char-slot', node), cv = $('.pad', node), ctx = cv.getContext('2d');
    const cssVar = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
    const ink = () => cssVar('--ink');
    const goTo = i => show('char', CharView, { ch: list[i], list, tab: 'chars', immersive: true });
    $('.cv-back', node).onclick = () => go('chars');
    $('.prev', node).onclick = () => goTo(pos0 - 1);
    $('.nxt', node).onclick = () => goTo(pos0 + 1);
    const sp = $('.cv-head .speak', node);
    sp.onclick = () => say(ch, sp);
    $$('.wchips .chip-btn', node).forEach(b => b.onclick = () => openWord(b.dataset.w));

    function seg(pts, i, color) {
      const p0 = pts[i - 2] || pts[i - 1], p1 = pts[i - 1], p2 = pts[i];
      ctx.strokeStyle = color; ctx.lineWidth = p2.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo((p0.x + p1.x) / 2, (p0.y + p1.y) / 2);
      ctx.quadraticCurveTo(p1.x, p1.y, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2); ctx.stroke();
    }
    function dot(p, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p.x, p.y, p.w / 2, 0, Math.PI * 2); ctx.fill(); }
    function redraw(color = ink()) {
      ctx.clearRect(0, 0, W, W);
      strokes.forEach(s => { dot(s[0], color); for (let i = 1; i < s.length; i++) seg(s, i, color); });
    }
    function clearInk() { clearTimeout(fadeT); fadeT = 0; strokes = []; redraw(); cv.classList.remove('fade'); }
    function fadeInk(bad) {
      if (bad) redraw(cssVar('--cinnabar'));
      cv.classList.add('fade');
      clearTimeout(fadeT);
      fadeT = setTimeout(clearInk, 300);
    }
    function size() {
      const dpr = devicePixelRatio || 1, nw = cv.getBoundingClientRect().width;
      if (!nw) return;
      if (W && nw !== W) { const k = nw / W; strokes.forEach(s => s.forEach(p => { p.x *= k; p.y *= k; p.w *= k; })); }
      W = nw;
      cv.width = W * dpr; cv.height = W * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redraw();
    }
    function status() {
      const s = $('.strokes', node);
      if (!C) { s.textContent = ''; return; }
      let txt, ok = false;
      if (mode === 'watch') txt = t('n_strokes', C.n);
      else if (mode === 'trace') { txt = trace.done ? t('trace_done', trace.mistakes) : t('stroke_k', trace.k + 1, C.n); ok = trace.done; }
      else { txt = t('strokes', strokes.length, C.n); ok = strokes.length === C.n; }
      s.textContent = txt;
      s.classList.toggle('ok', ok);
    }
    function renderTools() {
      const B = (cls, icon, label, kind = 'ghost') => `<button class="btn ${kind} ${cls}">${icon}${label}</button>`;
      $('.pad-tools', node).innerHTML =
        mode === 'watch' ? B('replay', ICON.play, t('replay')) + B('try', ICON.arrow, t('your_turn'), 'primary')
        : mode === 'trace' ? (trace.done
          ? B('restart', ICON.undo, t('restart')) + (pos0 < list.length - 1 ? B('next', ICON.arrow, t('next_char'), 'primary') : '')
          : B('hint', ICON.bulb, t('hint')) + B('restart', ICON.undo, t('restart')))
        : B('undo', ICON.undo, t('undo')) + B('guide', ICON.eye, t('guide')) + B('clear', ICON.trash, t('clear'));
    }
    async function playOrder(token) {
      resetChar(C);
      await wait(250);
      for (let i = 0; i < C.n; i++) {
        if (token !== playToken) return;
        C.nums[i].classList.add('on');
        await sweep(C, i, { dur: Math.max(420, C.lens[i] * 1.15), color: 'cin' });
        await wait(140);
      }
    }
    function setMode(m) {
      mode = m; playToken++;
      $$('.seg.modes button', node).forEach(b => b.classList.toggle('on', b.dataset.m === m));
      $('.pad-hint', node).textContent = t('hint_' + m);
      trace = { k: 0, miss: 0, mistakes: 0, done: false };
      clearInk();
      cv.classList.toggle('watching', m === 'watch');
      if (!C) return;
      resetChar(C);
      C.outline.classList.remove('off');
      renderTools(); status();
      if (m === 'watch') playOrder(playToken);
    }
    function hint() { if (C && !trace.done) sweep(C, trace.k, { dur: 650, color: 'cin', after: 'fade' }); }
    function judge(s) {
      const k = trace.k;
      const user = s.map(p => [(p.x * 1024) / W, 900 - (p.y * 1024) / W]);
      if (Mo.strokes.polyLen(user) < 14) { clearInk(); return; }
      if (Mo.strokes.strokeFit(user, C.medians[k]) < Mo.strokes.FIT_OK) {
        trace.k++; trace.miss = 0; vibrate(12);
        fadeInk(false);
        sweep(C, k, { dur: 240, color: 'ink' });
        if (trace.k === C.n) traceDone();
      } else {
        trace.mistakes++; trace.miss++; vibrate([30, 40, 30]);
        fadeInk(true);
        wrap.classList.add('bad'); setTimeout(() => wrap.classList.remove('bad'), 450);
        for (let j = k + 1; j < C.n; j++) if (Mo.strokes.strokeFit(user, C.medians[j]) < Mo.strokes.FIT_OK) { toast(t('wrong_order')); break; }
        if (trace.miss >= 2) hint();
      }
      status();
    }
    function traceDone() {
      trace.done = true;
      S.written[ch] = (S.written[ch] || 0) + 1;
      addXp(trace.mistakes ? 5 : 10);
      setTimeout(() => {
        C.svg.classList.add('done');
        toast(t('trace_done', trace.mistakes));
        if (!trace.mistakes) confetti();
        renderTools(); status();
      }, 320);
    }
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }; };
    cv.addEventListener('pointerdown', e => {
      if (!C) return;
      if (mode === 'watch') { setMode('watch'); return; }
      if (mode === 'trace' && trace.done) return;
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
      if (fadeT) clearInk();
      const p = pos(e); p.w = W * 0.05;
      curS = [p]; strokes.push(curS); dot(p, ink());
    });
    cv.addEventListener('pointermove', e => {
      if (!curS) return;
      const p = pos(e), last = curS[curS.length - 1];
      const d = Math.hypot(p.x - last.x, p.y - last.y);
      if (d < 1.5) return;
      const v = d / Math.max(1, p.t - last.t), base = W * 0.05;
      const target = Math.max(base * 0.4, Math.min(base * 1.2, base * (1.3 - v * 0.35)));
      p.w = last.w * 0.75 + target * 0.25;
      curS.push(p);
      seg(curS, curS.length - 1, ink());
    });
    const end = () => {
      if (!curS) return;
      const s = curS; curS = null;
      if (mode === 'trace') judge(s);
      else { status(); if (strokes.length === C.n) toast(t('strokes_ok')); }
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    $$('.seg.modes button', node).forEach(b => b.onclick = () => setMode(b.dataset.m));
    $('.pad-tools', node).addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || !C) return;
      const c = b.classList;
      if (c.contains('replay')) setMode('watch');
      else if (c.contains('try') || c.contains('restart')) setMode('trace');
      else if (c.contains('hint')) hint();
      else if (c.contains('next')) goTo(pos0 + 1);
      else if (c.contains('undo')) { strokes.pop(); redraw(); status(); }
      else if (c.contains('clear')) { strokes = []; redraw(); status(); }
      else if (c.contains('guide')) C.outline.classList.toggle('off');
    });

    const ro = new ResizeObserver(size);
    ro.observe(wrap);
    loadStrokes(ch).then(data => {
      C = charSVG(data);
      slot.replaceChildren(C.svg);
      $('.order', node).innerHTML = data.s.map((_, i) => `<svg viewBox="0 0 1024 1024" style="--i:${i}" aria-hidden="true">
        <g transform="scale(1,-1) translate(0,-900)">${data.s.map((s, j) => `<path class="${j < i ? 'd' : j === i ? 'c' : 'f'}" d="${s}"/>`).join('')}</g></svg>`).join('');
      if (mounted) setMode(mode);
    }).catch(() => { slot.innerHTML = `<p class="notice">${t('strokes_error')}</p>`; });
    setMode(mode);
    node._mounted = () => { mounted = true; if (C) setMode(mode); say(ch); };
    node._cleanup = () => { playToken++; resetChar(C); clearTimeout(fadeT); ro.disconnect(); };
    return node;
  }

  /* ================================================================ DIALOGUES (written conversations)
     data/dialogues.js (built by tools/build_dialogues.py) is loaded when the tab is first opened.
     The partner's lines appear as chat bubbles; for each of the learner's lines the screen shows what to
     say and the learner types it in hanzi or in pinyin (tones optional), checked by Mo.typed. */
  let dlgReady = null, dlgLevel = null, dlgStudy = null;   // dlgStudy: the study level dlgLevel was last set for
  const ensureDialogs = () => dlgReady || (dlgReady = window.MO_DIALOGUES ? Promise.resolve()
    : loadScript(`data/dialogues.js?v=${VERSION}`).catch(e => { dlgReady = null; throw e; }));
  const dlgLines = d => d.turns.filter(x => x.who === 'B').length;

  function Dialogs() {
    const node = el(`<section class="dialogs">
      <header class="top" data-s><div><div class="eyebrow"><span class="han">对话</span> · ${t('dlg_eyebrow')}</div><h1>${t('dlg_title')}</h1></div>
        <div class="top-chips"><button class="chip level-chip" aria-label="${t('level_pick')}"></button><span class="chip dcount"></span></div></header>
      <p class="muted dlg-intro" data-s>${t('dlg_intro')}</p>
      <div class="dbody"><div class="loading"><span class="spinner"></span>${t('dlg_loading')}</div></div>
    </section>`);
    const body = $('.dbody', node), lvlChip = $('.level-chip', node);
    ensureDialogs().then(build).catch(() => { body.innerHTML = `<p class="notice">${t('dlg_error')}</p>`; });
    function build() {
      const all = window.MO_DIALOGUES;
      const levels = LEVELS.filter(n => all.some(d => d.level === n));
      if (dlgStudy !== LEVEL || !levels.includes(dlgLevel)) dlgLevel = levels.includes(LEVEL) ? LEVEL : levels[0];
      dlgStudy = LEVEL;
      /* same picker as Learn, but it only changes the level shown here, not the level being studied */
      lvlChip.onclick = () => openLevelPicker(dlgLevel, levels, n => { closeModal(); node.scrollTop = 0; dlgLevel = n; showLevel(); }, t('dlg_level_sub'));
      showLevel();
    }
    function showLevel() {
      lvlChip.textContent = `HSK ${levelName(dlgLevel)}`;
      const list = window.MO_DIALOGUES.filter(d => d.level === dlgLevel);
      $('.dcount', node).textContent = t('dlg_count', list.filter(d => S.dialogs[d.id]).length, list.length);
      body.innerHTML = `<div class="dlg-list">${list.map(d => {
        const done = S.dialogs[d.id], unit = UNIT[d.unit];
        return `<button class="card dlg-card ${done ? 'done' : ''}" data-id="${d.id}">
          <span class="dlg-icon han">${unit ? unit.icon : '话'}</span>
          <span class="dlg-txt"><b>${esc(tr(d.title))}</b><span>${esc(tr(d.scene))}</span>
            <small>${t('unit', d.unit.slice(1))} · ${t('dlg_lines', dlgLines(d))}</small></span>
          ${done ? `<span class="dlg-score">${done.acc}%</span>` : ICON.arrow}
        </button>`;
      }).join('')}</div>`;
      $$('.dlg-card', body).forEach(b => b.onclick = () => show('dialog', DialogView, { id: b.dataset.id, immersive: true, tab: 'dialogs' }));
    }
    return node;
  }

  function DialogView({ id }) {
    const d = window.MO_DIALOGUES.find(x => x.id === id);
    const turns = d.turns, total = dlgLines(d);
    let k = 0, doneLines = 0, clean = 0, gained = 0, tries = 0, helped = false, timer;
    const t0 = Date.now();
    const node = el(`<section class="lesson dialog">
      <div class="lesson-top">
        <button class="icon-btn close" aria-label="${t('close')}">${ICON.close}</button>
        <div class="progress"><i></i></div>
        <div class="xp-chip">+0 XP</div>
      </div>
      <div class="chat" aria-live="polite">
        <div class="scene"><span class="tag">${t('dlg_scene')}</span><h2>${esc(tr(d.title))}</h2><p>${esc(tr(d.scene))}</p></div>
      </div>
      <div class="composer" hidden>
        <div class="task"><span class="muted small">${t('dlg_say')}</span><b class="task-text"></b></div>
        <form class="type-row" autocomplete="off">
          <input class="type-in" type="text" lang="zh" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"
            enterkeyhint="send" placeholder="${t('dlg_placeholder')}" aria-label="${t('dlg_placeholder')}">
          <button class="send" type="submit" aria-label="${t('check')}">${ICON.arrow}</button>
        </form>
        <div class="type-feedback" role="status"></div>
        <div class="composer-actions">
          <button class="btn ghost hint-btn" type="button">${ICON.bulb} ${t('hint')}</button>
          <button class="btn ghost show-btn" type="button">${ICON.eye} ${t('dlg_show')}</button>
        </div>
      </div>
    </section>`);
    const chat = $('.chat', node), comp = $('.composer', node), input = $('.type-in', node);
    const fb = $('.type-feedback', node), bar = $('.progress i', node), xpEl = $('.xp-chip', node);
    $('.close', node).onclick = () => go('dialogs');

    const scrollDown = () => requestAnimationFrame(() => { node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' }); });
    function bubble(who, zh, py, trText, cls = '') {
      const b = el(`<div class="bubble-row ${who === 'A' ? 'them' : 'me'} ${cls}">
        <div class="bub">
          <div class="bub-zh">${esc(zh)}</div>
          <div class="bub-py">${esc(py)}</div>
          <div class="bub-tr" hidden>${esc(trText)}</div>
        </div>${speakBtn('sm')}</div>`);
      $('.bub', b).onclick = () => { const x = $('.bub-tr', b); x.hidden = !x.hidden; };
      sayOn(b, zh);
      chat.appendChild(b);
      scrollDown();
      return b;
    }
    const sayOn = (v, text) => { const b = $('.speak', v); if (b) b.onclick = e => { e.stopPropagation(); say(text, b); }; };
    function advance() {
      bar.style.width = (doneLines / total) * 100 + '%';
      const turn = turns[k];
      if (!turn) { setTimeout(finish, 700); return; }
      if (turn.who === 'A') {
        const typing = el('<div class="bubble-row them typing"><div class="bub"><i></i><i></i><i></i></div></div>');
        chat.appendChild(typing); scrollDown();
        timer = setTimeout(() => {
          typing.remove();
          const b = bubble('A', turn.zh, turn.py, sentTr(turn));
          say(turn.zh, $('.speak', b));
          k++;
          timer = setTimeout(advance, 500 + 45 * [...turn.zh].length);
        }, k ? 700 : 350);
        return;
      }
      tries = 0; helped = false;
      $('.task-text', node).textContent = `«${sentTr(turn)}»`;
      fb.textContent = ''; fb.className = 'type-feedback';
      input.value = ''; input.disabled = false;
      $('.show-btn', node).hidden = true;
      comp.hidden = false;
      scrollDown();
      setTimeout(() => input.focus({ preventScroll: true }), 50);
    }
    function accept(ans, viaHelp) {
      const turn = turns[k];
      comp.hidden = true;
      input.blur();
      bubble('B', ans.zh, ans.py, sentTr(turn), viaHelp ? 'helped' : '');
      doneLines++;
      if (!viaHelp && !tries && !helped) { clean++; gained += 10; }
      else if (!viaHelp) gained += 5;
      xpEl.textContent = `+${gained} XP`;
      xpEl.classList.remove('bump'); void xpEl.offsetWidth; xpEl.classList.add('bump');
      k++;
      timer = setTimeout(advance, 600);
    }
    $('.type-row', node).onsubmit = e => {
      e.preventDefault();
      const turn = turns[k], text = input.value;
      if (!turn || turn.who !== 'B' || !text.trim()) return;
      const res = Mo.typed.checkTyped(text, turn.answers);
      if (res.ok) { vibrate(15); accept(turn.answers[res.n], false); return; }
      tries++;
      vibrate([30, 40, 30]);
      const row = $('.type-row', node);
      row.classList.remove('wrong'); void row.offsetWidth; row.classList.add('wrong');
      const main = turn.answers[0], n = [...main.chars].length;
      fb.className = 'type-feedback ko';
      fb.textContent = res.upTo > 0 && res.upTo < n ? t('dlg_partly', res.upTo, n) : t('dlg_wrong');
      if (tries >= 2) $('.show-btn', node).hidden = false;
    };
    $('.hint-btn', node).onclick = () => {
      const main = turns[k].answers[0];
      helped = true;
      fb.className = 'type-feedback hint';
      fb.innerHTML = `${t('dlg_hint')} <span class="py">${esc(main.py)}</span>`;
      input.focus({ preventScroll: true });
    };
    $('.show-btn', node).onclick = () => {
      const main = turns[k].answers[0];
      accept(main, true);
    };

    function finish() {
      bar.style.width = '100%';
      const acc = Math.round((clean / total) * 100);
      const xp = gained + 20, secs = Math.round((Date.now() - t0) / 1000);
      addXp(xp);
      const best = S.dialogs[id];
      S.dialogs[id] = { acc: Math.max(acc, best ? best.acc : 0), at: Date.now() };
      save();
      const v = el(`<div class="step dlg-done">
        <div class="done-wrap">
          <div class="done-mark">${enso()}<span class="han">${acc >= 70 ? '好' : '再'}</span></div>
          <h1>${t('dlg_done')}</h1>
          <p class="muted">${esc(tr(d.title))} · ${t('dlg_lines', total)}</p>
          <div class="stats">
            <div class="stat gold"><b>${xp}</b><span>XP</span></div>
            <div class="stat jade"><b>${acc}%</b><span>${t('dlg_first_try')}</span></div>
            <div class="stat ink"><b>${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</b><span>${t('time')}</span></div>
          </div>
        </div>
        <div class="done-actions">
          <button class="btn ghost retry">${t('retry')}</button>
          <button class="btn primary cont">${t('continue')}</button>
        </div>
      </div>`);
      chat.appendChild(v);
      scrollDown();
      if (acc >= 70) confetti();
      $('.retry', v).onclick = () => show('dialog', DialogView, { id, immersive: true, tab: 'dialogs' });
      $('.cont', v).onclick = () => go('dialogs');
    }
    node._mounted = advance;
    node._cleanup = () => { clearTimeout(timer); if ('speechSynthesis' in window) speechSynthesis.cancel(); };
    return node;
  }

  /* ================================================================ DICTIONARY (words of the loaded levels) */
  let dictFilter = 'all';
  function Dict() {
    const total = ALL.length, nKnown = learned().length;
    const filters = [['all', total], ['known', nKnown], ['new', total - nKnown]];
    const node = el(`<section>
      <header class="top" data-s>
        <div><div class="eyebrow"><span class="han">词典</span> · ${t('dict')}</div><h1>${t('dict')}</h1></div>
        <span class="chip">${t('n_words', total)}</span>
      </header>
      <label class="search-wrap" data-s>${ICON.search}<input class="search" type="search" placeholder="${t('dict_search')}" aria-label="${t('search_label')}"></label>
      <div class="seg dict-filter" data-s>${filters.map(([v, n], i) =>
        `<button data-v="${v}" class="${v === dictFilter ? 'on' : ''}">${t('dict_filters')[i]} <small>${n}</small></button>`).join('')}</div>
      <div class="dict" data-s></div>
    </section>`);
    const dict = $('.dict', node), input = $('.search', node);
    function renderDict() {
      const q = input.value, nq = PY.normalize(q), lq = q.trim().toLowerCase();
      const list = ALL.filter(w => (dictFilter === 'all' || (dictFilter === 'known') === !!S.cards[w])
        && (!q.trim() || w.includes(q.trim()) || (nq && PY.normalize(WORDS[w].p).includes(nq)) || mean(w).toLowerCase().includes(lq)));
      dict.innerHTML = list.map(w => `<button class="dword ${S.cards[w] ? 'known' : ''}" data-w="${w}"><span class="han">${w}</span><span class="py">${pyHTML(WORDS[w].p)}</span><span class="m">${esc(mean(w))}</span></button>`).join('')
        || `<p class="muted dict-empty">${t('no_results')}</p>`;
    }
    renderDict();
    input.addEventListener('input', renderDict);
    $$('.dict-filter button', node).forEach(b => b.onclick = () => {
      dictFilter = b.dataset.v;
      $$('.dict-filter button', node).forEach(x => x.classList.toggle('on', x === b));
      renderDict();
    });
    dict.addEventListener('click', e => { const b = e.target.closest('.dword'); if (b) openWord(b.dataset.w); });
    return node;
  }

  /* ================================================================ PROFILE */
  let installEvent = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; });

  function Profile() {
    const levelWords = Object.keys(COURSE.words);
    const nLearned = levelWords.filter(w => S.cards[w]).length, total = levelWords.length;
    const levelChars = Object.keys(COURSE.chars), levelGrammar = Object.keys(COURSE.grammar);
    const pctOf = (a, b) => (b ? Math.round((a / b) * 100) : 0);
    const sk = t('skills');
    const listen = S.stats.listen[0] >= 5 ? S.stats.listen : S.stats.quiz;
    const skills = [
      [sk[0], pctOf(nLearned, total)],
      [sk[1], pctOf(listen[1], listen[0])],
      [sk[2], pctOf(levelChars.filter(c => S.written[c]).length, levelChars.length)],
      [sk[3], pctOf(levelGrammar.filter(g => S.grammar[g]).length, levelGrammar.length)],
    ];
    const week = Mo.activity.lastDays(S.days, 7);
    const maxW = Math.max(S.goal, ...week.map(d => d.xp));
    const streak = Mo.activity.streak(S.days);
    const seg = (cls, items, current) => `<div class="seg ${cls} ${items.length === 2 ? 'two' : ''}">${items.map(([v, l]) =>
      `<button data-v="${v}" class="${String(current) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const node = el(`<section>
      <div class="prof-head" data-s>
        <div class="avatar han">学</div>
        <div><h1 style="margin:0">${t('student')}</h1><div class="muted" style="font-size:14px;margin-top:4px">${t('prof_sub', S.xp, streak)}</div></div>
      </div>
      <div class="card level-card" data-s>
        <div class="row"><div class="eyebrow">${t('level_now')}</div><span class="muted small">${t('words_of', nLearned, total)}</span></div>
        <div class="lv">HSK ${levelName(LEVEL)}<small>HSK 考试大纲 2025</small></div>
        <div class="bar"><i data-w="${Math.max(2, pctOf(nLearned, total))}"></i></div>
        <div class="levels" role="group" aria-label="${t('level_pick')}">${LEVELS.map(n =>
          `<button data-l="${n}" class="${n === LEVEL ? 'on' : ''} ${READY.includes(n) ? '' : 'soon'}" aria-pressed="${n === LEVEL}">${levelName(n)}</button>`).join('')}</div>
      </div>
      <div class="skills" data-s>${skills.map(([n, v]) => `<div class="card skill"><div class="top2"><span>${n}</span><b>${v}%</b></div><div class="bar"><i data-w="${v}"></i></div></div>`).join('')}</div>
      <div class="card week" data-s>
        <div class="week-head"><h2>${t('week')}</h2><span class="muted small">${week.reduce((a, d) => a + d.xp, 0)} XP</span></div>
        <div class="bars">${week.map((d, i) => `<div class="b ${i === 6 ? 'is-today' : ''}" style="--i:${i}" title="${d.xp} XP"><div class="track"><i data-h="${Math.min(100, (d.xp / maxW) * 100)}"></i></div><span>${t('days')[d.date.getDay()]}</span></div>`).join('')}</div>
      </div>
      <div class="section-title" data-s><h2>${t('settings')}</h2></div>
      <div class="card settings" data-s>
        <div><div class="lbl">${t('app_lang')}</div>${seg('lang', [['it', 'Italiano'], ['en', 'English']], S.lang)}</div>
        <div><div class="lbl">${t('theme')}</div>${seg('theme', [['auto', t('themes')[0]], ['light', t('themes')[1]], ['dark', t('themes')[2]]], S.theme)}</div>
        <div><div class="lbl">${t('daily_goal')}</div>${seg('goal', GOALS.map((g, i) => [g, `${t('goals')[i]} · ${g}`]), S.goal)}</div>
        <div><div class="lbl">${t('audio_speed')}</div>${seg('speed', RATES.map((r, i) => [r, t('speeds')[i]]), S.rate)}</div>
        <button class="linkish install" hidden>${t('install')}</button>
        <button class="linkish credits-btn">${t('credits')}</button>
        <button class="linkish danger reset">${t('reset')}</button>
      </div>
    </section>`);

    const onSeg = (cls, fn) => $$(`.seg.${cls} button`, node).forEach(b => b.onclick = () => {
      $$(`.seg.${cls} button`, node).forEach(x => x.classList.toggle('on', x === b));
      fn(b.dataset.v);
      save();
    });
    onSeg('lang', v => { if (S.lang !== v) { S.lang = v; save(); applyLang(); go('profile'); toast(t('lang_set')); } });
    onSeg('theme', v => { S.theme = v; applyTheme(); });
    onSeg('goal', v => { S.goal = +v; });
    onSeg('speed', v => { S.rate = +v; say('你好'); });
    $('.credits-btn', node).onclick = openCredits;
    $$('.levels button', node).forEach(b => b.onclick = () => setLevel(+b.dataset.l));
    const inst = $('.install', node);
    if (installEvent) { inst.hidden = false; inst.onclick = () => { installEvent.prompt(); installEvent = null; inst.hidden = true; }; }
    const reset = $('.reset', node);
    reset.onclick = () => {
      if (!reset.dataset.armed) { reset.dataset.armed = '1'; reset.textContent = t('reset_confirm'); return; }
      S = Object.assign(fresh(), { lang: S.lang, theme: S.theme, goal: S.goal, rate: S.rate });
      save(); toast(t('reset_done')); go('home');
    };
    node._mounted = () => {
      $$('[data-w]', node).forEach(i => { if (i.tagName === 'I') i.style.width = i.dataset.w + '%'; });
      $$('[data-h]', node).forEach(i => { i.style.height = i.dataset.h + '%'; });
    };
    return node;
  }

  /* ================================================================ level picker */
  function setLevel(n) {
    if (!READY.includes(n)) { toast(t('level_soon')); return; }
    if (n === LEVEL) { closeModal(); return; }
    loadLevel(n).then(() => {
      S.level = n;
      if (!S.levels.includes(n)) S.levels.push(n);
      save();
      useLevel(n);
      closeModal();
      go(cur && cur.name === 'profile' ? 'profile' : 'home');
      toast(t('level_set', levelName(n)));
    }).catch(() => toast(t('level_error')));
  }
  function openLevelPicker(cur = LEVEL, ok = READY, pick = setLevel, sub = t('level_pick_sub')) {
    openModal(`<div class="level-pick"><h2>${t('level_pick')}</h2><p class="muted">${sub}</p>
      <div class="lvl-opts">${LEVELS.map((n, i) => `<button class="lvl-opt ${n === cur ? 'on' : ''}" data-l="${n}" ${ok.includes(n) ? '' : 'disabled'}>
        <b>HSK ${levelName(n)}</b><span>${ok.includes(n) ? t('bands')[i] : t('level_soon')}</span></button>`).join('')}</div></div>`, m => {
      $$('.lvl-opt', m).forEach(b => b.onclick = () => pick(+b.dataset.l));
    });
  }

  /* ================================================================ keyboard */
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('#modal').classList.contains('show')) { closeModal(); return; }
    if (e.target.tagName === 'INPUT') return;
    const sheet = $('#sheet');
    if (sheet.classList.contains('show') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); $('button', sheet).click(); return; }
    if (/^[1-4]$/.test(e.key) && cur) {
      const o = $$('.step:not(.out) .opt, .tones4 .tone-opt, .lp-opt', cur.node)[+e.key - 1];
      if (o) o.click();
    }
  });

  /* ================================================================ start */
  applyTheme();
  applyLang();
  initVoices();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* offline mode not available */ });
  }
  /* load the course files of every level opened before (their words may be due for review) */
  const opened = [...new Set([...(S.levels || []), S.level])].filter(n => n > 1 && READY.includes(n));
  const ready = Promise.all(opened.map(n => loadLevel(n).catch(() => null))).then(() => useLevel(S.level));
  const splash = $('#splash');
  let booted = false;
  const boot = () => {
    if (booted) return;
    booted = true;
    ready.then(() => {
      splash.classList.add('hide');
      if (firstRun) show('lang', LangPick, { immersive: true }); else go('home');
    });
  };
  splash.addEventListener('click', boot);
  setTimeout(boot, 1500);

  /* handle for debugging in the browser console */
  Mo.app = { get state() { return S; }, go, openChar, openWord, setLevel };
})();
