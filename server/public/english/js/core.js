/* 公共能力：本地存储、间隔复习、词典、文档库、翻译客户端、朗读、弹层 */
(function () {
  'use strict';

  const DAY = 86400000;
  const MIN = 60000;
  const MASTER_BOX = 4; // 达到 4 档视为"已掌握"

  /* ------------------------------ 基础工具 ------------------------------ */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }

  function set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 空间不足时静默 */ }
  }

  function dayKey(d) {
    const x = d ? new Date(d) : new Date();
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  function toast(msg, bad) {
    let host = $('.toast-host');
    if (!host) {
      host = document.createElement('div');
      host.className = 'toast-host';
      document.body.appendChild(host);
    }
    const el = document.createElement('div');
    el.className = 'toast' + (bad ? ' is-bad' : '');
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; }, 2100);
    setTimeout(() => el.remove(), 2450);
  }

  /* ------------------------------ 设置 ------------------------------ */

  const DEFAULT_SETTINGS = {
    engine: 'mymemory',
    llm: { baseUrl: '', model: '', apiKey: '' },
    readSize: 17,
    readFont: 'serif',
    readLh: 1.85,
    readWidth: 760,
    dailyNew: 20,
    autoSpeak: false,
    accent: 'us',
  };

  const Settings = {
    get() {
      const s = get('lx_settings', {});
      return Object.assign({}, DEFAULT_SETTINGS, s, { llm: Object.assign({}, DEFAULT_SETTINGS.llm, s.llm || {}) });
    },
    save(patch) {
      const next = Object.assign(this.get(), patch);
      set('lx_settings', next);
      return next;
    },
    engineLabel() {
      const s = this.get();
      if (s.engine === 'llm') return s.llm.model ? '大模型 · ' + s.llm.model : '大模型（未配置）';
      return '免费机器翻译 · MyMemory';
    },
  };

  /* ------------------------------ 间隔复习 ------------------------------ */

  // 档位对应的下次复习间隔
  const INTERVAL = [10 * MIN, 8 * 60 * MIN, 1 * DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY];

  const SRS = {
    load() {
      const st = get('lx_srs', null) || { words: {}, day: { key: '', newDone: 0, reviewDone: 0 }, streak: { days: 0, last: '' } };
      if (!st.day || st.day.key !== dayKey()) st.day = { key: dayKey(), newDone: 0, reviewDone: 0 };
      return st;
    },
    save(st) { set('lx_srs', st); },

    get(word) { return this.load().words[word] || null; },

    rate(word, level) {
      const st = this.load();
      const now = Date.now();
      const rec = st.words[word] || { b: 0, due: now, n: 0, ok: 0, bad: 0 };
      rec.n += 1;
      if (level === 0) {
        rec.b = 0;
        rec.bad += 1;
        rec.due = now + INTERVAL[0];
      } else {
        rec.ok += 1;
        if (level === 1) {
          rec.b = Math.max(1, rec.b);
          rec.due = now + (rec.b <= 1 ? INTERVAL[1] : INTERVAL[2]);
        } else {
          rec.b = Math.min(6, rec.b + (level === 3 ? 2 : 1));
          rec.due = now + INTERVAL[rec.b];
        }
      }
      rec.last = now;
      st.words[word] = rec;
      this.save(st);
      return rec;
    },

    dueList() {
      const st = this.load();
      const now = Date.now();
      return Object.keys(st.words)
        .filter(w => st.words[w].due <= now)
        .sort((a, b) => st.words[a].due - st.words[b].due);
    },

    stats() {
      const st = this.load();
      const keys = Object.keys(st.words);
      const mastered = keys.filter(w => st.words[w].b >= MASTER_BOX).length;
      const learning = keys.length;
      const due = this.dueList().length;
      return {
        learning, mastered, due,
        newDone: st.day.newDone,
        reviewDone: st.day.reviewDone,
        streak: st.streak.days,
        total: keys.length,
      };
    },

    /** 每次学习动作后调用：累计当日数量与连续天数 */
    touch(kind) {
      const st = this.load();
      if (kind === 'new') st.day.newDone += 1; else st.day.reviewDone += 1;
      const today = dayKey();
      const last = st.streak.last;
      if (last !== today) {
        const diff = last ? Math.round((new Date(today) - new Date(last)) / DAY) : 99;
        st.streak.days = diff === 1 ? st.streak.days + 1 : 1;
        st.streak.last = today;
      } else if (!st.streak.days) {
        st.streak.days = 1;
      }
      this.save(st);
    },

    /** 把已在词库中的词标记为"已掌握" */
    markMastered(word) {
      const st = this.load();
      const rec = st.words[word] || { n: 0, ok: 0, bad: 0 };
      rec.b = 6;
      rec.due = Date.now() + INTERVAL[6];
      rec.last = Date.now();
      st.words[word] = rec;
      this.save(st);
    },

    reset() { set('lx_srs', { words: {}, day: { key: dayKey(), newDone: 0, reviewDone: 0 }, streak: { days: 0, last: '' } }); },
  };

  /* ------------------------------ 收藏 / 生词本 ------------------------------ */

  const Collect = {
    list() { return get('lx_collect', []); },
    save(list) { set('lx_collect', list); },
    has(word) { return this.list().some(x => x.w === word); },
    add(word, dictEntry, ctx, src) {
      const list = this.list();
      if (list.some(x => x.w === word)) { toast('「' + word + '」已在生词本里'); return false; }
      list.unshift({
        w: word,
        t: dictEntry ? dictEntry.t : '',
        p: dictEntry ? (dictEntry.p || '') : '',
        ctx: ctx || '',
        src: src || '',
        at: Date.now(),
      });
      this.save(list);
      return true;
    },
    remove(word) {
      this.save(this.list().filter(x => x.w !== word));
    },
  };

  /* ------------------------------ 词典 ------------------------------ */

  const Dict = {
    _map: null,
    _lemma: null,
    _loading: null,

    async load() {
      if (this._map) return this._map;
      if (this._loading) return this._loading;
      this._loading = (async () => {
        const [dict, lemma] = await Promise.all([
          fetch('data/dict.json').then(r => r.json()),
          fetch('data/lemma.json').then(r => r.json()).catch(() => ({})),
        ]);
        this._map = new Map(dict.map(e => [e.w, e]));
        this._lemma = lemma || {};
        return this._map;
      })();
      return this._loading;
    },

    normalize(raw) {
      return String(raw || '').toLowerCase().replace(/^[^a-z]+|[^a-z']+$/g, '').replace(/’/g, "'");
    },

    /** 查词：原形 → 词形还原表 → 常见后缀规则 */
    lookup(raw) {
      if (!this._map) return null;
      const word = this.normalize(raw);
      if (!word) return null;
      if (this._map.has(word)) return { entry: this._map.get(word), base: word, exact: true };

      const lemma = (this._lemma && (this._lemma[word] || this._lemma[word.replace(/'s$/, '')])) || null;
      if (lemma && this._map.has(lemma)) return { entry: this._map.get(lemma), base: lemma, exact: false };

      const rules = [
        [/'s$/, ''],
        [/ies$/, 'y'],
        [/ves$/, 'f'],
        [/es$/, ''],
        [/s$/, ''],
        [/ied$/, 'y'],
        [/ed$/, ''],
        [/ed$/, 'e'],
        [/ing$/, ''],
        [/ing$/, 'e'],
        [/er$/, ''],
        [/est$/, ''],
      ];
      for (const [re, rep] of rules) {
        if (re.test(word)) {
          const cand = word.replace(re, rep);
          if (cand.length > 1 && this._map.has(cand)) return { entry: this._map.get(cand), base: cand, exact: false };
          // 双写辅音：running -> run
          const dbl = cand.replace(/([b-df-hj-np-tv-z])\1$/, '$1');
          if (dbl !== cand && this._map.has(dbl)) return { entry: this._map.get(dbl), base: dbl, exact: false };
        }
      }
      return null;
    },

    /** 取出最短的中文义项，给游戏和列表用 */
    shortMeaning(entry, max) {
      if (!entry || !entry.t) return '';
      const first = String(entry.t).split('\n')[0];
      const body = first.replace(/^\s*(?:[a-z]{1,5}\.\s*)+/i, '')
        .replace(/[，,、]\s*/g, '、')
        .replace(/、+/g, '、')
        .replace(/^、|、$/g, '')
        .trim();
      const parts = body.split(/[；;]/)[0].split('、').slice(0, 2).join('、');
      const out = parts || body;
      const limit = max || 26;
      return out.length > limit ? out.slice(0, limit) + '…' : out;
    },

    parsePos(entry) {
      if (!entry || !entry.t) return [];
      const m = entry.t.match(/^([a-z]{1,5}\.)+/);
      return m ? m[0].match(/[a-z]{1,5}\./g).map(x => x.replace('.', '')) : [];
    },

    forms(entry) {
      if (!entry || !entry.x) return [];
      const label = { p: '过去式', d: '过去分词', i: '现在分词', '3': '三单', s: '复数', r: '比较级', t: '最高级', 0: '原形', 1: '变体' };
      const seen = new Set();
      return entry.x.split('/').filter(Boolean).map(pair => {
        const [k, v] = pair.split(':');
        if (!v || v.length < 2 || v === entry.w) return '';
        const text = (label[k] || k) + ' ' + v;
        if (seen.has(text)) return '';
        seen.add(text);
        return text;
      }).filter(Boolean);
    },
  };

  /* ------------------------------ 文档库（IndexedDB） ------------------------------ */

  const Docs = {
    _db: null,

    open() {
      if (this._db) return Promise.resolve(this._db);
      return new Promise((resolve, reject) => {
        const req = indexedDB.open('lexicon', 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('docs')) db.createObjectStore('docs', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('trans')) db.createObjectStore('trans', { keyPath: 'k' });
        };
        req.onsuccess = () => { this._db = req.result; resolve(this._db); };
        req.onerror = () => reject(req.error);
      });
    },

    async _tx(store, mode, fn) {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const os = tx.objectStore(store);
        const req = fn(os);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    },

    list() { return this._tx('docs', 'readonly', os => os.getAll()).then(list => (list || []).sort((a, b) => b.at - a.at)); },
    get(id) { return this._tx('docs', 'readonly', os => os.get(id)); },
    put(doc) { return this._tx('docs', 'readwrite', os => os.put(doc)); },
    del(id) { return this._tx('docs', 'readwrite', os => os.delete(id)); },

    transGet(key) { return this._tx('trans', 'readonly', os => os.get(key)); },
    transPut(key, value) { return this._tx('trans', 'readwrite', os => os.put({ k: key, v: value })); },
  };

  /* ------------------------------ 翻译 ------------------------------ */

  const Translate = {
    async run(text) {
      const s = Settings.get();
      const res = await fetch('/english-api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, engine: s.engine, llm: s.llm }),
      });
      if (!res.ok) {
        const msg = await res.text().catch(() => '');
        throw new Error('本地服务返回 ' + res.status + (msg ? '：' + msg.slice(0, 80) : ''));
      }
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || '翻译失败');
      return data;
    },

    /** 逐词注释：AI 不可用时的兜底，不做伪翻译 */
    gloss(text) {
      const tokens = text.match(/[A-Za-z][A-Za-z'-]*/g) || [];
      const uniq = Array.from(new Set(tokens.map(t => t.toLowerCase()))).slice(0, 40);
      const rows = [];
      uniq.forEach(t => {
        const hit = Dict.lookup(t);
        if (hit) rows.push({ w: t, base: hit.base, t: Dict.shortMeaning(hit.entry, 20) });
      });
      return rows;
    },
  };

  /* ------------------------------ 朗读 ------------------------------ */

  let voice = null;
  function pickVoice() {
    if (!window.speechSynthesis) return null;
    const voices = speechSynthesis.getVoices();
    return voices.find(v => /en[-_]US/i.test(v.lang) && /female|zira|samantha|natural/i.test(v.name))
      || voices.find(v => /en[-_]US/i.test(v.lang))
      || voices.find(v => /^en/i.test(v.lang))
      || null;
  }

  let ttsAudio = null;
  function fallbackTTS(text) {
    if (!window.speechSynthesis) { toast('当前浏览器没有可用的英语发音'); return; }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      voice = voice || pickVoice();
      if (voice) u.voice = voice;
      u.lang = 'en-US';
      u.rate = 0.92;
      speechSynthesis.speak(u);
    } catch (e) { /* 忽略 */ }
  }

  function youdaoUrl(word, accent) {
    const type = accent === 'uk' ? 2 : 1;
    return 'https://dict.youdao.com/dictvoice?audio=' +
      encodeURIComponent(word.split(/\s+/).join(' ')) + '&type=' + type;
  }

  function speak(text) {
    const word = (text || '').toString().trim();
    if (!word) return;
    const accent = Settings.get().accent === 'uk' ? 'uk' : 'us';
    /* 优先用网易有道词典真人发音 mp3（免费、免 key、国内直连），
       失败再回退到浏览器内置 TTS，避免中文系统没装英语语音包时静默无声 */
    try {
      if (ttsAudio) { try { ttsAudio.pause(); } catch (e) {} ttsAudio = null; }
      if (window.speechSynthesis) speechSynthesis.cancel();
      const a = new Audio(youdaoUrl(word, accent));
      ttsAudio = a;
      a.play().catch(() => fallbackTTS(word));
    } catch (e) {
      fallbackTTS(word);
    }
  }

  /* 长文朗读（整段/整篇）：走本地 /english-api/tts 代理有道真人 mp3，按句排队播放，可随时停止 */
  let longQueue = [];
  let longIdx = 0;
  let longAudio = null;
  let longStopFlag = false;

  function splitSentences(text) {
    const clean = (text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const out = [];
    // 6 词一组：dictvoice 对短句稳定，分组更接近自然停顿
    const words = clean.split(/\s+/).filter(Boolean);
    for (let i = 0; i < words.length; i += 6) {
      const chunk = words.slice(i, i + 6).join(' ');
      if (chunk) out.push(chunk);
    }
    return out;
  }

  function stopSpeak() {
    longStopFlag = true;
    longQueue = [];
    longIdx = 0;
    if (longAudio) { try { longAudio.pause(); longAudio.src = ''; } catch (e) {} longAudio = null; }
    if (window.speechSynthesis) { try { speechSynthesis.cancel(); } catch (e) {} }
    if (ttsAudio) { try { ttsAudio.pause(); } catch (e) {} ttsAudio = null; }
  }

  function speakLong(text, onend) {
    const t = (text || '').toString().trim();
    if (!t) return;
    stopSpeak();
    longStopFlag = false;
    longQueue = splitSentences(t);
    longIdx = 0;
    const accent = Settings.get().accent === 'uk' ? 'uk' : 'us';
    // 预加载所有片段：避免每段播放完才去取 mp3 造成的停顿/回声
    const audios = longQueue.map(seg => {
      const a = new Audio('/english-api/tts?text=' + encodeURIComponent(seg) + '&accent=' + accent);
      a.preload = 'auto';
      try { a.load(); } catch (e) {}
      return a;
    });
    const next = () => {
      if (longStopFlag || longIdx >= audios.length) { if (onend) onend(); return; }
      const a = audios[longIdx++];
      longAudio = a;
      a.onended = () => { longAudio = null; next(); };
      a.onerror = () => { longAudio = null; next(); };
      a.currentTime = 0;
      a.play().catch(() => next());
    };
    // 给首段 300ms 缓冲，确保已加载
    setTimeout(next, 250);
  }

  if (window.speechSynthesis) {
    speechSynthesis.onvoiceschanged = () => { voice = pickVoice(); };
  }

  /* ------------------------------ 设置弹层 ------------------------------ */

  function openSettings() {
    let modal = $('#modalSettings');
    if (!modal) {
      const s = Settings.get();
      modal = document.createElement('div');
      modal.className = 'modal';
      modal.id = 'modalSettings';
      modal.innerHTML = `
        <div class="modal-scrim" data-close></div>
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="翻译设置">
          <div class="modal-head">
            <h3>翻译设置</h3>
            <button class="modal-close" data-close aria-label="关闭">✕</button>
          </div>
          <p class="form-hint">密钥只保存在这台电脑的浏览器里，翻译时经本地服务转发给所选引擎，不会写到任何文件。</p>
          <div class="form-row">
            <label for="setEngine">翻译引擎</label>
            <select id="setEngine" class="ui-select">
              <option value="mymemory">免费机器翻译（MyMemory，无需密钥）</option>
              <option value="llm">大模型翻译（OpenAI 兼容接口）</option>
            </select>
          </div>
          <div id="llmFields">
            <div class="form-row">
              <label for="setBase">接口地址（Base URL）</label>
              <input id="setBase" class="ui-input" placeholder="https://ark.cn-beijing.volces.com/english-api/v3" />
            </div>
            <div class="form-row">
              <label for="setModel">模型名</label>
              <input id="setModel" class="ui-input" placeholder="例如 doubao-seed-1-6-250615" />
            </div>
            <div class="form-row">
              <label for="setKey">API Key</label>
              <input id="setKey" class="ui-input" type="password" placeholder="sk-..." autocomplete="off" />
            </div>
            <p class="form-hint">常用地址：火山方舟 https://ark.cn-beijing.volces.com/english-api/v3 · DeepSeek https://api.deepseek.com/v1 · OpenAI https://api.openai.com/v1</p>
          </div>
          <div class="form-row">
            <label for="setAccent">朗读口音</label>
            <select id="setAccent" class="ui-select">
              <option value="us">美式发音（有道真人发音）</option>
              <option value="uk">英式发音（有道真人发音）</option>
            </select>
          </div>
          <div class="modal-actions">
            <button class="btn btn-ghost" data-close>取消</button>
            <button class="btn btn-primary" id="saveSettings">保存</button>
          </div>
        </div>`;
      document.body.appendChild(modal);

      const sync = () => {
        const cur = Settings.get();
        $('#setEngine', modal).value = cur.engine;
        $('#setBase', modal).value = cur.llm.baseUrl || '';
        $('#setModel', modal).value = cur.llm.model || '';
        $('#setKey', modal).value = cur.llm.apiKey || '';
        $('#setAccent', modal).value = cur.accent === 'uk' ? 'uk' : 'us';
        $('#llmFields', modal).style.display = cur.engine === 'llm' ? 'block' : 'none';
      };
      sync();

      modal.addEventListener('click', (e) => {
        if (e.target.closest('[data-close]')) modal.classList.remove('is-open');
      });
      $('#setEngine', modal).addEventListener('change', (e) => {
        $('#llmFields', modal).style.display = e.target.value === 'llm' ? 'block' : 'none';
      });
      $('#saveSettings', modal).addEventListener('click', () => {
        Settings.save({
          engine: $('#setEngine', modal).value,
          accent: $('#setAccent', modal).value,
          llm: {
            baseUrl: $('#setBase', modal).value.trim(),
            model: $('#setModel', modal).value.trim(),
            apiKey: $('#setKey', modal).value.trim(),
          },
        });
        modal.classList.remove('is-open');
        toast('翻译设置已保存');
        document.dispatchEvent(new CustomEvent('lx:settings'));
      });
      sync();
    }
    modal.classList.add('is-open');
  }

  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme === 'night' ? 'dark' : 'light');
    set('lx_theme', theme);
  }

  function initTheme() {
    const saved = get('lx_theme', 'paper');
    document.documentElement.setAttribute('data-theme', saved === 'night' ? 'dark' : 'light');
  }

  initTheme();

  /* 顶栏的连续天数：各页面共用，新加的游戏页不必自己再写一遍 */
  document.addEventListener('DOMContentLoaded', () => {
    try {
      const el = document.querySelector('.streak b');
      if (el) el.textContent = SRS.stats().streak;
    } catch (err) {
      /* 统计不可用时保持默认显示，不影响页面其它功能 */
    }
  });

  window.LX = {
    $, $all, get, set, dayKey, escapeHtml, toast,
    Settings, SRS, Collect, Dict, Docs, Translate, speak, speakLong, stopSpeak, openSettings,
    setTheme, initTheme,
    DAY, MIN,
  };
})();

