/* 字母拼词：60 秒内按打乱的字母块拼出目标词 */
(function () {
  'use strict';
  const { $, Dict, speak, toast, escapeHtml } = LX;

  const TOTAL = 60;
  const ROUNDS = 10;

  let core = [];
  let target = null;
  let letters = [];
  let answer = [];
  let used = [];
  let score = 0;
  let round = 0;
  let timeLeft = TOTAL;
  let timer = null;
  let over = false;
  let history = [];   // {word, zh, ok}

  function meaning(e) {
    return Dict.shortMeaning(e, 22).replace(/…/g, '');
  }

  function pool() {
    return core.filter(e => {
      const m = meaning(e);
      return e.w.length >= 4 && e.w.length <= 9 && m.length >= 2;
    });
  }

  function shuffle(a) {
    const x = a.slice();
    for (let i = x.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [x[i], x[j]] = [x[j], x[i]];
    }
    return x;
  }

  function clockText() {
    $('#clock').textContent = String(Math.max(0, Math.ceil(timeLeft)));
  }

  function nextRound() {
    if (over) return;
    round += 1;
    if (round > ROUNDS) { finish('十轮都看过了'); return; }
    $('#round').textContent = round;

    const picked = shuffle(pool()).slice(0, 3);
    target = picked[0] || null;
    if (!target) { toast('词库还没加载好', true); return; }

    letters = shuffle([...target.w]);
    answer = [target.w[0]];      // 首字母先给出来
    used = new Array(letters.length).fill(false);
    const hintIdx = letters.findIndex(ch => ch === target.w[0]);
    if (hintIdx >= 0) used[hintIdx] = true;

    $('#zh').textContent = meaning(target);
    $('#meta').textContent = target.w.length + ' 个字母 · 已给首字母 ' + target.w[0];
    render();
    speak(target.w);
  }

  function render() {
    const slots = $('#slots');
    slots.innerHTML = '';
    for (let i = 0; i < target.w.length; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'spell-slot' + (answer[i] ? ' is-filled' : '');
      if (i === 0) b.classList.add('is-hint');
      b.textContent = answer[i] || '';
      b.dataset.slot = i;
      if (i > 0) b.setAttribute('aria-label', '第 ' + (i + 1) + ' 个字母');
      slots.appendChild(b);
    }

    const box = $('#letters');
    box.innerHTML = '';
    letters.forEach((ch, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'spell-key' + (used[i] ? ' is-used' : '');
      b.textContent = ch;
      b.dataset.idx = i;
      box.appendChild(b);
    });
  }

  function place(idx) {
    if (over || !target || used[idx]) return;
    if (answer.length >= target.w.length) return;
    answer.push(letters[idx]);
    used[idx] = true;
    render();
    if (answer.length === target.w.length) setTimeout(check, 160);
  }

  function removeLast() {
    if (over || !target || answer.length <= 1) return;
    const ch = answer.pop();
    for (let i = letters.length - 1; i >= 0; i--) {
      if (used[i] && letters[i] === ch) { used[i] = false; break; }
    }
    render();
  }

  function removeAt(pos) {
    if (over || pos <= 0) return;
    const ch = answer[pos];
    answer.splice(pos, 1);
    for (let i = letters.length - 1; i >= 0; i--) {
      if (used[i] && letters[i] === ch) { used[i] = false; break; }
    }
    render();
  }

  function check() {
    const guess = answer.join('');
    if (guess === target.w) {
      score += 1;
      $('#score').textContent = score;
      history.push({ word: target.w, zh: meaning(target), ok: true });
      const slots = $('#slots');
      slots.style.transition = 'opacity .2s ease';
      slots.style.opacity = '.55';
      setTimeout(() => { slots.style.opacity = ''; nextRound(); }, 420);
      return;
    }
    timeLeft = Math.max(0, timeLeft - 3);
    clockText();
    const slots = $('#slots');
    slots.classList.remove('is-shake');
    void slots.offsetWidth;
    slots.classList.add('is-shake');
    toast('拼得不对，再看看词序');
    answer = [target.w[0]];
    used = new Array(letters.length).fill(false);
    const hintIdx = letters.findIndex(ch => ch === target.w[0]);
    if (hintIdx >= 0) used[hintIdx] = true;
    setTimeout(render, 260);
  }

  function hint() {
    if (over || !target) return;
    if (answer.length >= target.w.length) return;
    const need = target.w[answer.length];
    const idx = letters.findIndex((ch, i) => !used[i] && ch === need);
    if (idx < 0) return;
    timeLeft = Math.max(0, timeLeft - 5);
    clockText();
    answer.push(need);
    used[idx] = true;
    render();
    if (answer.length === target.w.length) setTimeout(check, 160);
  }

  function skip() {
    if (over || !target) return;
    history.push({ word: target.w, zh: meaning(target), ok: false });
    timeLeft = Math.max(0, timeLeft - 2);
    clockText();
    nextRound();
  }

  function finish(reason) {
    if (over) return;
    over = true;
    clearInterval(timer);
    const missed = history.filter(h => !h.ok);
    const rest = target && !history.some(h => h.word === target.w) ? [] : [];
    $('#over').hidden = false;
    $('#over').innerHTML = `
      <h3>${reason === 'time' ? '时间到' : '十轮走完'}</h3>
      <p>拼对 ${score} 个，剩余 ${Math.max(0, Math.ceil(timeLeft))} 秒。</p>
      ${missed.length ? '<p style="font-family:var(--font-mono);font-size:12px;color:var(--muted)">没拼出来的：'
        + missed.map(h => escapeHtml(h.word)).join('、') + '</p>' : ''}
      <div class="g-actions">
        <button class="btn btn-primary" id="again">再来一局</button>
        ${missed.length ? '<button class="btn" id="collect">把没拼对的收进生词本</button>' : ''}
        <a class="btn btn-ghost" href="words.html">去背单词</a>
      </div>`;
    $('#again').onclick = restart;
    if (missed.length) {
      $('#collect').onclick = () => {
        const dictEntry = w => core.find(e => e.w === w) || null;
        missed.forEach(h => {
          if (!LX.Collect.has(h.word)) LX.Collect.add(h.word, dictEntry(h.word), '', '拼词');
        });
        $('#collect').textContent = '已收进生词本';
        toast('已收进 ' + missed.length + ' 个词');
      };
    }
  }

  function restart() {
    clearInterval(timer);
    score = 0;
    round = 0;
    timeLeft = TOTAL;
    history = [];
    over = false;
    $('#score').textContent = '0';
    $('#clock').textContent = String(TOTAL);
    $('#over').hidden = true;
    $('#over').innerHTML = '';
    timer = setInterval(() => {
      timeLeft -= 1;
      clockText();
      if (timeLeft <= 0) finish('time');
    }, 1000);
    nextRound();
  }

  async function init() {
    try {
      core = await fetch('data/core.json').then(r => r.json());
    } catch (err) {
      toast('词库加载失败，请确认本地服务正在运行', true);
      return;
    }
    $('#letters').addEventListener('click', (e) => {
      const b = e.target.closest('.spell-key');
      if (b) place(Number(b.dataset.idx));
    });
    $('#slots').addEventListener('click', (e) => {
      const b = e.target.closest('.spell-slot');
      if (!b) return;
      const pos = Number(b.dataset.slot);
      if (pos === answer.length - 1) removeLast();
      else if (pos > 0) removeAt(pos);
    });
    $('#undo').onclick = removeLast;
    $('#hint').onclick = hint;
    $('#skip').onclick = skip;
    restart();
  }

  init();
})();

