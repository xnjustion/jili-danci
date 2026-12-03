/* 五字母猜词：六次机会，按 Wordle 的反馈规则 */
(function () {
  'use strict';
  const { $, $all, get, set, Dict, Collect, speak, toast, escapeHtml } = LX;

  const LEN = 5;
  const ROWS = 6;
  const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

  let core = [];
  let valid = new Set();
  let target = null;
  let hint = '';
  let guesses = [];
  let cur = '';
  let over = false;
  let stats = get('lx_wordle', { plays: 0, wins: 0, streak: 0 });

  function entryOf(word) {
    return core.find(e => e.w === word) || null;
  }

  function candidates() {
    return core.filter(e => e.w.length === LEN && Dict.shortMeaning(e, 18).length >= 2);
  }

  function renderStats() {
    $('#plays').textContent = stats.plays;
    $('#wins').textContent = stats.wins;
    $('#streak').textContent = stats.streak;
  }

  function buildGrid() {
    const grid = $('#grid');
    grid.innerHTML = '';
    for (let r = 0; r < ROWS; r++) {
      const row = document.createElement('div');
      row.className = 'wg-row';
      row.dataset.row = r;
      for (let c = 0; c < LEN; c++) {
        const tile = document.createElement('div');
        tile.className = 'wg-tile';
        tile.dataset.col = c;
        row.appendChild(tile);
      }
      grid.appendChild(row);
    }
  }

  function buildKeyboard() {
    const kb = $('#keyboard');
    kb.innerHTML = '';
    KEY_ROWS.forEach((row, i) => {
      const line = document.createElement('div');
      line.className = 'kb-row';
      if (i === 2) line.appendChild(makeKey('enter', 'Enter', true));
      [...row].forEach(ch => line.appendChild(makeKey(ch, ch.toUpperCase())));
      if (i === 2) line.appendChild(makeKey('del', '⌫', true));
      kb.appendChild(line);
    });
  }

  function makeKey(code, label, wide) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'kb-key' + (wide ? ' is-wide' : '');
    b.dataset.key = code;
    b.textContent = label;
    return b;
  }

  function newGame() {
    const pool = candidates();
    if (!pool.length) { toast('词库还没加载好', true); return; }
    target = pool[Math.floor(Math.random() * pool.length)];
    hint = Dict.shortMeaning(target, 26);
    guesses = [];
    cur = '';
    over = false;
    $('#hintZh').textContent = hint;
    $('#grid').querySelectorAll('.wg-tile').forEach(t => {
      t.textContent = '';
      t.className = 'wg-tile';
    });
    $('#grid').querySelectorAll('.wg-row').forEach(r => r.classList.remove('is-shake'));
    $all('.kb-key').forEach(k => k.classList.remove('is-right', 'is-present', 'is-absent'));
    $('#over').hidden = true;
    $('#over').innerHTML = '';
    paint();
  }

  function paint() {
    const row = $('#grid').querySelector('.wg-row[data-row="' + guesses.length + '"]');
    if (!row) return;
    [...row.children].forEach((tile, i) => {
      const ch = cur[i] || '';
      tile.textContent = ch;
      tile.classList.toggle('is-filled', Boolean(ch));
    });
  }

  /** 反馈：先标绿，再从剩余字母里标橙，处理重复字母 */
  function score(guess, answer) {
    const out = new Array(LEN).fill('absent');
    const a = [...answer];
    const g = [...guess];
    for (let i = 0; i < g.length; i++) {
      if (g[i] === a[i]) { out[i] = 'right'; a[i] = '*'; }
    }
    for (let i = 0; i < g.length; i++) {
      if (out[i] === 'right') continue;
      const idx = a.indexOf(g[i]);
      if (idx >= 0) { out[i] = 'present'; a[idx] = '*'; }
    }
    return out;
  }

  function submit() {
    if (over) return;
    if (cur.length < LEN) {
      shakeRow($('#grid').querySelector('.wg-row[data-row="' + guesses.length + '"]'));
      toast('还差 ' + (LEN - cur.length) + ' 个字母');
      return;
    }
    if (!valid.has(cur)) {
      shakeRow($('#grid').querySelector('.wg-row[data-row="' + guesses.length + '"]'));
      toast('词库里没有「' + cur + '」，换一个试试');
      return;
    }

    const result = score(cur, target.w);
    const row = $('#grid').querySelector('.wg-row[data-row="' + guesses.length + '"]');
    [...row.children].forEach((tile, i) => {
      tile.classList.remove('is-filled');
      tile.classList.add('is-' + result[i]);
    });
    markKeys(cur, result);
    guesses.push({ word: cur, result });
    cur = '';

    if (guesses.length >= ROWS || guesses[guesses.length - 1].word === target.w) {
      finish(guesses[guesses.length - 1].word === target.w);
      return;
    }
    paint();
  }

  function markKeys(word, result) {
    const rank = { absent: 1, present: 2, right: 3 };
    [...word].forEach((ch, i) => {
      const key = $('#keyboard').querySelector('.kb-key[data-key="' + ch + '"]');
      if (!key) return;
      const state = result[i];
      const now = key.dataset.state || '';
      if (!now || rank[state] > rank[now]) {
        key.dataset.state = state;
        key.classList.remove('is-right', 'is-present', 'is-absent');
        key.classList.add('is-' + state);
      }
    });
  }

  function finish(win) {
    over = true;
    stats.plays += 1;
    if (win) {
      stats.wins += 1;
      stats.streak += 1;
    } else {
      stats.streak = 0;
    }
    set('lx_wordle', stats);
    renderStats();
    speak(target.w);

    const entry = entryOf(target.w);
    const collected = Collect.has(target.w);
    $('#over').hidden = false;
    $('#over').innerHTML = `
      <h3>${win ? '猜中了' : '差一点'}</h3>
      <p style="font-family:var(--font-read);font-size:26px;color:var(--ink)">${escapeHtml(target.w)}</p>
      <p>${escapeHtml(hint)}${win ? `　用了 ${guesses.length} 次` : ''}</p>
      <div class="g-actions">
        <button class="btn btn-primary" id="again">再来一个</button>
        <button class="btn btn-ghost" id="collect">${collected ? '已在生词本' : '收进生词本'}</button>
        <a class="btn btn-ghost" href="words.html">去背单词</a>
      </div>`;
    $('#again').onclick = newGame;
    $('#collect').onclick = () => {
      if (Collect.has(target.w)) { toast('已经在生词本里了'); return; }
      Collect.add(target.w, entry, '', '猜词');
      $('#collect').textContent = '已在生词本';
      toast('「' + target.w + '」已收进生词本');
    };
  }

  function shakeRow(row) {
    if (!row) return;
    row.classList.remove('is-shake');
    void row.offsetWidth;
    row.classList.add('is-shake');
    setTimeout(() => row.classList.remove('is-shake'), 400);
  }

  function typeLetter(ch) {
    if (over) return;
    if (cur.length >= LEN) { shakeRow($('#grid').querySelector('.wg-row[data-row="' + guesses.length + '"]')); return; }
    cur += ch;
    paint();
  }

  function bind() {
    $('#keyboard').addEventListener('click', (e) => {
      const b = e.target.closest('.kb-key');
      if (!b) return;
      const k = b.dataset.key;
      if (k === 'enter') submit();
      else if (k === 'del') { cur = cur.slice(0, -1); paint(); }
      else typeLetter(k);
    });

    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.matches('input, textarea')) return;
      if (e.key === 'Enter') { e.preventDefault(); submit(); return; }
      if (e.key === 'Backspace') { e.preventDefault(); cur = cur.slice(0, -1); paint(); return; }
      if (/^[a-zA-Z]$/.test(e.key)) typeLetter(e.key.toLowerCase());
    });
  }

  async function init() {
    try {
      core = await fetch('data/core.json').then(r => r.json());
      const dict = await Dict.load();
      valid = new Set();
      dict.forEach(e => { if (e.w.length === LEN) valid.add(e.w); });
    } catch (err) {
      toast('词库加载失败，请确认本地服务正在运行', true);
      return;
    }
    renderStats();
    buildGrid();
    buildKeyboard();
    bind();
    newGame();
  }

  init();
})();

