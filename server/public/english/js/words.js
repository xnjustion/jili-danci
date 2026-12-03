/* 背单词：队列、词卡、评分、词库、生词本 */
(function () {
  'use strict';
  const { $, $all, get, set, SRS, Collect, Settings, Dict, speak, toast, dayKey, escapeHtml } = LX;

  const TAG_NAME = { zk: '中考', gk: '高考', cet4: '四级', cet6: '六级', ky: '考研', toefl: '托福', ielts: '雅思', gre: 'GRE', gwy: '公务员' };
  const INTERVAL_TEXT = ['10 分钟', '8 小时', '1 天', '3 天', '7 天', '16 天', '35 天'];

  let core = [];
  let coreMap = new Map();
  let phrases = [];
  let learnedPhrases = new Set(get('lx_phrase', []));
  let mode = 'session';
  let queue = [];
  let qi = 0;
  let revealed = false;
  let extraNew = 0;
  let todayCount = { 0: 0, 1: 0, 2: 0, 3: 0 };
  let libFilter = 'all';
  let libQuery = '';
  let libShown = 200;
  let phraseFilter = 'all';
  let phraseQuery = '';
  let phraseShown = 120;

  /* --------------------------- 初始化 --------------------------- */

  async function init() {
    try {
      const [c, ph] = await Promise.all([
        fetch('data/core.json').then(r => r.json()),
        fetch('data/phrases.json').then(r => r.json()).catch(() => []),
      ]);
      core = c;
      phrases = Array.isArray(ph) ? ph : [];
      coreMap = new Map(core.map(e => [e.w, e]));
    } catch (e) {
      toast('词库加载失败，请确认本地服务正在运行', true);
      return;
    }
    $('#dailyGoal').value = String(Settings.get().dailyNew);
    bindEvents();
    buildQueue();
    render();
  }

  function entryOf(word) {
    if (coreMap.has(word)) return coreMap.get(word);
    const c = Collect.list().find(x => x.w === word);
    if (c) return { w: c.w, p: c.p, t: c.t, ctx: c.ctx, src: c.src, custom: true };
    return { w: word, p: '', t: '', custom: true };
  }

  function buildQueue(keepPosition) {
    const st = SRS.load();
    const due = SRS.dueList().slice(0, 120).map(w => ({ entry: entryOf(w), isNew: false }));
    const newLimit = Math.max(0, Settings.get().dailyNew - st.day.newDone) + extraNew;
    const fresh = core
      .filter(e => !st.words[e.w])
      .slice(0, newLimit)
      .map(e => ({ entry: e, isNew: true }));
    queue = due.concat(fresh);
    if (!keepPosition) qi = 0;
    revealed = false;
    render();
  }

  /* --------------------------- 词卡视图 --------------------------- */

  function render() {
    renderTabs();
    renderStats();
    renderAsideQueue();
    if (mode === 'session') renderCard();
    if (mode === 'library') renderLibrary();
    if (mode === 'collect') renderCollect();
    if (mode === 'phrase') renderPhrase();
  }

  function renderTabs() {
    LX.$all('#modeTabs button').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    });
    $('#tabCollectCount').textContent = Collect.list().length;
    $('#tabPhraseCount').textContent = learnedPhrases.size;
    $('#sessionMeter').style.display = mode === 'session' ? 'flex' : 'none';
    $('#dailyGoal').style.display = mode === 'session' ? 'inline-block' : 'none';
  }

  function renderStats() {
    const s = SRS.stats();
    $('#sNew').textContent = s.newDone;
    $('#sReview').textContent = s.reviewDone;
    $('#sMastered').textContent = s.mastered;
    $('#sStreak').textContent = s.streak;
    $('#statDate').textContent = dayKey();
    $('.streak b').textContent = s.streak;
  }

  function renderAsideQueue() {
    const box = $('#queueList');
    $('#queueCount').textContent = Math.max(0, queue.length - qi);
    if (mode !== 'session') { box.innerHTML = '<p class="empty-note">切回「今日学习」可查看本次队列。</p>'; return; }
    const rest = queue.slice(qi, qi + 8);
    if (!rest.length) { box.innerHTML = '<p class="empty-note">队列已清空，今天的任务完成了。</p>'; return; }
    box.innerHTML = rest.map((item, i) => `
      <div class="queue-item">
        <span>${escapeHtml(item.entry.w)}${i === 0 ? ' ←' : ''}</span>
        <small>${item.isNew ? '新词' : '复习'}</small>
      </div>`).join('');
  }

  function renderCard() {
    const card = $('#wordCard');
    const meta = $('#cardMeta');
    const answer = $('#answer');
    const actions = $('#cardActions');
    const rateRow = $('#rateRow');
    const current = queue[qi];

    if (!current) {
      card.classList.remove('is-collect');
      meta.innerHTML = '';
      $('#wordText').textContent = '今天的任务完成了';
      $('#wordPhon').textContent = '';
      $('#speakBtn').style.display = 'none';
      answer.hidden = true;
      $('#wordHint').textContent = '错误 ' + todayCount[0] + ' 个 · 模糊 ' + todayCount[1] + ' 个 · 记得 ' + todayCount[2] + ' 个 · 秒答 ' + todayCount[3] + ' 个';
      rateRow.hidden = true;
      actions.innerHTML = `
        <button class="btn btn-primary" id="moreNew">再来 20 个新词</button>
        <a class="btn btn-ghost" href="reader.html">去精读一篇文档</a>
        <button class="btn btn-ghost" id="goLibrary">浏览词库</button>`;
      $('#moreNew').onclick = () => { extraNew += 20; buildQueue(false); toast('已追加 20 个新词'); };
      $('#goLibrary').onclick = () => switchMode('library');
      $('#cardCounter').textContent = '0 / 0';
      updateMeter();
      renderAsideQueue();
      return;
    }

    const e = current.entry;
    const rec = SRS.get(e.w);
    const isCollect = Collect.has(e.w);
    card.classList.toggle('is-collect', isCollect);

    const tags = (e.g || []).map(t => TAG_NAME[t]).filter(Boolean);
    meta.innerHTML = `
      <span class="chip ${current.isNew ? 'chip-jade' : ''}">${current.isNew ? '新词' : '复习'}</span>
      ${rec ? `<span class="chip">第 ${rec.n + 1} 次</span>` : ''}
      ${tags.slice(0, 3).map(t => `<span class="chip">${t}</span>`).join('')}
      ${isCollect ? '<span class="chip chip-red">生词本</span>' : ''}
      ${e.custom ? '<span class="chip">自选词</span>' : ''}
      <span class="chip num">#${e.r || '—'}</span>`;

    $('#wordText').textContent = e.w;
    $('#wordPhon').textContent = e.p ? '/' + e.p + '/' : '';
    $('#speakBtn').style.display = '';
    $('#wordHint').hidden = revealed;
    answer.hidden = !revealed;

    if (revealed) {
      const pos = Dict.parsePos(e);
      $('#answerPos').innerHTML = pos.map(p => `<span class="chip">${escapeHtml(p)}.</span>`).join('');
      $('#answerPos').hidden = !pos.length;
      $('#answerZh').textContent = e.t || '（这个词条没有中文释义）';
      const en = e.d || '';
      $('#answerEn').hidden = !en;
      $('#answerEn').textContent = en;
      const forms = Dict.forms(e);
      $('#answerForms').hidden = !forms.length;
      $('#answerForms').innerHTML = forms.length ? '<span style="color:var(--muted)">词形</span>' + forms.map(f => `<span class="chip">${escapeHtml(f)}</span>`).join('') : '';
      const ctx = e.ctx || '';
      $('#answerCtx').hidden = !ctx;
      $('#answerCtx').innerHTML = ctx
        ? escapeHtml(ctx).replace(new RegExp('\\b' + e.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'ig'), m => `<mark style="background:var(--red-soft);padding:0 2px">${m}</mark>`) +
          (e.src ? `<span class="ctx-src">出自：${escapeHtml(e.src)}</span>` : '')
        : '';
      rateRow.hidden = false;
      actions.innerHTML = '';
      renderRateRow(rec);
      loadExamples(e);
    } else {
      rateRow.hidden = true;
      actions.innerHTML = `
        <button class="btn btn-primary" id="revealBtn" style="min-width:180px">显示释义</button>
        <button class="btn btn-ghost" id="collectBtn">${isCollect ? '已在生词本' : '加入生词本'}</button>
        <button class="btn btn-ghost" id="skipBtn" title="先跳过，稍后再说">跳过</button>`;
      $('#revealBtn').onclick = reveal;
      $('#collectBtn').onclick = () => toggleCollect(e);
      $('#skipBtn').onclick = () => { queue.push(queue.splice(qi, 1)[0]); render(); };
    }

    $('#speakBtn').onclick = () => speak(e.w);
    $('#cardCounter').textContent = '第 ' + (qi + 1) + ' / ' + queue.length + ' 张';
    updateMeter();
    renderAsideQueue();
  }

  function renderRateRow(rec) {
    const box = $('#rateRow');
    const base = rec ? rec.b : 0;
    const nextBox = (lv) => lv === 0 ? 0 : Math.min(6, base + (lv === 3 ? 2 : 1));
    const labels = [
      { lv: 0, name: '忘记', hint: INTERVAL_TEXT[0] },
      { lv: 1, name: '模糊', hint: base <= 1 ? INTERVAL_TEXT[1] : INTERVAL_TEXT[2] },
      { lv: 2, name: '记得', hint: INTERVAL_TEXT[nextBox(2)] },
      { lv: 3, name: '秒答', hint: INTERVAL_TEXT[nextBox(3)] },
    ];
    box.innerHTML = labels.map(l => `
      <button class="rate-btn" data-level="${l.lv}">
        <b>${l.name}</b><small>${l.lv === 0 ? '10 分钟后' : '再隔 ' + l.hint}</small>
      </button>`).join('');
    LX.$all('.rate-btn', box).forEach(b => b.addEventListener('click', () => rate(Number(b.dataset.level))));
  }

  function updateMeter() {
    const total = queue.length;
    const done = Math.min(qi, total);
    const pct = total ? Math.round(done / total * 100) : 0;
    $('#meterFill').style.width = pct + '%';
    $('#meterText').textContent = done + ' / ' + total;
  }

  function reveal() {
    revealed = true;
    renderCard();
    const answer = $('#answer');
    answer.classList.remove('is-flip');
    void answer.offsetWidth;
    answer.classList.add('is-flip');
    setTimeout(() => answer.classList.remove('is-flip'), 620);
    if (Settings.get().autoSpeak) speak(queue[qi].entry.w);
  }

  function toggleCollect(e) {
    if (Collect.has(e.w)) {
      Collect.remove(e.w);
      toast('已从生词本移除');
    } else {
      Collect.add(e.w, e, e.ctx || '', e.src || '背单词');
      toast('已加入生词本');
    }
    render();
  }

  function rate(level) {
    const item = queue[qi];
    if (!item) return;
    const e = item.entry;
    SRS.rate(e.w, level);
    SRS.touch(item.isNew && level !== 0 ? 'new' : 'review');
    todayCount[level] += 1;
    qi += 1;
    revealed = false;
    render();
  }

  async function loadExamples(e) {
    const box = $('#answerExamples');
    if (!box) return;
    box.hidden = true;
    box.innerHTML = '';
    try {
      const r = await fetch('/english-api/examples?w=' + encodeURIComponent(e.w));
      const data = await r.json();
      if (!data.ok || !data.examples || !data.examples.length) return;
      box.innerHTML = '<div class="ex-title">例句</div>' + data.examples.map((x, i) =>
        '<div class="ex-item">' +
          '<button class="btn btn-sm ex-play" data-i="' + i + '" title="朗读">▶</button>' +
          '<div class="ex-text"><div class="ex-en">' + LX.escapeHtml(x.en) + '</div>' +
          '<div class="ex-zh">' + LX.escapeHtml(x.zh) + '</div></div>' +
        '</div>').join('');
      box._list = data.examples;
      box.hidden = false;
      LX.$all('.ex-play', box).forEach(b => b.onclick = () => {
        const item = box._list[Number(b.dataset.i)];
        if (item) LX.speak(item.en);
      });
    } catch (err) { /* 例句加载失败不影响主流程 */ }
  }

  /* --------------------------- 词库视图 --------------------------- */

  function statusOf(word) {
    const rec = SRS.get(word);
    if (!rec) return 'new';
    return rec.b >= 4 ? 'mastered' : 'learning';
  }

  function renderLibrary() {
    const st = SRS.load();
    const q = libQuery.trim().toLowerCase();
    let rows = core.filter(e => {
      if (q && !e.w.includes(q) && !(e.t || '').toLowerCase().includes(q)) return false;
      if (libFilter === 'all') return true;
      return statusOf(e.w) === libFilter;
    });
    $('#libCount').textContent = rows.length.toLocaleString('en-US') + ' 个词';
    const slice = rows.slice(0, libShown);
    $('#libBody').innerHTML = slice.map(e => {
      const rec = st.words[e.w];
      const state = statusOf(e.w);
      const stateChip = state === 'mastered' ? '<span class="chip chip-jade">已掌握</span>'
        : state === 'learning' ? `<span class="chip">学习中 ${rec ? rec.b : 0}/6</span>`
        : '<span class="chip">未学</span>';
      const marked = Collect.has(e.w);
      return `<tr>
        <td class="w-cell">${escapeHtml(e.w)}</td>
        <td style="font-family:var(--font-mono);font-size:11.5px;color:var(--muted)">${e.p ? '/' + escapeHtml(e.p) + '/' : ''}</td>
        <td><span class="meaning" title="${escapeHtml((e.t || '').replace(/\n/g, ' / '))}">${escapeHtml(Dict.shortMeaning(e, 40))}</span></td>
        <td class="w-act">
          <span class="table-actions">
            <button class="icon-btn" data-act="speak" data-w="${escapeHtml(e.w)}" title="朗读">♪</button>
            <button class="icon-btn ${marked ? 'is-on' : ''}" data-act="star" data-w="${escapeHtml(e.w)}" title="生词本">${marked ? '★' : '☆'}</button>
            <button class="icon-btn" data-act="master" data-w="${escapeHtml(e.w)}" title="标记已掌握">✓</button>
          </span>
          ${stateChip}
        </td>
      </tr>`;
    }).join('');
    $('#libMore').hidden = rows.length <= libShown;
  }

  /* --------------------------- 常用词组视图 --------------------------- */

  function renderPhrase() {
    const q = phraseQuery.trim().toLowerCase();
    const rows = phrases.filter(p => {
      if (q && !p.en.toLowerCase().includes(q) && !p.zh.includes(q)) return false;
      if (phraseFilter === 'done') return learnedPhrases.has(p.en);
      if (phraseFilter === 'todo') return !learnedPhrases.has(p.en);
      return true;
    });
    $('#phraseCount').textContent = '已记 ' + learnedPhrases.size + ' / ' + phrases.length;
    $('#phraseBody').innerHTML = rows.slice(0, phraseShown).map(p => {
      const done = learnedPhrases.has(p.en);
      return `<tr>
        <td style="font-family:var(--font-read);font-size:14.5px">${escapeHtml(p.en)}</td>
        <td>${escapeHtml(p.zh)}</td>
        <td class="w-act"><button class="btn btn-sm ${done ? '' : 'btn-ghost'}" data-phrase="${escapeHtml(p.en)}">${done ? '记住了' : '记一下'}</button></td>
      </tr>`;
    }).join('');
    $('#phraseMore').hidden = rows.length <= phraseShown;
  }

  /* --------------------------- 生词本视图 --------------------------- */

  function renderCollect() {
    const list = Collect.list();
    $('#tabCollectCount').textContent = list.length;
    if (!list.length) {
      $('#collectList').innerHTML = `<div class="panel" style="padding:26px">
        <p class="empty-note">生词本还是空的。在精读页点任意单词，右侧释义卡里按「收藏」，词和它所在的句子会一起进来。</p>
        <a class="btn btn-sm" href="reader.html" style="margin-top:14px">去精读</a>
      </div>`;
      return;
    }
    $('#collectList').innerHTML = `<div class="panel">` + list.map((c, i) => `
      <div class="collect-item">
        <div>
          <div class="cw">${escapeHtml(c.w)}</div>
          <div style="font-family:var(--font-mono);font-size:11px;color:var(--muted)">${c.p ? '/' + escapeHtml(c.p) + '/' : ''}</div>
        </div>
        <div class="cm">
          ${escapeHtml(c.t || '（暂无释义）')}
          ${c.ctx ? `<div style="margin-top:4px;font-family:var(--font-read);color:var(--muted);font-size:12px">${escapeHtml(c.ctx).slice(0, 120)}${c.ctx.length > 120 ? '…' : ''}</div>` : ''}
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;flex:0 0 auto">
          <button class="btn btn-sm" data-collect="queue" data-w="${escapeHtml(c.w)}">加入复习</button>
          <button class="btn btn-sm btn-ghost" data-collect="del" data-w="${escapeHtml(c.w)}">移除</button>
        </div>
      </div>`).join('') + '</div>';
  }

  /* --------------------------- 事件 --------------------------- */

  function switchMode(next) {
    mode = next;
    $('#viewSession').hidden = next !== 'session';
    $('#viewLibrary').hidden = next !== 'library';
    $('#viewCollect').hidden = next !== 'collect';
    $('#viewPhrase').hidden = next !== 'phrase';
    if (next === 'session' && !queue.length) buildQueue();
    render();
  }

  function bindEvents() {
    $('#modeTabs').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-mode]');
      if (b) switchMode(b.dataset.mode);
    });

    $('#dailyGoal').addEventListener('change', (e) => {
      Settings.save({ dailyNew: Number(e.target.value) });
      extraNew = 0;
      buildQueue();
      toast('每天新词量已设为 ' + e.target.value + ' 个');
    });

    $('#libSearch').addEventListener('input', (e) => {
      libQuery = e.target.value;
      libShown = 200;
      renderLibrary();
    });

    $('#libFilter').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-filter]');
      if (!b) return;
      libFilter = b.dataset.filter;
      libShown = 200;
      LX.$all('#libFilter button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      renderLibrary();
    });

    $('#libMore').addEventListener('click', () => { libShown += 200; renderLibrary(); });

    $('#phraseSearch').addEventListener('input', (e) => {
      phraseQuery = e.target.value;
      phraseShown = 120;
      renderPhrase();
    });

    $('#phraseFilter').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-pfilter]');
      if (!b) return;
      phraseFilter = b.dataset.pfilter;
      phraseShown = 120;
      LX.$all('#phraseFilter button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      renderPhrase();
    });

    $('#phraseMore').addEventListener('click', () => { phraseShown += 120; renderPhrase(); });

    $('#phraseBody').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-phrase]');
      if (!b) return;
      const en = b.dataset.phrase;
      if (learnedPhrases.has(en)) learnedPhrases.delete(en);
      else learnedPhrases.add(en);
      set('lx_phrase', Array.from(learnedPhrases));
      renderPhrase();
      renderTabs();
    });

    $('#libBody').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      const w = b.dataset.w;
      const entry = coreMap.get(w);
      if (b.dataset.act === 'speak') speak(w);
      if (b.dataset.act === 'star') {
        if (Collect.has(w)) { Collect.remove(w); toast('已移出生词本'); } else { Collect.add(w, entry, '', '词库'); toast('已加入生词本'); }
        render();
      }
      if (b.dataset.act === 'master') { SRS.markMastered(w); toast('「' + w + '」标记为已掌握'); render(); }
    });

    $('#collectList').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-collect]');
      if (!b) return;
      const w = b.dataset.w;
      if (b.dataset.collect === 'del') { Collect.remove(w); render(); return; }
      const st = SRS.load();
      if (!st.words[w]) {
        st.words[w] = { b: 0, due: Date.now(), n: 0, ok: 0, bad: 0 };
        SRS.save(st);
      }
      SRS.touch('new');
      toast('「' + w + '」已进入复习队列');
      switchMode('session');
      buildQueue();
    });

    $('#collectToSession').addEventListener('click', () => {
      const st = SRS.load();
      let added = 0;
      Collect.list().forEach(c => {
        if (!st.words[c.w]) { st.words[c.w] = { b: 0, due: Date.now(), n: 0, ok: 0, bad: 0 }; added += 1; }
      });
      SRS.save(st);
      toast(added ? '已排入 ' + added + ' 个生词' : '生词都已经在队列里了');
      switchMode('session');
      buildQueue();
    });

    document.addEventListener('keydown', (e) => {
      if (mode !== 'session') return;
      if (e.target.matches('input, textarea, select')) return;
      const current = queue[qi];
      if (!current) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!revealed) reveal();
      } else if (/^[1-4]$/.test(e.key) && revealed) {
        e.preventDefault();
        rate(Number(e.key) - 1);
      }
    });

    document.addEventListener('lx:settings', render);
  }

  init();
})();

