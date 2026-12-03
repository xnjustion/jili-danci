/* 首页：把学习状态从本地读出来填到界面上 */
(function () {
  'use strict';
  const { $, SRS, Docs, Settings, Dict, speak, dayKey } = LX;

  function renderStats() {
    const s = SRS.stats();
    const set = Settings.get();
    $('#mDue').textContent = s.due;
    $('#mNew').innerHTML = s.newDone + '<small>/' + set.dailyNew + '</small>';
    $('#mMastered').textContent = s.mastered;
    $('#mStreak').textContent = s.streak;
    $('#modDue').textContent = s.due;
    $('.streak b').textContent = s.streak;

    const pct = Math.min(100, Math.round(s.mastered / 3000 * 1000) / 10);
    requestAnimationFrame(() => {
      $('#rulerFill').style.width = pct + '%';
      $('#rulerFlag').style.left = pct + '%';
    });
    $('#rulerFlag').textContent = s.mastered;
    $('#rulerCount').textContent = s.mastered.toLocaleString('en-US') + ' / 3,000';

    const hint = $('#todayHint');
    if (s.due > 0) hint.textContent = '有 ' + s.due + ' 个词到期，先清一轮再学新的。';
    else if (s.newDone < set.dailyNew) hint.textContent = '今天还差 ' + (set.dailyNew - s.newDone) + ' 个新词。';
    else if (s.learning === 0) hint.textContent = '还没有记录，先来 10 分钟。';
    else hint.textContent = '今天的量完成了，去读一篇文档巩固。';

    const d = new Date();
    $('#todayDate').textContent = dayKey() + ' · 星期' + '日一二三四五六'[d.getDay()];
  }

  function renderDocs() {
    Docs.list().then(list => { $('#modDocs').textContent = list.length; }).catch(() => {});
  }

  function renderBest() {
    const best = LX.get('lx_game_best', { score: 0 });
    $('#modBest').textContent = best.score || 0;
  }

  async function wordOfDay() {
    try {
      const core = await fetch('data/core.json').then(r => r.json());
      const idx = Math.floor((Date.now() / 86400000) % core.length);
      const e = core[idx];
      $('#wodWord').textContent = e.w + (e.p ? '  ' + e.p : '');
      $('#wodMean').textContent = Dict.shortMeaning(e, 30) || e.t.split('\n')[0];
      const btn = $('#wodSpeak');
      btn.onclick = () => speak(e.w);
    } catch (err) {
      $('#wodMean').textContent = '词库没加载成功，检查一下本地服务是否在运行。';
    }
  }

  renderStats();
  renderDocs();
  renderBest();
  wordOfDay();
  loadNews();

  async function loadNews() {
    const box = $('#newsList');
    try {
      const data = await fetch('/english-api/news').then(r => r.json());
      if (!data.ok || !data.items || !data.items.length) {
        box.innerHTML = '<div class="news-loading">' + (data.error || '暂时没有新闻，请稍后再试') + '</div>';
        return;
      }
      box.innerHTML = data.items.map((n, i) => {
        const date = n.date ? new Date(n.date).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }) : '';
        const img = n.image ? '<div class="news-img"><img src="/english-api/img?url=' + encodeURIComponent(n.image) + '" alt="" loading="lazy"></div>' : '';
        return '<a class="news-item' + (n.image ? ' has-img' : '') + '" data-i="' + i + '" href="javascript:void(0)">' +
          img +
          '<div class="news-body">' +
            '<div class="news-src">' + LX.escapeHtml(n.source) + ' <span>·</span> ' + date + '</div>' +
            '<div class="news-title">' + LX.escapeHtml(n.title) + '</div>' +
            (n.summary ? '<div class="news-sum">' + LX.escapeHtml(n.summary) + '</div>' : '') +
          '</div>' +
        '</a>';
      }).join('');
      LX.$all('.news-item', box).forEach(a => a.onclick = () => openNews(data.items[Number(a.dataset.i)]));
    } catch (err) {
      box.innerHTML = '<div class="news-loading">新闻加载失败，请确认本地服务已启动。</div>';
    }
  }

  async function openNews(item) {
    const box = $('#newsList');
    box.classList.add('is-loading');
    try {
      const r = await fetch('/english-api/article?url=' + encodeURIComponent(item.url)).then(x => x.json());
      if (!r.ok) throw new Error(r.error || '抓取失败');
      // 服务端已把文章切成约 3 句一段的小块，分页模式会自动每页拼 3-5 段
      const blocks = [{ type: 'h', text: item.title }]
        .concat((r.blocks || []).map(t => ({ type: 'p', text: t })));
      const id = 'news_' + Date.now();
      await Docs.put({ id, title: '📰 ' + item.title.slice(0, 60), blocks, at: Date.now(), source: item.url });
      LX.set('lx_last_doc', id);
      location.href = 'reader.html';
    } catch (err) {
      box.classList.remove('is-loading');
      alert('打开文章失败：' + err.message + '。可以直接访问原文：\n' + item.url);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { renderStats(); renderBest(); }
  });
})();

