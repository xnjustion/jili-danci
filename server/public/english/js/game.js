/* 词战：中文义项 → 拦截正确的英文词 */
(function () {
  'use strict';
  const { $, $all, Dict, SRS, Collect, speak, toast, escapeHtml, get, set } = LX;

  const DIFF = {
    easy:   { label: '轻松', speed: 30, count: 4, ramp: 5,  spawn: 1100 },
    normal: { label: '标准', speed: 46, count: 5, ramp: 7,  spawn: 950 },
    hard:   { label: '挑战', speed: 66, count: 6, ramp: 9,  spawn: 800 },
  };

  const arena = $('#arena');
  let pool = [];
  let core = [];
  let difficulty = get('lx_game_diff', 'normal');
  let running = false;
  let chips = [];
  let target = null;
  let score = 0;
  let lives = 3;
  let combo = 0;
  let level = 1;
  let hits = 0;
  let misses = [];
  let lastTs = 0;
  let lastSpawn = 0;
  let slowUntil = 0;
  let soundOn = get('lx_game_sound', false);
  let audioCtx = null;
  let rafId = 0;

  const best = () => get('lx_game_best', { score: 0 });
  const plays = () => get('lx_game_plays', 0);

  function meaningOf(entry) { return Dict.shortMeaning(entry, 24); }

  async function init() {
    try {
      core = await fetch('data/core.json').then(r => r.json());
    } catch (e) {
      toast('词库加载失败，请确认本地服务正在运行', true);
      return;
    }
    const seen = new Set();
    pool = core.filter(e => {
      const m = meaningOf(e);
      if (!m || m.length < 2 || m.length > 22) return false;
      if (e.w.length > 13) return false;
      if (seen.has(m)) return false;
      seen.add(m);
      return true;
    });
    if (pool.length < 40) pool = core;
    renderBest();
    renderSound();
    showStart();
    bindEvents();
    const s = SRS.stats();
    $('.streak b').textContent = s.streak;
  }

  function renderBest() {
    $('#bestScore').textContent = best().score || 0;
    $('#plays').textContent = plays();
  }

  function renderSound() {
    $('#soundToggle').textContent = soundOn ? '开' : '关';
  }

  /* ------------------------------ 开局与结束 ------------------------------ */

  function showStart() {
    $('#target').hidden = true;
    $('#veil').classList.remove('is-hidden');
    $('#veilBody').innerHTML = `
      <h2 class="veil-title">准备好拦截了吗</h2>
      <p class="veil-text">看准底部的中文义项，点中对应的英文词。点错扣一颗心，正确词落到底也算漏。连击每满 8 次自动慢放 5 秒。</p>
      <div class="diff-row" id="diffRow">
        ${Object.keys(DIFF).map(k => `<button class="diff-btn" data-diff="${k}" aria-pressed="${k === difficulty}">${DIFF[k].label}</button>`).join('')}
      </div>
      <button class="btn btn-primary" id="startBtn" style="min-width:160px">开始（Enter）</button>
      <div class="game-rules">
        <span>最高分 ${best().score || 0}</span>
        <span>词库 ${pool.length} 个可辨识义项</span>
      </div>`;
    $('#diffRow').addEventListener('click', (e) => {
      const b = e.target.closest('[data-diff]');
      if (!b) return;
      difficulty = b.dataset.diff;
      set('lx_game_diff', difficulty);
      $all('#diffRow button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.diff === difficulty)));
    });
    $('#startBtn').onclick = start;
  }

  function start() {
    chips.forEach(c => c.el.remove());
    chips = [];
    target = null;
    score = 0;
    lives = 3;
    combo = 0;
    level = 1;
    hits = 0;
    misses = [];
    slowUntil = 0;
    running = true;
    $('#veil').classList.add('is-hidden');
    $('#target').hidden = false;
    $('#targetSub').textContent = '';
    renderHud();
    const diff = DIFF[difficulty];
    for (let i = 0; i < diff.count; i++) spawnChip(i * 26);
    pickTarget();
    lastTs = 0;
    lastSpawn = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function gameOver() {
    running = false;
    cancelAnimationFrame(rafId);
    chips.forEach(c => c.el.remove());
    chips = [];
    target = null;
    $('#target').hidden = true;

    const b = best();
    if (score > (b.score || 0)) set('lx_game_best', { score, date: Date.now() });
    set('lx_game_plays', plays() + 1);
    renderBest();

    const uniqueMiss = [];
    const seen = new Set();
    misses.forEach(m => { if (!seen.has(m.w)) { seen.add(m.w); uniqueMiss.push(m); } });

    $('#veil').classList.remove('is-hidden');
    $('#veilBody').innerHTML = `
      <h2 class="veil-title">本局结束</h2>
      <div class="game-result">
        <div><b>${score}</b><small>得分</small></div>
        <div><b>${hits}</b><small>成功拦截</small></div>
        <div><b>${level}</b><small>到达关卡</small></div>
      </div>
      <p class="veil-text">命中 ${hits} 次，失误 ${misses.length} 次 · 准确率 ${hits + misses.length ? Math.round(hits / (hits + misses.length) * 100) : 0}%</p>
      ${uniqueMiss.length ? `<div class="miss-list">${uniqueMiss.slice(0, 12).map(m => `<div class="miss-item"><span class="w">${escapeHtml(m.w)}</span><span class="m">${escapeHtml(m.t)}</span></div>`).join('')}</div>` : '<p class="veil-text">一个都没漏，这局很干净。</p>'}
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:4px">
        <button class="btn btn-primary" id="againBtn">再来一局</button>
        <button class="btn btn-ghost" id="changeDiff">换难度</button>
        ${uniqueMiss.length ? '<button class="btn" id="collectMiss">把这 ' + uniqueMiss.length + ' 个词收进生词本</button>' : ''}
        <a class="btn btn-ghost" href="words.html">去背单词</a>
      </div>`;
    $('#againBtn').onclick = start;
    $('#changeDiff').onclick = showStart;
    const cm = $('#collectMiss');
    if (cm) cm.onclick = () => {
      let n = 0;
      uniqueMiss.forEach(m => {
        if (!Collect.has(m.w)) { Collect.add(m.w, m.entry || { w: m.w, t: m.t, p: '' }, '', '词战'); n += 1; }
      });
      toast(n ? '已收进生词本 ' + n + ' 个词' : '这些词已经在生词本里了');
      cm.disabled = true;
    };
  }

  /* ------------------------------ 词块 ------------------------------ */

  function spawnChip(yOffset) {
    const diff = DIFF[difficulty];
    if (chips.filter(c => !c.dead).length >= diff.count + (level > 3 ? 1 : 0)) return;
    const active = new Set(chips.filter(c => !c.dead).map(c => c.meaning));
    let pick = null;
    for (let k = 0; k < 60; k++) {
      const e = pool[Math.floor(Math.random() * pool.length)];
      const m = meaningOf(e);
      if (!active.has(m)) { pick = { entry: e, meaning: m }; break; }
    }
    if (!pick) return;
    // 避免和刚出现的词同首字母，减少阅读干扰
    const el = document.createElement('div');
    el.className = 'chip-word';
    el.textContent = pick.entry.w;
    arena.appendChild(el);
    const w = el.offsetWidth;
    const c = {
      el,
      word: pick.entry.w,
      entry: pick.entry,
      meaning: pick.meaning,
      x: 14 + Math.random() * Math.max(10, arena.clientWidth - w - 28),
      y: -34 - (yOffset || 0),
      vy: (diff.speed + (level - 1) * diff.ramp) * (0.92 + Math.random() * 0.18),
      dead: false,
      locked: false,
    };
    el.style.transform = 'translate3d(' + c.x + 'px,' + c.y + 'px,0)';
    el.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      onChip(c);
    });
    chips.push(c);
    return c;
  }

  function removeChip(c) {
    c.dead = true;
    c.el.remove();
    chips = chips.filter(x => x !== c);
  }

  function pickTarget() {
    const alive = chips.filter(c => !c.dead);
    if (!alive.length) { spawnChip(0); if (!chips.length) return; }
    const cand = chips.filter(c => !c.dead && !c.isTarget);
    target = cand.length ? cand[Math.floor(Math.random() * cand.length)] : chips[0];
    target.isTarget = true;
    $('#targetZh').textContent = target.meaning;
    $('#targetSub').textContent = '命中后下一个词会接上';
  }

  function onChip(c) {
    if (!running || c.dead || c.locked) return;

    if (c !== target) {
      // 点错：扣一颗心，词块继续往下落，连击清零
      c.locked = true;
      c.el.classList.add('is-wrong');
      setTimeout(() => { c.el.classList.remove('is-wrong'); c.locked = false; }, 450);
      combo = 0;
      lives -= 1;
      hitFeedback(c, false);
      misses.push({ w: c.word, t: c.meaning, entry: c.entry, reason: '点错' });
      renderHud();
      beep(false);
      if (lives <= 0) gameOver();
      return;
    }

    c.dead = true;
    c.el.classList.add('is-right');
    setTimeout(() => c.el.remove(), 320);
    chips = chips.filter(x => x !== c);
    scoreCorrect(c);
  }

  function scoreCorrect(c) {
    combo += 1;
    hits += 1;
    const mult = 1 + Math.min(4, Math.floor(combo / 5));
    score += 10 * mult;
    hitFeedback(c, true);
    beep(true);
    if (combo % 8 === 0) {
      slowUntil = performance.now() + 5000;
      toast('连击 ' + combo + '，慢放 5 秒');
    }
    if (hits % 10 === 0) {
      level += 1;
      toast('第 ' + level + ' 关，落速加快');
      spawnChip(0);
    }
    target = null;
    renderHud();
    spawnChip(0);
    pickTarget();
  }

  function hitFeedback(c, good) {
    if (!c) return;
    const t = document.createElement('div');
    t.className = 'float-score' + (good ? '' : ' is-bad');
    t.textContent = good ? ('+' + (10 * (1 + Math.min(4, Math.floor(combo / 5)))) + (combo > 2 ? ' x' + combo : '')) : '×';
    t.style.left = c.x + 'px';
    t.style.top = Math.max(30, c.y) + 'px';
    arena.appendChild(t);
    setTimeout(() => t.remove(), 900);
  }

  function missTarget(c) {
    c.dead = true;
    c.el.remove();
    chips = chips.filter(x => x !== c);
    target = null;
    combo = 0;
    lives -= 1;
    lives = Math.max(0, lives);
    $('#targetSub').textContent = '刚才的答案是 ' + c.word;
    misses.push({ w: c.word, t: c.meaning, entry: c.entry, reason: '漏掉' });
    renderHud();
    beep(false);
    if (lives <= 0) { gameOver(); return; }
    spawnChip(0);
    pickTarget();
  }

  /* ------------------------------ 主循环 ------------------------------ */

  function loop(ts) {
    if (!running) return;
    if (!lastTs) lastTs = ts;
    const raw = Math.min(64, ts - lastTs);
    lastTs = ts;
    const scale = ts < slowUntil ? 0.45 : 1;
    const dt = raw / 1000 * scale;
    const floorY = arena.clientHeight - 120;

    for (const c of chips.slice()) {
      if (c.dead) continue;
      c.y += c.vy * dt;
      c.el.style.transform = 'translate3d(' + c.x + 'px,' + c.y + 'px,0)';
      if (c.y >= floorY) {
        if (c === target) missTarget(c);
        else if (c.isTarget) { /* 已被替换 */ removeChip(c); }
        else removeChip(c);
      }
    }

    if (ts - lastSpawn > DIFF[difficulty].spawn) {
      lastSpawn = ts;
      spawnChip(0);
      if (!target && chips.length) pickTarget();
    }

    $('#slowBadge').hidden = !(ts < slowUntil);
    $('#comboFill').style.width = ((combo % 8) / 8 * 100) + '%';
    rafId = requestAnimationFrame(loop);
  }

  function renderHud() {
    $('#scoreText').textContent = score;
    $('#comboText').textContent = combo;
    $('#levelText').textContent = level;
    const box = $('#lives');
    box.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const el = document.createElement('span');
      el.className = 'life' + (i < lives ? '' : ' is-off');
      box.appendChild(el);
    }
  }

  /* ------------------------------ 音效 ------------------------------ */

  function beep(good) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'triangle';
      o.frequency.value = good ? 660 : 190;
      g.gain.value = 0.05;
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start();
      o.stop(audioCtx.currentTime + (good ? 0.08 : 0.16));
    } catch (e) { /* 忽略 */ }
  }

  /* ------------------------------ 事件 ------------------------------ */

  function bindEvents() {
    $('#soundToggle').onclick = () => {
      soundOn = !soundOn;
      set('lx_game_sound', soundOn);
      renderSound();
    };

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !running) {
        if ($('#veil').classList.contains('is-hidden')) return;
        if ($('#startBtn')) $('#startBtn').click();
        else if ($('#againBtn')) $('#againBtn').click();
      }
      if (e.key === 'Escape' && running) gameOver();
    });

    window.addEventListener('resize', () => {
      chips.forEach(c => {
        const w = c.el.offsetWidth;
        c.x = Math.min(c.x, Math.max(10, arena.clientWidth - w - 14));
      });
    });
  }

  init();
})();

