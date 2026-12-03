/* 精读：文件解析、分页、划词、段落翻译 */
(function () {
  'use strict';
  const { $, $all, Docs, Dict, Settings, Collect, Translate, speak, toast, escapeHtml, setTheme, get, set } = LX;

  if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';

  const FONTS = {
    serif: 'Georgia, "Songti SC", "SimSun", serif',
    sans: '"Segoe UI", "Microsoft YaHei", sans-serif',
    mono: '"Cascadia Mono", Consolas, monospace',
  };

  let docs = [];
  let doc = null;
  let items = [];          // [{ i }] 每个可见单元对应 doc.blocks 的索引
  let pages = [];
  let pageIndex = 0;
  let layout = get('lx_layout', 'page');
  let translations = {};
  let showZh = false;
  let currentBlock = -1;
  let trText = '';
  let trIndex = -1;
  let translating = false;
  let cancelTranslate = false;
  let lastHit = null;
  let dictReady = false;

  /* ============================== 初始化 ============================== */

  async function init() {
    bindEvents();
    applyView();
    updateEngineLabel();
    renderCollect();

    Dict.load().then(() => { dictReady = true; }).catch(() => toast('词典没能加载', true));

    try {
      docs = await Docs.list();
      renderRail();
      const lastId = get('lx_last_doc', '');
      if (lastId && docs.some(d => d.id === lastId)) await openDoc(lastId);
      else if (docs.length) await openDoc(docs[0].id);
      else $('#sheet').style.display = 'none';
    } catch (e) {
      toast('本地文档库打开失败：' + e.message, true);
    }
    refreshStats();
  }

  function refreshStats() {
    const s = LX.SRS.stats();
    $('.streak b').textContent = s.streak;
    $('#sbCollectCount').textContent = Collect.list().length;
  }

  /* ============================== 视图设置 ============================== */

  function applyView() {
    const s = Settings.get();
    const sheet = $('#sheet');
    sheet.style.setProperty('--read-size', s.readSize + 'px');
    sheet.style.setProperty('--read-lh', s.readLh);
    sheet.style.setProperty('--sheet-w', s.readWidth + 'px');
    $('#sheetInner').style.fontFamily = FONTS[s.readFont] || FONTS.serif;
    $('#fsValue').textContent = s.readSize;
    $('#fontSel').value = s.readFont;
    $('#lhSel').value = String(s.readLh);
    $('#widthSel').value = String(s.readWidth);
    const theme = get('lx_theme', 'paper');
    $('#themeBtn').textContent = theme === 'night' ? '夜间' : '纸面';
    $('#layoutMode').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === layout)));
  }

  function relayout(keepBlock) {
    if (!doc) return;
    const focus = keepBlock === undefined ? currentBlock : keepBlock;
    items = doc.blocks.map((b, i) => ({ i }));
    const inner = $('#sheetInner');
    if (layout === 'flow') {
      inner.style.overflowY = 'auto';
      inner.innerHTML = items.map(it => itemHtml(it.i)).join('');
      $('#pageFoot').hidden = true;
      markTarget(focus);
      if (focus >= 0) {
        const el = inner.querySelector('.doc-block[data-i="' + focus + '"]');
        if (el) el.scrollIntoView({ block: 'center' });
      }
      return;
    }
    inner.style.overflowY = 'hidden';
    $('#pageFoot').hidden = false;
    computePages();
    pageIndex = Math.min(pageIndex, Math.max(0, pages.length - 1));
    if (focus >= 0) {
      const p = pages.findIndex(pg => pg.some(k => items[k].i === focus));
      if (p >= 0) pageIndex = p;
    }
    renderPage();
  }

  function computePages() {
    const inner = $('#sheetInner');
    const maxH = inner.clientHeight || 520;
    inner.innerHTML = items.map(it => itemHtml(it.i)).join('');
    const gap = parseFloat(getComputedStyle(inner).fontSize || '17') * 0.92;
    const heights = Array.from(inner.children).map(el => el.getBoundingClientRect().height);
    pages = [];
    let cur = [], h = 0;
    heights.forEach((bh, k) => {
      const add = bh + (cur.length ? gap : 0);
      if (h + add > maxH && cur.length) { pages.push(cur); cur = [k]; h = bh; }
      else { cur.push(k); h += add; }
    });
    if (cur.length) pages.push(cur);
    if (!pages.length) pages = [[]];
  }

  function renderPage() {
    const inner = $('#sheetInner');
    const page = pages[pageIndex] || [];
    inner.innerHTML = page.map(k => itemHtml(items[k].i)).join('');
    $('#pageInput').value = pageIndex + 1;
    $('#pageTotal').textContent = pages.length;
    const words = page.reduce((n, k) => n + (doc.blocks[items[k].i].text.match(/[A-Za-z][A-Za-z'-]*/g) || []).length, 0);
    $('#pageWords').textContent = words + ' words';
    markTarget(currentBlock);
    lastHit = null;
    inner.classList.remove('is-turn');
    void inner.offsetWidth;
    inner.classList.add('is-turn');
    setTimeout(() => inner.classList.remove('is-turn'), 400);
  }

  function markTarget(i) {
    if (i < 0) return;
    const el = $('#sheetInner').querySelector('.doc-block[data-i="' + i + '"]');
    if (el) el.classList.add('is-target');
  }

  function itemHtml(i) {
    const b = doc.blocks[i];
    const tr = translations[i];
    const cls = 'doc-block' + (b.type === 'h' ? '' : '');
    return '<div class="doc-item" data-item="' + i + '">' +
      '<p class="' + cls + '" data-type="' + b.type + '" data-i="' + i + '">' + escapeHtml(b.text) + '</p>' +
      (showZh && tr ? '<div class="doc-zh">' + escapeHtml(tr) + '</div>' : '') +
      '</div>';
  }

  /* ============================== 文件解析 ============================== */

  async function handleFile(file) {
    if (!file) return;
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const name = file.name.replace(/\.[^.]+$/, '');
    if (file.size > 40 * 1024 * 1024) { toast('文件超过 40MB，先拆分一下', true); return; }
    toast('正在解析 ' + file.name + '…');
    try {
      let blocks = [];
      let text = '';
      if (ext === 'txt') {
        text = await file.text();
        blocks = blocksFromText(text);
      } else if (ext === 'md' || ext === 'markdown') {
        text = await file.text();
        blocks = blocksFromHtml(marked.parse(text));
      } else if (ext === 'docx') {
        const buf = await file.arrayBuffer();
        const res = await mammoth.convertToHtml({ arrayBuffer: buf });
        blocks = blocksFromHtml(res.value);
      } else if (ext === 'pdf') {
        const buf = await file.arrayBuffer();
        blocks = await blocksFromPdf(buf);
      } else {
        toast('暂不支持 .' + ext + '，请用 docx / pdf / txt / md', true);
        return;
      }
      if (!blocks.length) { toast('这篇文档里没读到文字（可能是扫描版 PDF）', true); return; }
      const full = blocks.map(b => b.text).join('\n');
      const newDoc = {
        id: 'doc-' + Date.now().toString(36),
        title: name || file.name,
        kind: ext,
        blocks,
        text: full,
        chars: full.length,
        words: (full.match(/[A-Za-z][A-Za-z'-]*/g) || []).length,
        at: Date.now(),
      };
      await Docs.put(newDoc);
      docs = await Docs.list();
      renderRail();
      await openDoc(newDoc.id);
      toast('已打开《' + newDoc.title + '》，共 ' + blocks.length + ' 段');
    } catch (e) {
      toast('解析失败：' + (e.message || e), true);
    }
  }

  function blocksFromText(text) {
    return text.replace(/\r\n/g, '\n').split(/\n\s*\n/).map(t => t.trim()).filter(Boolean)
      .map(t => ({ type: 'p', text: t.replace(/\n/g, ' ') }));
  }

  function blocksFromHtml(html) {
    const root = document.createElement('div');
    root.innerHTML = html;
    root.querySelectorAll('script,style,iframe,object,embed').forEach(n => n.remove());
    const out = [];
    const push = (type, node) => {
      const text = (node.textContent || '').replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim();
      if (text) out.push({ type, text });
    };
    const walk = (node) => {
      Array.from(node.children).forEach(child => {
        const tag = child.tagName.toLowerCase();
        if (/^h[1-6]$/.test(tag)) push('h', child);
        else if (tag === 'p') push('p', child);
        else if (tag === 'li') push('li', child);
        else if (tag === 'blockquote') { if (child.querySelector('p')) walk(child); else push('quote', child); }
        else if (tag === 'pre') push('p', child);
        else if (tag === 'table') child.querySelectorAll('tr').forEach(tr => push('p', tr));
        else if (['div', 'section', 'article', 'ul', 'ol', 'main', 'header', 'figure', 'figcaption', 'body'].includes(tag)) walk(child);
        else push('p', child);
      });
    };
    walk(root);
    return out;
  }

  async function blocksFromPdf(buf) {
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
    const out = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      const raw = tc.items.filter(it => it.str && it.str.trim());
      if (!raw.length) continue;
      raw.sort((a, b) => (Math.round(b.transform[5]) - Math.round(a.transform[5])) || (a.transform[4] - b.transform[4]));
      const lines = [];
      let cur = null;
      for (const it of raw) {
        const y = Math.round(it.transform[5]);
        const h = it.height || Math.abs(it.transform[3]) || 12;
        if (cur && Math.abs(y - cur.y) <= 2) {
          cur.text += (cur.text.endsWith('-') ? '' : ' ') + it.str;
          cur.h = Math.max(cur.h, h);
        } else {
          if (cur) lines.push(cur);
          cur = { y, h, text: it.str };
        }
      }
      if (cur) lines.push(cur);

      let para = '', prevY = null, prevH = 12;
      const flush = () => { if (para) { out.push({ type: 'p', text: para.replace(/\s+/g, ' ').trim() }); para = ''; } };
      for (const ln of lines) {
        if (prevY !== null && (prevY - ln.y) > Math.max(ln.h, prevH) * 1.9) flush();
        para += (para ? (para.endsWith('-') ? '' : ' ') : '') + ln.text;
        prevY = ln.y; prevH = ln.h;
      }
      flush();
    }
    return out;
  }

  function loadSample() {
    const text = `Why Slow Reading Still Matters

Most people who say they are learning English read a great deal. They finish news stories, skim reports, and scroll through long posts every day. Yet their vocabulary hardly grows. The trouble is not the amount of reading. It is the speed.

When we read quickly, we do not meet a new word. We pass it. The eye catches the shape, the mind guesses a meaning from the sentence, and the story continues. Nothing is stored. A word learned this way disappears within a week.

Slow reading changes the work. It asks you to stop at the difficult sentence, look up the word, and write down what it means in that place. The same word often carries a different sense in a different paragraph, and only the slow reader notices the difference.

There is a second gain. A word met in a real article comes with a situation, a mood, a small piece of the world. The dictionary can offer a translation, but only the passage can offer a memory. When you meet the word again in an exam, the situation returns before the meaning does.

None of this means that every text must be studied. A learner needs both kinds of reading. Fast reading builds fluency and confidence; slow reading builds depth. The mistake is to do only the first one, and then wonder why the words refuse to stay.

Choose one short article a day. Read it once for the main idea. Then read it again with a pen. Mark three words that you almost understood. Look them up. Copy the sentence. Say it aloud. The whole exercise takes twelve minutes, and it will do more for your vocabulary than an hour of skimming.`;
    const blocks = blocksFromText(text);
    const d = {
      id: 'doc-sample',
      title: '慢读为什么仍然重要',
      kind: 'sample',
      blocks,
      text: text,
      chars: text.length,
      words: (text.match(/[A-Za-z][A-Za-z'-]*/g) || []).length,
      at: Date.now(),
    };
    Docs.put(d).then(async () => {
      docs = await Docs.list();
      renderRail();
      openDoc(d.id);
      toast('示例文章已载入，试试点一个单词');
    });
  }

  /* ============================== 文档切换 ============================== */

  async function openDoc(id) {
    let d = docs.find(x => x.id === id);
    if (!d) d = await Docs.get(id);
    if (!d) { toast('文档不见了', true); return; }
    doc = d;
    set('lx_last_doc', d.id);
    $('#sheet').style.display = '';
    $('#docName').textContent = d.title;
    $('#docName').title = d.title;
    $('#dropzone').hidden = true;
    pageIndex = 0;
    currentBlock = -1;
    trIndex = -1;
    trText = '';
    showZh = false;
    $('#toggleZh').hidden = true;
    $('#trSource').textContent = '先点左侧任意段落，或在正文里划选一句，这里会显示原文。';
    $('#trResult').textContent = '';
    $('#trSegs').innerHTML = '';
    $('#trBtn').disabled = true;
    $('#glossBtn').disabled = true;
    $('#trStatus').textContent = '';
    await loadTranslations();
    relayout(-1);
    renderRail();
    renderCollect();
    refreshStats();
  }

  function renderRail() {
    $('#railCount').textContent = docs.length;
    const box = $('#railList');
    if (!docs.length) {
      box.innerHTML = '<p class="empty-note" style="padding:6px 6px">还没有文档。点上方「打开文件」，或载入示例文章。</p>';
      return;
    }
    box.innerHTML = docs.map(d => {
      const dt = new Date(d.at);
      const md = (dt.getMonth() + 1) + '/' + dt.getDate();
      return `<div class="rail-item ${doc && doc.id === d.id ? 'is-active' : ''}" data-id="${d.id}">
        <span class="t">${escapeHtml(d.title)}</span>
        <span class="m">${md} · ${d.words || 0} 词</span>
        <button class="del" data-del="${d.id}" title="删除">✕</button>
      </div>`;
    }).join('');
  }

  /* ============================== 划词 ============================== */

  function wordAtPoint(x, y) {
    let range = null;
    if (document.caretRangeFromPoint) range = document.caretRangeFromPoint(x, y);
    else if (document.caretPositionFromPoint) {
      const pos = document.caretPositionFromPoint(x, y);
      if (pos) { range = document.createRange(); range.setStart(pos.offsetNode, pos.offset); }
    }
    if (!range || !range.startContainer || range.startContainer.nodeType !== 3) return null;
    const node = range.startContainer;
    const text = node.nodeValue || '';
    const off = range.startOffset;
    const re = /[A-Za-z][A-Za-z'’-]*/g;
    let m;
    while ((m = re.exec(text))) {
      if (off >= m.index && off <= m.index + m[0].length) {
        return { node, start: m.index, end: m.index + m[0].length, word: m[0] };
      }
      if (m.index > off) break;
    }
    return null;
  }

  function highlightHit(hit) {
    clearHit();
    try {
      const r = document.createRange();
      r.setStart(hit.node, hit.start);
      r.setEnd(hit.node, hit.end);
      const span = document.createElement('span');
      span.className = 'hl-mark';
      r.surroundContents(span);
      lastHit = span;
    } catch (e) { /* 跨节点时不标 */ }
  }

  function clearHit() {
    if (lastHit && lastHit.parentNode) {
      const parent = lastHit.parentNode;
      parent.replaceChild(document.createTextNode(lastHit.textContent), lastHit);
      parent.normalize();
      lastHit = null;
    }
  }

  function sentenceAround(text, word) {
    const lower = text.toLowerCase();
    const idx = lower.indexOf(word.toLowerCase());
    if (idx < 0) return text.slice(0, 200);
    const before = text.slice(0, idx);
    const start = Math.max(before.lastIndexOf('. '), before.lastIndexOf('! '), before.lastIndexOf('? '), before.lastIndexOf('\n')) + 1;
    const after = text.slice(idx);
    const m = after.match(/[.!?]/);
    const end = m ? idx + m.index + 1 : text.length;
    return text.slice(start, end).trim();
  }

  function showWord(rawWord, blockIndex) {
    const panel = $('#panelWord');
    const block = doc.blocks[blockIndex];
    const sentence = block ? sentenceAround(block.text, rawWord) : '';
    const hit = dictReady ? Dict.lookup(rawWord) : null;
    const word = hit ? hit.base : Dict.normalize(rawWord);

    if (!hit) {
      panel.innerHTML = `<div class="word-detail">
        <div class="wd-word">${escapeHtml(rawWord)}</div>
        <p class="sb-empty" style="padding:14px 0">正在联网查词…</p>
        ${sentence ? `<div class="wd-src">${escapeHtml(sentence)}</div>` : ''}
      </div>`;
      switchTab('word');
      fetch('/english-api/dict?w=' + encodeURIComponent(rawWord)).then(r => r.json()).then(data => {
        if (!data.ok || !data.entry) {
          panel.innerHTML = `<div class="word-detail">
            <div class="wd-word">${escapeHtml(rawWord)}</div>
            <p class="sb-empty" style="padding:14px 0">离线词典和在线词典都没有收录这个词。可以把它收进生词本，或直接用 AI 翻译这句话。</p>
            <div class="wd-actions">
              <button class="btn btn-sm" data-act="collect" data-word="${escapeHtml(word)}">收进生词本</button>
              <button class="btn btn-sm btn-ghost" data-act="trsentence">翻译这句</button>
            </div>
            ${sentence ? `<div class="wd-src">${escapeHtml(sentence)}</div>` : ''}
          </div>`;
          bindWordActions(panel, rawWord, blockIndex, sentence, null);
          return;
        }
        const e = data.entry;
        const collected = Collect.has(e.w);
        panel.innerHTML = `<div class="word-detail">
          <div class="wd-word">${escapeHtml(e.w)} <span style="font-size:11px;color:var(--muted)">在线查词</span></div>
          <div class="wd-line">
            ${e.p ? '/' + escapeHtml(e.p) + '/' : ''}
            <button class="icon-btn" data-act="speak" data-word="${escapeHtml(e.w)}" title="朗读">♪</button>
          </div>
          <div class="wd-block"><h4>中文释义</h4><div class="wd-zh">${escapeHtml(e.t || '—')}</div></div>
          ${e.en ? `<div class="wd-block"><h4>英文释义</h4><div class="wd-en">${escapeHtml(e.en)}</div></div>` : ''}
          ${sentence ? `<div class="wd-src">${escapeHtml(sentence)}</div>` : ''}
          <div class="wd-actions">
            <button class="btn btn-sm ${collected ? '' : 'btn-primary'}" data-act="collect" data-word="${escapeHtml(e.w)}">${collected ? '已在生词本' : '收藏到生词本'}</button>
            <button class="btn btn-sm btn-ghost" data-act="trsentence">翻译这句</button>
          </div>
        </div>`;
        bindWordActions(panel, e.w, blockIndex, sentence, { w: e.w, p: e.p, t: e.t });
      }).catch(() => {
        panel.innerHTML = `<div class="word-detail">
          <div class="wd-word">${escapeHtml(rawWord)}</div>
          <p class="sb-empty" style="padding:14px 0">联网查词失败，请检查本地服务。</p>
          <div class="wd-actions">
            <button class="btn btn-sm" data-act="collect" data-word="${escapeHtml(word)}">收进生词本</button>
            <button class="btn btn-sm btn-ghost" data-act="trsentence">翻译这句</button>
          </div>
        </div>`;
        bindWordActions(panel, rawWord, blockIndex, sentence, null);
      });
      return;
    }

    const e = hit.entry;
    const pos = Dict.parsePos(e);
    const forms = Dict.forms(e);
    let count = 0;
    if (doc && doc.blocks) {
      const wRe = new RegExp('\\b' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'gi');
      for (const b of doc.blocks) {
        const m = (b.text || '').match(wRe);
        if (m) count += m.length;
      }
    }
    const collected = Collect.has(word);
    panel.innerHTML = `<div class="word-detail">
      <div class="wd-word">${escapeHtml(hit.exact ? word : rawWord)} ${hit.exact ? '' : '<span style="font-size:14px;color:var(--muted);font-family:var(--font-ui)">→ ' + escapeHtml(word) + '</span>'}</div>
      <div class="wd-line">
        ${e.p ? '/' + escapeHtml(e.p) + '/' : '<span style="color:var(--muted)">无音标</span>'}
        <button class="icon-btn" data-act="speak" data-word="${escapeHtml(word)}" title="朗读">♪</button>
        <span style="margin-left:auto;font-size:11px">全文出现 ${count} 次</span>
      </div>
      ${pos.length ? `<div class="wd-block"><div class="wd-forms">${pos.map(p => `<span class="chip">${escapeHtml(p)}.</span>`).join('')}</div></div>` : ''}
      <div class="wd-block"><h4>中文释义</h4><div class="wd-zh">${escapeHtml(e.t || '—')}</div></div>
      ${e.d ? `<div class="wd-block"><h4>英文释义</h4><div class="wd-en">${escapeHtml(e.d)}</div></div>` : ''}
      ${forms.length ? `<div class="wd-block"><h4>词形变化</h4><div class="wd-forms">${forms.map(f => `<span class="chip">${escapeHtml(f)}</span>`).join('')}</div></div>` : ''}
      ${sentence ? `<div class="wd-src">${escapeHtml(sentence).replace(new RegExp('\\b' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'ig'), m => '<mark>' + m + '</mark>')}</div>` : ''}
      <div class="wd-actions">
        <button class="btn btn-sm ${collected ? '' : 'btn-primary'}" data-act="collect" data-word="${escapeHtml(word)}">${collected ? '已在生词本' : '收藏到生词本'}</button>
        <button class="btn btn-sm btn-ghost" data-act="trsentence">翻译这句</button>
      </div>
    </div>`;
    bindWordActions(panel, word, blockIndex, sentence, e);
    switchTab('word');
  }

  function bindWordActions(panel, word, blockIndex, sentence, entry) {
    panel.querySelectorAll('[data-act]').forEach(btn => {
      btn.onclick = () => {
        const act = btn.dataset.act;
        if (act === 'speak') { speak(word); return; }
        if (act === 'collect') {
          if (Collect.has(word)) { toast('这个词已经在生词本里'); return; }
          const ok = Collect.add(word, entry || { w: word, t: '', p: '' }, sentence, doc ? doc.title : '');
          if (ok) { toast('「' + word + '」已收进生词本'); renderCollect(); refreshStats(); showWord(word, blockIndex); }
          return;
        }
        if (act === 'trsentence') {
          if (!sentence) { toast('这一段里没找到合适的句子'); return; }
          setTransTarget(blockIndex, sentence);
          switchTab('trans');
        }
      };
    });
  }

  /* ============================== 翻译面板 ============================== */

  function engineKey() {
    const s = Settings.get();
    return s.engine + '|' + (s.engine === 'llm' ? (s.llm.model || '') : 'mymemory');
  }

  function cacheKey(i) { return 'tr|' + doc.id + '|' + i + '|' + engineKey(); }

  async function loadTranslations() {
    translations = {};
    if (!doc) return;
    const results = await Promise.all(doc.blocks.map((b, i) =>
      Docs.transGet(cacheKey(i)).then(v => v ? [i, v.v] : null).catch(() => null)
    ));
    results.forEach(r => { if (r) translations[r[0]] = r[1]; });
    $('#toggleZh').hidden = Object.keys(translations).length === 0;
  }

  function updateEngineLabel() {
    $('#engineLabel').textContent = Settings.engineLabel();
  }

  function openPaste() {
    $('#dropzone').hidden = false;
    $('#pasteArea').classList.add('is-open');
    $('#pasteText').focus();
  }

  function setTransTarget(i, text) {
    trIndex = i;
    trText = text;
    $('#trSource').textContent = text;
    $('#trBtn').disabled = false;
    $('#glossBtn').disabled = false;
    const isWholeBlock = doc && i >= 0 && doc.blocks[i] && text === doc.blocks[i].text;
    const cached = isWholeBlock ? translations[i] : '';
    $('#trResult').textContent = cached || '';
    $('#trSegs').innerHTML = '';
    $('#trStatus').textContent = cached ? '已使用本地缓存的译文。' : '';
    if (i >= 0) {
      currentBlock = i;
      markTarget(i);
    }
  }

  async function translateCurrent() {
    if (trIndex < 0 || !trText) return;
    const btn = $('#trBtn');
    btn.disabled = true;
    $('#trStatus').textContent = '正在翻译…';
    $('#trResult').textContent = '';
    $('#trSegs').innerHTML = '';
    try {
      const res = await Translate.run(trText);
      translations[trIndex] = res.text;
      await Docs.transPut(cacheKey(trIndex), res.text).catch(() => {});
      $('#trResult').textContent = res.text;
      if (res.segments && res.segments.length) {
        $('#trSegs').innerHTML = res.segments.map(s => `<div class="tr-sent"><div class="en">${escapeHtml(s.src)}</div><div class="zh">${escapeHtml(s.dst)}</div></div>`).join('');
        $('#trResult').textContent = '';
      }
      $('#trStatus').textContent = '译自 ' + res.engine;
      $('#toggleZh').hidden = false;
    } catch (e) {
      $('#trStatus').textContent = '翻译失败：' + e.message;
      toast('翻译失败：' + e.message, true);
    } finally {
      btn.disabled = false;
    }
  }

  function glossCurrent() {
    const rows = Translate.gloss(trText || '');
    if (!rows.length) { $('#trStatus').textContent = '这段里没有能在离线词典查到的词。'; return; }
    $('#trResult').innerHTML = rows.map(r => `<div class="tr-sent"><div class="en">${escapeHtml(r.w)}${r.base !== r.w.toLowerCase() ? ' → ' + escapeHtml(r.base) : ''}</div><div class="zh">${escapeHtml(r.t)}</div></div>`).join('');
    $('#trSegs').innerHTML = '';
    $('#trStatus').textContent = '离线词典逐词释义（不是完整翻译，只作参考）。';
  }

  async function translateAll() {
    if (!doc) { toast('先打开一篇文档'); return; }
    const btn = $('#translateAll');
    if (translating) { cancelTranslate = true; btn.textContent = '正在停止…'; return; }
    translating = true;
    cancelTranslate = false;
    btn.textContent = '停止翻译';
    $('#trProgress').hidden = false;
    switchTab('trans');
    const total = doc.blocks.length;
    let done = 0, ok = 0;
    for (let i = 0; i < total; i++) {
      if (cancelTranslate) break;
      if (translations[i]) { done += 1; continue; }
      try {
        const res = await Translate.run(doc.blocks[i].text);
        translations[i] = res.text;
        Docs.transPut(cacheKey(i), res.text).catch(() => {});
        ok += 1;
      } catch (e) {
        toast('第 ' + (i + 1) + ' 段没译成：' + e.message, true);
        if (/限流/.test(e.message)) break;
      }
      done += 1;
      $('#trProgress').querySelector('i').style.width = Math.round((i + 1) / total * 100) + '%';
      $('#trStatus').textContent = '已翻译 ' + (i + 1) + ' / ' + total + ' 段';
    }
    translating = false;
    btn.textContent = '全文翻译';
    $('#trProgress').hidden = true;
    if (Object.keys(translations).length) {
      $('#toggleZh').hidden = false;
      toast(cancelTranslate ? '已停止，已译部分可以看' : '全文翻译完成，点「看译文」切到双语');
    }
    $('#trStatus').textContent = '';
    refreshStats();
  }

  /* ============================== 生词本 ============================== */

  function renderCollect() {
    const list = Collect.list();
    $('#sbCollectCount').textContent = list.length;
    const box = $('#collectBox');
    if (!list.length) {
      box.innerHTML = '<div class="sb-empty">还没有收藏。<br>在释义卡里按「收藏到生词本」，词和原句会一起存下来，再回到「背单词」按复习节奏过一遍。</div>';
      return;
    }
    box.innerHTML = '<div class="sb-empty" style="padding:4px 0 10px">共 ' + list.length + ' 个，最近收藏的在最前面。</div>' +
      list.map(c => `<div class="collect-item">
        <div>
          <div class="cw">${escapeHtml(c.w)}</div>
          <div style="font-family:var(--font-mono);font-size:10.5px;color:var(--muted)">${c.p ? '/' + escapeHtml(c.p) + '/' : ''}</div>
        </div>
        <div class="cm">${escapeHtml(c.t || '')}${c.src ? '<div style="color:var(--muted);margin-top:3px">· ' + escapeHtml(c.src) + '</div>' : ''}</div>
        <button class="icon-btn" data-del-word="${escapeHtml(c.w)}" title="移除">✕</button>
      </div>`).join('') +
      '<a class="btn btn-sm" href="words.html" style="margin-top:14px">去背单词</a>';
  }

  /* ============================== 事件 ============================== */

  function switchTab(name) {
    $all('.sb-tab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.tab === name)));
    $all('.sb-panel').forEach(p => p.classList.toggle('is-active', p.id === 'panel' + name[0].toUpperCase() + name.slice(1)));
  }

  function bindEvents() {
    $('#openFile').onclick = () => $('#fileInput').click();
    $('#dzPick').onclick = () => $('#fileInput').click();
    $('#railAdd').onclick = () => $('#fileInput').click();
    $('#fileInput').addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length) handleFile(files[0]);
      e.target.value = '';
    });

    ['#sheetInner', '#dropzone'].forEach(sel => {
      const el = $(sel);
      el.addEventListener('dragover', (e) => { e.preventDefault(); $('#dropzone').classList.add('is-over'); });
      el.addEventListener('dragleave', () => $('#dropzone').classList.remove('is-over'));
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        $('#dropzone').classList.remove('is-over');
        const f = e.dataTransfer.files[0];
        if (f) handleFile(f);
      });
    });

    $('#pasteToggle').onclick = openPaste;
    $('#dzPaste').onclick = openPaste;
    $('#pasteCancel').onclick = () => {
      $('#pasteArea').classList.remove('is-open');
      if (doc) $('#dropzone').hidden = true;
    };
    $('#pasteConfirm').onclick = () => {
      const text = $('#pasteText').value.trim();
      if (!text) { toast('还没粘贴内容'); return; }
      const blocks = blocksFromText(text);
      const d = {
        id: 'doc-' + Date.now().toString(36),
        title: '粘贴的文本 · ' + new Date().toLocaleDateString('zh-CN'),
        kind: 'txt', blocks, text, chars: text.length,
        words: (text.match(/[A-Za-z][A-Za-z'-]*/g) || []).length, at: Date.now(),
      };
      Docs.put(d).then(async () => {
        docs = await Docs.list(); renderRail(); openDoc(d.id); toast('已载入粘贴内容');
      });
    };
    $('#dzSample').onclick = loadSample;

    $('#railList').addEventListener('click', (e) => {
      const del = e.target.closest('[data-del]');
      if (del) {
        e.stopPropagation();
        const id = del.dataset.del;
        if (!confirm('删除这篇文档？译文缓存也会一并清掉。')) return;
        Docs.del(id).then(async () => {
          docs = await Docs.list();
          if (doc && doc.id === id) {
            doc = null;
            $('#dropzone').hidden = false;
            $('#sheet').style.display = 'none';
            $('#sheetInner').innerHTML = '';
            $('#pageFoot').hidden = true;
            $('#docName').textContent = '未打开文档';
            set('lx_last_doc', '');
          }
          renderRail();
          toast('文档已删除');
        });
        return;
      }
      const item = e.target.closest('[data-id]');
      if (item) openDoc(item.dataset.id);
    });

    // 正文点击：划词 + 选中段落
    $('#sheetInner').addEventListener('click', (e) => {
      if (!doc) return;
      const zh = e.target.closest('.doc-zh');
      if (zh) {
        const item = zh.closest('.doc-item');
        const i = Number(item.dataset.item);
        setTransTarget(i, doc.blocks[i].text);
        return;
      }
      const blockEl = e.target.closest('.doc-block');
      if (!blockEl) return;
      const i = Number(blockEl.dataset.i);
      $('#sheetInner').querySelectorAll('.doc-block.is-target').forEach(x => x.classList.remove('is-target'));
      blockEl.classList.add('is-target');
      currentBlock = i;
      setTransTarget(i, doc.blocks[i].text);

      const hit = wordAtPoint(e.clientX, e.clientY);
      if (hit && /[A-Za-z]/.test(hit.word)) {
        clearHit();
        highlightHit(hit);
        showWord(hit.word, i);
      }
    });

    // 划选一段 → 直接作为翻译对象
    $('#sheetInner').addEventListener('mouseup', () => {
      const sel = window.getSelection();
      const text = (sel && sel.toString() || '').trim();
      if (text && text.length > 12 && /[A-Za-z]/.test(text) && text.split(/\s+/).length > 3) {
        setTransTarget(currentBlock, text.replace(/\s+/g, ' '));
        switchTab('trans');
      }
    });

    // 页面切换
    $('#prevPage').onclick = () => { if (pageIndex > 0) { pageIndex -= 1; currentBlock = -1; renderPage(); } };
    $('#nextPage').onclick = () => { if (pageIndex < pages.length - 1) { pageIndex += 1; currentBlock = -1; renderPage(); } };
    $('#pageInput').addEventListener('change', (e) => {
      const n = Math.max(1, Math.min(pages.length, Number(e.target.value) || 1)) - 1;
      pageIndex = n; renderPage();
    });

    // 排版
    const setView = (patch) => { Settings.save(patch); applyView(); relayout(); };
    $('#fsDown').onclick = () => setView({ readSize: Math.max(13, Settings.get().readSize - 1) });
    $('#fsUp').onclick = () => setView({ readSize: Math.min(30, Settings.get().readSize + 1) });
    $('#fontSel').onchange = (e) => setView({ readFont: e.target.value });
    $('#lhSel').onchange = (e) => setView({ readLh: Number(e.target.value) });
    $('#widthSel').onchange = (e) => setView({ readWidth: Number(e.target.value) });
    $('#themeBtn').onclick = () => {
      const cur = get('lx_theme', 'paper');
      const next = cur === 'night' ? 'paper' : 'night';
      setTheme(next);
      $('#themeBtn').textContent = next === 'night' ? '夜间' : '纸面';
      relayout();
    };

    $('#layoutMode').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-mode]');
      if (!b) return;
      layout = b.dataset.mode;
      set('lx_layout', layout);
      applyView();
      pageIndex = 0;
      relayout();
    });

    // 侧栏
    $all('.sb-tab').forEach(t => t.onclick = () => switchTab(t.dataset.tab));
    $('#cfgBtn').onclick = () => LX.openSettings();
    $('#settingsBtn').onclick = () => LX.openSettings();
    document.addEventListener('lx:settings', () => { updateEngineLabel(); loadTranslations().then(() => relayout()); });
    $('#trBtn').onclick = translateCurrent;
    $('#glossBtn').onclick = glossCurrent;
    $('#translateAll').onclick = translateAll;

    function currentReadText() {
      if (!doc) return '';
      if (layout === 'page') {
        const pg = pages[pageIndex] || [];
        return pg.map(k => doc.blocks[items[k].i] && doc.blocks[items[k].i].text).filter(Boolean).join('\n');
      }
      const inner = $('#sheetInner');
      const all = Array.from(inner.querySelectorAll('.doc-block[data-i]'));
      let best = null, bestY = 1e18;
      const mid = inner.scrollTop + inner.clientHeight / 2;
      all.forEach(el => {
        const y = Math.abs(inner.scrollTop + el.offsetTop - mid);
        if (y < bestY) { bestY = y; best = el; }
      });
      const i = best ? Number(best.dataset.i) : currentBlock;
      return i >= 0 && doc.blocks[i] ? doc.blocks[i].text || '' : '';
    }
    $('#readPage').onclick = () => {
      const t = currentReadText();
      if (!t) return;
      LX.speakLong(t);
      toast('开始朗读');
    };
    $('#readAll').onclick = () => {
      if (!doc) return;
      LX.speakLong(doc.blocks.map(b => b.text).filter(Boolean).join('\n'));
      toast('开始朗读全文');
    };
    $('#stopRead').onclick = () => { LX.stopSpeak(); toast('已停止朗读'); };
    $('#toggleZh').onclick = () => {
      showZh = !showZh;
      $('#toggleZh').textContent = showZh ? '隐藏译文' : '看译文';
      relayout();
    };

    $('#collectBox').addEventListener('click', (e) => {
      const del = e.target.closest('[data-del-word]');
      if (!del) return;
      Collect.remove(del.dataset.delWord);
      renderCollect();
      refreshStats();
      toast('已移出生词本');
    });

    document.addEventListener('keydown', (e) => {
      if (e.target.matches('input, textarea, select')) return;
      if (layout !== 'page' || !pages.length) return;
      if (e.key === 'ArrowRight' && pageIndex < pages.length - 1) { pageIndex += 1; renderPage(); }
      if (e.key === 'ArrowLeft' && pageIndex > 0) { pageIndex -= 1; renderPage(); }
    });

    /* 分页模式下，滚轮在正文框上滚动 = 翻页 */
    let lastWheel = 0;
    $('#sheetInner').addEventListener('wheel', (e) => {
      if (layout !== 'page' || !pages.length) return;
      if (Math.abs(e.deltaY) < 16) return;
      e.preventDefault();
      const now = Date.now();
      if (now - lastWheel < 420) return;
      lastWheel = now;
      if (e.deltaY > 0 && pageIndex < pages.length - 1) { pageIndex += 1; currentBlock = -1; renderPage(); }
      else if (e.deltaY < 0 && pageIndex > 0) { pageIndex -= 1; currentBlock = -1; renderPage(); }
    }, { passive: false });

    /* 连续模式：在正文框附近任意位置滚轮 = 滚文章；正文内部保持原生滚动 */
    $('#stage').addEventListener('wheel', (e) => {
      if (layout !== 'flow') return;
      if (e.target.closest('#sheetInner')) return;
      const inner = $('#sheetInner');
      if (inner.scrollHeight <= inner.clientHeight + 4) return;
      e.preventDefault();
      inner.scrollTop += e.deltaY;
    }, { passive: false });

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => relayout(), 220);
    });
  }

  init();
})();

