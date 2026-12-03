/* 翻牌配对：八个词、十六张牌 */
(function () {
  'use strict';
  const { $, get, set, Dict, speak, toast } = LX;

  const PAIRS = 8;
  let core = [];
  let cards = [];
  let first = null;
  let second = null;
  let locked = false;
  let moves = 0;
  let matched = 0;
  let startAt = 0;
  let timer = null;
  let best = get('lx_match_best', 0);

  function meaning(e) {
    return Dict.shortMeaning(e, 12).replace(/…/g, '');
  }

  function pool() {
    return core.filter(e => {
      const m = meaning(e);
      return e.w.length >= 3 && e.w.length <= 12 && m.length >= 2 && m.length <= 9;
    });
  }

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function renderBest() {
    $('#best').textContent = best ? best.toFixed(1) + 's' : '—';
  }

  function tick() {
    if (!startAt) return;
    $('#clock').textContent = ((Date.now() - startAt) / 1000).toFixed(1);
  }

  function newGame() {
    const picked = shuffle(pool()).slice(0, PAIRS);
    if (picked.length < PAIRS) { toast('词库还没加载好', true); return; }
    cards = [];
    picked.forEach((e, i) => {
      cards.push({ id: i, kind: 'en', text: e.w, entry: e });
      cards.push({ id: i, kind: 'zh', text: meaning(e), entry: e });
    });
    cards = shuffle(cards);

    first = null;
    second = null;
    locked = false;
    moves = 0;
    matched = 0;
    startAt = 0;
    $('#moves').textContent = '0';
    $('#matched').textContent = '0';
    $('#clock').textContent = '0.0';
    $('#over').hidden = true;
    $('#over').innerHTML = '';
    clearInterval(timer);
    timer = null;

    const grid = $('#grid');
    grid.innerHTML = '';
    cards.forEach((c, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'mem-card ' + (c.kind === 'en' ? 'is-en' : 'is-zh');
      card.dataset.idx = idx;
      card.dataset.pid = c.id;
      card.setAttribute('aria-label', '翻开的牌');
      card.innerHTML = '<span class="mem-inner"><span class="mem-face mem-face--front">'
        + (c.kind === 'en' ? 'EN' : '中')
        + '</span><span class="mem-face mem-face--back"></span></span>';
      card.querySelector('.mem-face--back').textContent = c.text;
      grid.appendChild(card);
    });
  }

  function startClock() {
    if (startAt) return;
    startAt = Date.now();
    timer = setInterval(tick, 100);
  }

  function onFlip(card) {
    if (locked || card.classList.contains('is-open') || card.classList.contains('is-done')) return;
    const c = cards[Number(card.dataset.idx)];
    startClock();
    card.classList.add('is-open');

    if (!first) { first = { card, c }; return; }
    if (first.card === card) return;

    second = { card, c };
    moves += 1;
    $('#moves').textContent = moves;

    if (first.c.id === second.c.id && first.c.kind !== second.c.kind) {
      // 配对成功
      const a = first.card, b = second.card;
      first = second = null;
      a.classList.add('is-done');
      b.classList.add('is-done');
      matched += 1;
      $('#matched').textContent = matched;
      speak(c.entry.w);
      if (matched === PAIRS) finish();
      return;
    }

    locked = true;
    const a = first.card, b = second.card;
    first = second = null;
    setTimeout(() => {
      a.classList.add('is-miss');
      b.classList.add('is-miss');
    }, 120);
    setTimeout(() => {
      a.classList.remove('is-open', 'is-miss');
      b.classList.remove('is-open', 'is-miss');
      locked = false;
    }, 760);
  }

  function finish() {
    clearInterval(timer);
    timer = null;
    const seconds = (Date.now() - startAt) / 1000;
    $('#clock').textContent = seconds.toFixed(1);
    if (!best || seconds < best) {
      best = seconds;
      set('lx_match_best', best);
      renderBest();
    }
    $('#over').hidden = false;
    $('#over').innerHTML = `
      <h3>八对全中</h3>
      <p>用时 ${seconds.toFixed(1)} 秒，${moves} 步。${best === seconds ? '这是你的最好成绩。' : '最佳成绩 ' + best.toFixed(1) + ' 秒。'}</p>
      <div class="g-actions">
        <button class="btn btn-primary" id="again">再来一局</button>
        <a class="btn btn-ghost" href="words.html">去背单词</a>
      </div>`;
    $('#again').onclick = newGame;
  }

  async function init() {
    try {
      core = await fetch('data/core.json').then(r => r.json());
    } catch (err) {
      toast('词库加载失败，请确认本地服务正在运行', true);
      return;
    }
    renderBest();
    $('#grid').addEventListener('click', (e) => {
      const card = e.target.closest('.mem-card');
      if (card) onFlip(card);
    });
    $('#restart').addEventListener('click', newGame);
    newGame();
  }

  init();
})();

