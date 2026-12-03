/* 抄写拦截：单词往下掉，敲对就消掉 */
(function () {
  'use strict';
  const { $, get, set, Dict, speak, toast } = LX;

  const DURATION = 60;

  let core = [];
  let words = [];        // {el, x, y, speed, text}
  let running = false;
  let score = 0;
  let combo = 0;
  let bestCombo = 0;
  let hits = 0;
  let timeLeft = DURATION;
  let raf = null;
  let lastFrame = 0;
  let spawnAt = 0;
  let clockTimer = null;

  const best = get('lx_type_best', 0);
  const bestC = get('lx_type_combo', 0);

  function chipHeight() { return 44; }

  function pickWord() {
    const pool = core.filter(e => e.w.length >= 4 && e.w.length <= 11);
    return pool[Math.floor(Math.random() * pool.length)] || null;
  }

  function spawn() {
    const arena = $('#arena');
    if (!arena || !core.length) return;
    const entry = pickWord();
    if (!entry) return;
    if (words.length >= 7) return;

    const el = document.createElement('div');
    el.className = 'type-word';
    el.innerHTML = '<span>' + entry.w + '</span>';
    arena.appendChild(el);

    const maxX = Math.max(0, arena.clientWidth - el.offsetWidth - 16);
    const x = 8 + Math.random() * maxX;
    const y = -chipHeight();
    const speed = 26 + Math.min(46, hits * 1.6) + Math.random() * 10;   // px/s
    const item = { el, x, y, speed, text: entry.w };
    el.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
    words.push(item);
  }

  function remove(item, hit) {
    const i = words.indexOf(item);
    if (i >= 0) words.splice(i, 1);
    if (hit) {
      item.el.classList.add('is-hit');
      setTimeout(() => item.el.remove(), 280);
    } else {
      item.el.remove();
    }
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - lastFrame) / 1000 || 0.016);
    lastFrame = now;
    const arena = $('#arena');
    const floor = arena.clientHeight - 6;

    words.forEach(item => {
      item.y += item.speed * dt;
      item.el.style.transform = 'translate(' + item.x + 'px, ' + item.y + 'px)';
    });

    const missed = words.filter(w => w.y > floor - chipHeight());
    missed.forEach(item => {
      remove(item, false);
      timeLeft = Math.max(0, timeLeft - 3);
      combo = 0;
      $('#combo').textContent = '0';
      $('#clock').textContent = String(Math.ceil(timeLeft));
      $('#arena').classList.add('is-shake');
      setTimeout(() => $('#arena').classList.remove('is-shake'), 380);
      if (timeLeft <= 0) finish();
    });

    if (now > spawnAt) {
      spawn();
      spawnAt = now + Math.max(620, 1500 - hits * 22);
    }

    if (running) raf = requestAnimationFrame(loop);
  }

  function inputChanged() {
    if (!running) return;
    const val = $('#typeInput').value.trim().toLowerCase();
    if (!val) {
      words.forEach(w => w.el.classList.remove('is-target'));
      return;
    }
    const idx = words.findIndex(w => w.text.toLowerCase() === val);
    const prefix = words.findIndex(w => w.text.toLowerCase().startsWith(val));
    words.forEach(w => w.el.classList.toggle('is-target', prefix >= 0 && words[prefix] === w));
    if (idx < 0) return;

    const item = words[idx];
    remove(item, true);
    words.forEach(w => w.el.classList.remove('is-target'));
    hits += 1;
    combo += 1;
    bestCombo = Math.max(bestCombo, combo);
    score += 1 + Math.floor(combo / 5);
    $('#score').textContent = score;
    $('#combo').textContent = combo;
    $('#typeInput').value = '';
    speak(item.text);
  }

  function submit() {
    const val = $('#typeInput').value.trim();
    if (!val) return;
    inputChanged();
  }

  function start() {
    if (!core.length) { toast('词库还没加载好', true); return; }
    $('#arena').querySelectorAll('.type-word').forEach(el => el.remove());
    words = [];
    score = 0;
    combo = 0;
    bestCombo = 0;
    hits = 0;
    timeLeft = DURATION;
    running = true;
    $('#score').textContent = '0';
    $('#combo').textContent = '0';
    $('#clock').textContent = String(DURATION);
    $('#over').hidden = true;
    $('#over').innerHTML = '';
    $('#typeInput').value = '';
    $('#typeInput').disabled = false;
    $('#typeInput').focus();

    clearInterval(clockTimer);
    clockTimer = setInterval(() => {
      timeLeft -= 1;
      $('#clock').textContent = String(Math.max(0, Math.ceil(timeLeft)));
      if (timeLeft <= 0) finish();
    }, 1000);

    lastFrame = performance.now();
    spawnAt = lastFrame + 300;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  function finish() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(raf);
    clearInterval(clockTimer);
    $('#typeInput').disabled = true;

    const scoreBest = get('lx_type_best', 0);
    const comboBest = get('lx_type_combo', 0);
    if (score > scoreBest) set('lx_type_best', score);
    if (bestCombo > comboBest) set('lx_type_combo', bestCombo);
    $('#best').textContent = Math.max(score, scoreBest);
    $('#bestCombo').textContent = Math.max(bestCombo, comboBest);

    $('#over').hidden = false;
    $('#over').innerHTML = `
      <h3>时间到</h3>
      <p>敲掉 ${hits} 个词，得分 ${score}，最长连击 ${bestCombo}。</p>
      <div class="g-actions">
        <button class="btn btn-primary" id="again">再来一局</button>
        <a class="btn btn-ghost" href="game.html">去看看词战</a>
      </div>`;
    $('#again').onclick = start;
    words.forEach(w => w.el.remove());
    words = [];
  }

  function ready() {
    $('#best').textContent = best || 0;
    $('#bestCombo').textContent = bestC || 0;
    $('#typeInput').disabled = true;
    $('#over').innerHTML = `
      <h3>抄写拦截</h3>
      <p>60 秒内把掉下来的单词敲进输入框。连击每 5 个加一点分，漏掉的扣 3 秒。</p>
      <div class="g-actions"><button class="btn btn-primary" id="go">开始（从头敲）</button></div>`;
    $('#go').onclick = start;
    $('#over').hidden = false;
  }

  async function init() {
    try {
      core = await fetch('data/core.json').then(r => r.json());
    } catch (err) {
      toast('词库加载失败，请确认本地服务正在运行', true);
      return;
    }
    $('#typeInput').addEventListener('input', inputChanged);
    $('#typeInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') finish();
    });
    ready();
  }

  init();
})();

