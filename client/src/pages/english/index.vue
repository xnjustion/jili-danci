<template>
  <view class="page">
    <view class="hero">
      <view class="hero-body">
        <view class="hero-main">
          <text class="eyebrow">JI LI · DAILY WORDS</text>
          <text class="hero-title">每天一点，英语更进一步</text>
          <text class="hero-sub">词汇记忆 · 高频词组 · 持续积累</text>
        </view>
        <view class="hero-side">
          <text class="hero-day">{{ todayLabel }}</text>
          <view class="hero-bird">
            <image class="bird-img" src="/static/brand/avatar-bird.png" mode="aspectFit"></image>
          </view>
        </view>
      </view>
      <view class="progress-line"><view class="progress-fill" :style="{ width: progressPercent + '%' }"></view></view>
      <view class="hero-foot"><text>今日新词 {{ todayLearned }}/{{ dailyGoal }}</text><text>已掌握 {{ masteredCount }} 词</text></view>
    </view>

    <view class="sync-bar">
      <text v-if="isAccount" class="sync-ok">☁ 学习记录已同步到账号：{{ accountName }}</text>
      <text v-else class="sync-guest" @tap="goLogin">记录只保存在本机 · 点此登录，换设备继续学</text>
    </view>

    <view class="top-tools"><view class="tool-button primary-tool" @tap="showWordImportMenu">＋ 导入单词</view><picker :range="libraryNames" @change="selectLibrary"><view class="tool-button">词库选择 · {{ libraryName }}⌄</view></picker></view>

    <scroll-view class="switcher" scroll-x="true" show-scrollbar="false">
      <view v-for="item in sections" :key="item.id" class="switch-item" :class="{ active: section === item.id }" @tap="section = item.id">{{ item.name }}</view>
    </scroll-view>

    <template v-if="selectedScenario">
      <view class="reader-top"><text class="back-link" @tap="selectedScenario = null">‹ 返回场景</text><text class="reader-source">{{ selectedScenario.subtitle }}</text></view>
      <view class="scenario-hero" :style="{ background: `linear-gradient(135deg, ${selectedScenario.color}, #284d56)` }"><text class="scenario-emoji">{{ selectedScenario.icon }}</text><text class="scenario-title">{{ selectedScenario.title }}</text><text class="scenario-subtitle">{{ selectedScenario.subtitle }}</text></view>
      <view class="scenario-dialog"><view class="dialog-heading"><text>情景对话 · {{ selectedScenario.lines.length }} 句</text><text>点 🔊 听发音 · 点 🎙 练习口语</text></view><view v-for="(line, index) in selectedScenario.lines" :key="index" class="dialog-line"><text class="dialog-en">{{ line[0] }}</text><text class="dialog-zh">{{ line[1] }}</text><view class="dialog-actions"><text @tap="pronounce(line[0])">🔊 听一遍</text><text @tap="recordLine(line[0])">{{ recording && activePracticeLine === line[0] ? '正在录音…点此停止' : '🎙 跟读对比' }}</text></view><view v-if="speechResult[line[0]]" class="speech-result"><text>识别：{{ speechResult[line[0]].text }}</text><text class="similarity">相似度 {{ speechResult[line[0]].score }}%</text></view></view></view>
      <view v-if="selectedScenario.examples && selectedScenario.examples.length" class="scenario-dialog example-block"><view class="dialog-heading"><text>常用例句 · {{ selectedScenario.examples.length }} 句</text><text>高频表达，可直接套用</text></view><view v-for="(ex, i) in selectedScenario.examples" :key="'ex' + i" class="dialog-line example-line-row"><text class="dialog-en">{{ ex[0] }}</text><text class="dialog-zh">{{ ex[1] }}</text><view class="dialog-actions"><text @tap="pronounce(ex[0])">🔊 听一遍</text><text @tap="recordLine(ex[0])">{{ recording && activePracticeLine === ex[0] ? '正在录音…点此停止' : '🎙 跟读对比' }}</text></view><view v-if="speechResult[ex[0]]" class="speech-result"><text>识别：{{ speechResult[ex[0]].text }}</text><text class="similarity">相似度 {{ speechResult[ex[0]].score }}%</text></view></view></view>
      <view class="practice-tip">口语对比会将录音转成文字，再与示范句比较。录音发送到已配置的语音识别服务。</view>
    </template>
    <template v-else-if="selectedArticle">
      <view class="reader-top"><text class="back-link" @tap="selectedArticle = null">‹ 返回英语学习</text><text class="reader-source">{{ selectedArticle.source || '英语阅读' }}</text></view>
      <view class="reader-card"><text class="reader-title">{{ selectedArticle.title }}</text><view class="reader-tools"><text @tap="translateAll">{{ translatingAll ? '正在翻译…' : '全文翻译' }}</text><text @tap="toggleBilingual">{{ showBilingual ? '仅看原文' : '双语阅读' }}</text></view>
        <view v-for="(paragraph, idx) in articleBlocks" :key="idx" class="reader-paragraph"><view class="reader-en"><text v-for="(token, ti) in tokenize(paragraph)" :key="ti" :class="{ tappable: isEnglishWord(token) }" @tap="isEnglishWord(token) && onTokenTap($event, token)">{{ token }}</text></view><text v-if="showBilingual && translations[idx]" class="reader-zh">{{ translations[idx] }}</text><view class="reader-actions"><text @tap="translateLine(idx)">翻译本段</text><text @tap="pronounce(paragraph)">朗读本段</text></view></view>
      </view>
      <view v-if="wordLookup" class="lookup-mask" @tap="wordLookup = null"></view>
      <view v-if="wordLookup" class="word-lookup floating" :style="lookupStyle"><view class="lookup-head"><text class="lookup-word">{{ wordLookup.w }}</text><text @tap="pronounce(wordLookup.w)">🔊 朗读</text><text @tap="wordLookup = null">关闭</text></view><text class="lookup-phonetic">{{ wordLookup.p ? '/' + wordLookup.p + '/' : '' }}</text><text class="lookup-meaning">{{ wordLookup.t || '暂无释义' }}</text></view>
      <view class="reader-card paste-card"><text class="section-title">导入或粘贴文章</text><text class="section-caption">支持 PDF / DOCX / TXT / 图片 OCR</text><view class="import-actions"><view class="outline-btn" @tap="chooseDocument">选择文档</view><view class="outline-btn" @tap="chooseImage">识别图片</view></view><textarea v-model="pasteText" class="paste-input" placeholder="也可以直接粘贴英文文章…" maxlength="6000"/><view class="solid-btn paste-button" @tap="openPastedText">开始阅读</view><view class="ai-settings"><text class="settings-title">AI 识别与翻译设置</text><input v-model="llm.baseUrl" class="setting-input" placeholder="Base URL，如 https://api.example.com/v1"/><input v-model="llm.model" class="setting-input" placeholder="视觉/翻译模型名称"/><input v-model="llm.speechModel" class="setting-input" placeholder="语音识别模型，默认 whisper-1"/><input v-model="llm.apiKey" class="setting-input" password placeholder="API Key，仅保存在本机"/><view class="setting-row"><text>翻译引擎</text><picker :range="translationEngines" @change="changeEngine"><view class="engine-picker">{{ translateEngine === 'llm' ? 'AI 大模型' : '免费机器翻译' }}　⌄</view></picker></view><view class="solid-btn paste-button" @tap="saveLlmSettings">保存设置</view></view></view>
    </template>
    <template v-else-if="section === 'study'">
      <view class="section-heading"><view><text class="section-title">今日词卡</text><text class="section-caption">按遗忘 → 模糊 → 记得的节奏复习</text></view><text class="goal-chip" @tap="cycleGoal">每日 {{ dailyGoal }} 词⌄</text></view>
      <view v-if="currentWord" class="word-card">
        <view class="word-meta"><text class="rank">NO. {{ currentWord.r }}</text><text v-if="firstPos(currentWord.p)" class="word-pos">{{ firstPos(currentWord.p) }}</text></view>
        <text class="word-en">{{ currentWord.w }}</text>
        <text class="word-cn">{{ currentWord.t }}</text>
        <view v-if="showExample" class="word-detail">
          <text class="detail-label">英文释义</text>
          <view v-if="wordLoading" class="def-empty">正在查词典…</view>
          <view v-for="(d, i) in wordDefs" :key="'d' + i" class="def-line">
            <text v-if="d.pos" class="def-pos">{{ d.pos }}</text>
            <text class="def-text">{{ d.text }}</text>
          </view>
          <text v-if="!wordLoading && !wordDefs.length" class="def-empty">{{ currentWord.d || '英文释义暂缺' }}</text>

          <text class="detail-label detail-gap">例句</text>
          <view v-for="(ex, i) in wordExamples" :key="'e' + i" class="example-line">
            <view class="example-head">
              <text class="example-en">{{ ex.en }}</text>
              <text class="example-play" @tap="pronounce(ex.en)">🔊</text>
            </view>
            <text class="example-zh">{{ ex.zh }}</text>
          </view>
          <text v-if="!wordLoading && !wordExamples.length" class="def-empty">例句暂缺</text>
        </view>
        <view class="card-actions"><view class="outline-btn" @tap="showExample = !showExample">{{ showExample ? '收起释义' : '显示释义' }}</view><view class="solid-btn" @tap="pronounce(currentWord.w)">🔊 发音</view></view>
        <view class="rating-row"><view class="rating forget" @tap="rateWord('forget')">没记住</view><view class="rating fuzzy" @tap="rateWord('fuzzy')">有点印象</view><view class="rating know" @tap="rateWord('know')">记住了 →</view></view>
      </view>
      <view v-else class="done-card"><text class="done-mark">✓</text><text class="done-title">今天的词汇完成了</text><text class="done-sub">明天继续积累，已掌握词会保存在本机</text><view class="outline-btn" @tap="restartToday">再复习一遍</view></view>
      <view class="scene-card" @tap="section = 'scenarios'"><view class="scene-art"><text>🌤️</text><text class="scene-art-small">A DAY IN ENGLISH</text></view><view class="scene-copy"><text class="scene-title">生活英语场景</text><text class="scene-sub">{{ scenarios.length }} 个日常情境 · {{ scenarioLineCount }} 句对话 · {{ scenarioExampleCount }} 条例句</text></view><text class="scene-arrow">›</text></view>
      <view class="study-note"><text class="note-mark">i</text><text>词义用于学习参考。点“记住了”会记录到本机学习进度。</text></view>
    </template>

    <template v-else-if="section === 'scenarios'">
      <text class="back-link scenario-back" @tap="section = 'study'">‹ 返回今日学习</text>
      <view class="section-heading"><view><text class="section-title">生活英语场景</text><text class="section-caption">从起床到周末出行，跟着真实情境开口</text></view><text class="goal-chip">{{ scenarios.length }} 个场景</text></view>
      <view v-for="group in scenarioGroups" :key="group.name" class="scenario-group"><text class="scenario-group-title">{{ group.name }}</text><view class="scenario-grid"><view v-for="scene in group.items" :key="scene.id" class="scenario-tile" @tap="selectedScenario = scene"><view class="scenario-tile-art" :style="{ background: `linear-gradient(140deg, ${scene.color}, #244e55)` }"><text>{{ scene.icon }}</text></view><text class="scenario-tile-title">{{ scene.title }}</text><text class="scenario-tile-sub">{{ scene.subtitle }}</text></view></view></view>
    </template>

    <template v-else-if="section === 'news'">
      <view class="section-heading"><view><text class="section-title">英语新闻与阅读</text><text class="section-caption">选择文章进入原文阅读和逐段翻译</text></view><text class="goal-chip" @tap="loadNews">刷新新闻 ↻</text></view>
      <view v-if="newsError" class="empty">{{ newsError }}</view>
      <view class="news-list"><view v-for="item in newsItems" :key="item.url" class="news-card" @tap="openNews(item)"><text class="news-source">{{ item.source }}<text v-if="item.date"> · {{ shortDate(item.date) }}</text></text><text class="news-title">{{ item.title }}</text><text v-if="item.summary" class="news-summary">{{ item.summary }}</text><text class="news-open">打开阅读 →</text></view></view>
      <view v-if="!newsItems.length && !newsError" class="empty">正在获取新闻…</view>
      <view class="reader-card paste-card"><text class="section-title">导入或粘贴文章</text><text class="section-caption">支持 PDF / DOCX / TXT / 图片 OCR</text><view class="import-actions"><view class="outline-btn" @tap="chooseDocument">选择文档</view><view class="outline-btn" @tap="chooseImage">识别图片</view></view><textarea v-model="pasteText" class="paste-input" placeholder="也可以直接粘贴英文文章…" maxlength="6000"/><view class="solid-btn paste-button" @tap="openPastedText">开始阅读</view><view class="ai-settings"><text class="settings-title">AI 识别与翻译设置</text><input v-model="llm.baseUrl" class="setting-input" placeholder="Base URL，如 https://api.example.com/v1"/><input v-model="llm.model" class="setting-input" placeholder="视觉/翻译模型名称"/><input v-model="llm.speechModel" class="setting-input" placeholder="语音识别模型，默认 whisper-1"/><input v-model="llm.apiKey" class="setting-input" password placeholder="API Key，仅保存在本机"/><view class="setting-row"><text>翻译引擎</text><picker :range="translationEngines" @change="changeEngine"><view class="engine-picker">{{ translateEngine === 'llm' ? 'AI 大模型' : '免费机器翻译' }}　⌄</view></picker></view><view class="solid-btn paste-button" @tap="saveLlmSettings">保存设置</view></view></view>
    </template>
    <template v-else-if="section === 'phrases'">
      <view class="section-heading"><view><text class="section-title">常用词组</text><text class="section-caption">高频搭配，熟悉表达方式</text></view><text class="goal-chip">{{ masteredPhrases.length }}/{{ phrases.length }} 已记</text></view>
      <view class="phrase-list">
        <view v-for="(phrase, i) in phrasePage" :key="phrase.en" class="phrase-card">
          <view class="phrase-number">{{ String(phraseStart + i + 1).padStart(2, '0') }}</view>
          <view class="phrase-copy"><text class="phrase-en">{{ phrase.en }}</text><text class="phrase-zh">{{ phrase.zh }}</text></view>
          <view class="phrase-mark" :class="{ checked: isPhraseKnown(phrase.en) }" @tap="togglePhrase(phrase.en)">{{ isPhraseKnown(phrase.en) ? '✓' : '+' }}</view>
        </view>
      </view>
      <view class="pager"><text @tap="phraseStart = Math.max(0, phraseStart - 20)">‹ 上一页</text><text>{{ Math.floor(phraseStart / 20) + 1 }} / {{ Math.ceil(phrases.length / 20) }}</text><text @tap="phraseStart = Math.min(phrases.length - 1, phraseStart + 20)">下一页 ›</text></view>
    </template>

    <template v-else-if="section === 'game'">
      <view class="section-heading"><view><text class="section-title">快速猜词</text><text class="section-caption">看释义选单词，答错后可再试一次</text></view><text class="goal-chip">得分 {{ gameScore }}</text></view>
      <view class="game-card"><text class="game-count">第 {{ gameCount }} 题</text><text class="game-clue">{{ quizWord.t }}</text><view v-for="option in quizOptions" :key="option" class="quiz-option" :class="{ correct: gameAnswer === option && option === quizWord.w, wrong: gameAnswer === option && option !== quizWord.w }" @tap="answerQuiz(option)">{{ option }}</view><view class="solid-btn game-next" @tap="nextQuiz">下一题 →</view></view>
    </template>
    <template v-else-if="section === 'typing'">
      <view class="section-heading"><view><text class="section-title">英文跟打</text><text class="section-caption">看着英文输入，练拼写与节奏</text></view><text class="goal-chip">正确 {{ typingCorrect }}/{{ typingTyped }}</text></view>
      <view class="filter-row"><text class="filter-chip" :class="{ selected: typingMode === 'words' }" @tap="setTypingMode('words')">核心词汇</text><text class="filter-chip" :class="{ selected: typingMode === 'article' }" @tap="setTypingMode('article')">文章跟打</text></view>
      <view v-if="typingMode === 'article'" class="reader-card"><text class="section-caption">粘贴文章后逐句跟打</text><textarea v-model="typingArticle" class="paste-input" placeholder="粘贴想练习的英文文章…" maxlength="6000"/><view class="solid-btn paste-button" @tap="loadTypingArticle">开始练习</view></view>
      <view v-if="typingTarget" class="game-card typing-card"><text class="game-count">{{ typingMode === 'words' ? '词汇跟打' : `第 ${typingIndex + 1} / ${typingQueue.length} 句` }} · 连续正确 {{ typingStreak }}</text><text class="typing-meaning" v-if="typingMode === 'words'">{{ typingWord?.t }}</text><text class="typing-target">{{ typingTarget }}</text><view class="reader-actions"><text @tap="pronounce(typingTarget)">🔊 听发音</text><text @tap="nextTyping">跳过 →</text></view><textarea v-model="typingInput" class="typing-input" placeholder="点击这里开始输入…" :focus="typingFocus" @input="checkTyping" maxlength="500"/><text class="typing-feedback">{{ typingFeedback || '输入内容会即时检查，答对后自动进入下一题' }}</text><view class="progress-line typing-progress"><view class="progress-fill" :style="{ width: typingProgress + '%' }"/></view></view>
      <view v-else class="done-card"><text class="done-title">准备好开始跟打了吗？</text><text class="done-sub">从核心词汇开始，或粘贴文章逐句练习。</text><view class="solid-btn" @tap="startTyping">开始核心词汇</view></view>
    </template>
    <template v-else>
      <view class="section-heading"><view><text class="section-title">考纲词库</text><text class="section-caption">浏览与搜索 3,000 个核心词</text></view><text class="goal-chip">{{ filteredWords.length }} 个词</text></view>
      <view class="search-box"><text class="search-icon">⌕</text><input v-model="keyword" class="search-input" placeholder="搜索英文或中文释义" confirm-type="search" /></view>
      <view class="filter-row"><text v-for="f in filters" :key="f.id" class="filter-chip" :class="{ selected: filter === f.id }" @tap="filter = f.id">{{ f.name }}</text></view>
      <view class="vocab-list">
        <view v-for="word in vocabPage" :key="word.w" class="vocab-card" @tap="selectedWord = selectedWord === word.w ? '' : word.w">
          <view class="vocab-main"><text class="vocab-en">{{ word.w }}</text><text class="vocab-pos">{{ firstPos(word.p) }}</text><text class="vocab-status" :class="{ known: isKnown(word.w) }">{{ isKnown(word.w) ? '已掌握' : '未学习' }}</text></view>
          <text class="vocab-cn">{{ word.t }}</text>
          <text v-if="selectedWord === word.w" class="vocab-definition">{{ word.d || '暂无英文释义' }}</text>
          <view v-if="selectedWord === word.w" class="vocab-action" @tap.stop="toggleKnown(word.w)">{{ isKnown(word.w) ? '移出已掌握' : '标记为已掌握' }}</view>
        </view>
        <view v-if="!vocabPage.length" class="empty">没有找到匹配的词汇</view>
      </view>
      <view class="pager"><text @tap="vocabPageIndex = Math.max(0, vocabPageIndex - 1)">‹ 上一页</text><text>{{ vocabPageIndex + 1 }} / {{ Math.max(1, Math.ceil(filteredWords.length / 30)) }}</text><text @tap="vocabPageIndex = Math.min(Math.ceil(filteredWords.length / 30) - 1, vocabPageIndex + 1)">下一页 ›</text></view>
    </template>
    <view class="footer">学习记录仅保存在当前设备 · 叽里单词</view>
  </view>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import coreWords from '@/data/english/core.json';
import phraseData from '@/data/english/phrases.json';
import { scenarios } from '@/data/english/scenarios';
import { BASE_URL } from '@/config';
import { getToken } from '@/utils/request';
import { useUserStore } from '@/store/user';

const user = useUserStore();
const isAccount = computed(() => user.isAccount);
const accountName = computed(() => user.accountName);
function goLogin() {
  uni.navigateTo({ url: '/pages/auth/login' });
}
// 登录/切换账号后，重新从服务器回读该账号的学习进度
watch(() => user.token, async () => {
  if (user.isAccount) await loadProgressFromServer();
});

const sections = [{ id: 'study', name: '每日学习' }, { id: 'typing', name: '英文跟打' }, { id: 'news', name: '新闻阅读' }, { id: 'phrases', name: '常用词组' }, { id: 'vocab', name: '考纲词库' }, { id: 'game', name: '游戏练习' }];

// 词库清单：内置考纲标签直接过滤 coreWords；导入词库取本机导入；新概念 1~4 册按需从后端静态词表拉取。
const NCE_BOOKS = [
  { name: '新概念英语 第1册', tag: 'nce1', file: 'nce-new-1.json' },
  { name: '新概念英语 第2册', tag: 'nce2', file: 'nce-new-2.json' },
  { name: '新概念英语 第3册', tag: 'nce3', file: 'nce-new-3.json' },
  { name: '新概念英语 第4册', tag: 'nce4', file: 'nce-new-4.json' },
  { name: '三级词汇', tag: 'pets3', file: 'PETS_3.json' }
];
// 下拉顺序：考纲 → 导入 → 三级 → 四级 → 六级 → IELTS → TOEFL → GRE → 新概念 1~4 册
const CATEGORY_LIBS = ['考纲词库', '导入词库', '三级词汇', '四级词汇', '六级词汇', 'IELTS', 'TOEFL', 'GRE'];
const libraryNames = [
  ...CATEGORY_LIBS,
  ...NCE_BOOKS.filter(b => b.tag !== 'pets3').map(b => b.name)
];
const filters = [{ id: 'all', name: '全部' }, { id: 'new', name: '未掌握' }, { id: 'known', name: '已掌握' }];
const storageKey = 'gongkong_english_progress_v1';
const DEVICE_KEY = 'gongkong_english_device_id';
// 匿名设备标识：未登录时作为后端进度落库的兜底身份，同一设备多次进入保持一致
function getDeviceId() {
  let id = uni.getStorageSync(DEVICE_KEY) || '';
  if (!id) {
    id = 'dev_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    uni.setStorageSync(DEVICE_KEY, id);
  }
  return id;
}
const loadState = () => { try { return uni.getStorageSync(storageKey) || {}; } catch (_) { return {}; } };
const saved = loadState();
const importedWords = ref(uni.getStorageSync('gongkong_english_imported_words') || []);
const libraryName = ref(uni.getStorageSync('gongkong_english_library_name') || '考纲词库');
// 新概念分册词表缓存：name -> 词条数组；按需拉取一次后常驻内存
const nceCache = ref({});
const nceLoading = ref('');
const activeWords = computed(() => {
  if (libraryName.value === '导入词库') return importedWords.value;
  if (libraryName.value === '考纲词库') return coreWords;
  const nceBook = NCE_BOOKS.find(b => b.name === libraryName.value);
  if (nceBook) return nceCache.value[nceBook.tag] || [];
  const tag = { '四级词汇': 'cet4', '六级词汇': 'cet6', IELTS: 'ielts', TOEFL: 'toefl', GRE: 'gre' }[libraryName.value];
  return tag ? coreWords.filter(w => (w.g || []).includes(tag)) : [];
});
const section = ref('study');
const typingMode = ref('words');
const typingQueue = ref([]);
const typingIndex = ref(0);
const typingInput = ref('');
const typingArticle = ref('');
const typingCorrect = ref(0);
const typingTyped = ref(0);
const typingStreak = ref(0);
const typingFeedback = ref('');
const typingFocus = ref(false);
const typingTarget = computed(() => typingQueue.value[typingIndex.value] || '');
const typingWord = computed(() => activeWords.value.find(w => w.w === typingTarget.value));
const typingProgress = computed(() => typingQueue.value.length ? Math.round(typingIndex.value / typingQueue.value.length * 100) : 0);
const keyword = ref('');
const filter = ref('all');
const selectedWord = ref('');
const phraseStart = ref(0);
const showExample = ref(false);
const dailyGoal = ref(Number(saved.dailyGoal) || 10);
const learnedToday = ref(saved.learnedToday || {});
const mastered = ref(saved.mastered || []);
const masteredPhrases = ref(saved.masteredPhrases || []);
const reviewState = ref(saved.reviewState || {});
// 掌握/复习记录按词库隔离：masteredByLib / reviewByLib 结构 { [词库名]: [...] / {...} }，
// 兼容旧的扁平 mastered / reviewState（首次使用时归入当前词库）。
const masteredByLib = ref(saved.masteredByLib && typeof saved.masteredByLib === 'object' ? saved.masteredByLib : {});
const reviewByLib = ref(saved.reviewByLib && typeof saved.reviewByLib === 'object' ? saved.reviewByLib : {});
// 词库改名的兼容：早期叫「英语三级」，改名后把本机已选的词库与掌握/复习记录一起迁走，避免进度丢失
const LIB_RENAME = { '英语三级': '三级词汇' };
function migrateLibraryName() {
  const next = LIB_RENAME[libraryName.value];
  if (next) {
    libraryName.value = next;
    uni.setStorageSync('gongkong_english_library_name', next);
  }
  [masteredByLib.value, reviewByLib.value].forEach((box) => {
    Object.keys(LIB_RENAME).forEach((oldName) => {
      const newName = LIB_RENAME[oldName];
      if (box[oldName] && !box[newName]) {
        box[newName] = box[oldName];
        delete box[oldName];
      }
    });
  });
}
function normalizeLibRecords() {
  migrateLibraryName();
  const cur = libraryName.value;
  if (!masteredByLib.value[cur]) masteredByLib.value[cur] = Array.isArray(mastered.value) ? [...mastered.value] : [];
  if (!reviewByLib.value[cur]) reviewByLib.value[cur] = { ...reviewState.value };
}
const libMastered = computed(() => masteredByLib.value[libraryName.value] || []);
const libReview = computed(() => reviewByLib.value[libraryName.value] || {});
const newsItems = ref([]);
const newsError = ref('');
const selectedArticle = ref(null);
const articleBlocks = ref([]);
const translations = ref({});
const showBilingual = ref(false);
const translatingAll = ref(false);
const pasteText = ref('');
const wordLookup = ref(null);
const lookupPos = ref({ left: 12, top: 200, width: 300 });
const lookupStyle = computed(() => ({ left: lookupPos.value.left + 'px', top: lookupPos.value.top + 'px', width: lookupPos.value.width + 'px' }));
// 点词后把释义浮层放到被点单词下方（靠近底部时自动翻到上方），不再固定在页面底部遮住正文
function onTokenTap(e, token) {
  if (!isEnglishWord(token)) return;
  const touch = (e && e.changedTouches && e.changedTouches[0]) || (e && e.touches && e.touches[0]) || e || {};
  let x = touch.clientX;
  let y = touch.clientY;
  if (typeof x !== 'number' || typeof y !== 'number') {
    // uni-app H5 的 tap 事件把坐标放在 detail.x / detail.y（页面坐标）
    const d = (e && e.detail) || {};
    if (typeof d.x === 'number') {
      x = d.x;
      y = d.y;
      if (typeof window !== 'undefined' && typeof window.scrollY === 'number') y -= window.scrollY;
    }
  }
  const info = uni.getSystemInfoSync();
  const vw = info.windowWidth || 375;
  const vh = info.windowHeight || 600;
  if (typeof x !== 'number' || typeof y !== 'number') { x = vw / 2; y = vh / 2; }
  const width = Math.min(320, vw - 24);
  const left = Math.min(Math.max(8, x - 24), Math.max(8, vw - width - 8));
  let top = y + 22;
  if (top + 200 > vh) top = Math.max(8, y - 210);
  lookupPos.value = { left, top, width };
  lookupWord(token);
}
const llm = ref(uni.getStorageSync('gongkong_english_llm') || { baseUrl: '', model: '', apiKey: '' });
const translateEngine = ref(uni.getStorageSync('gongkong_english_engine') || 'mymemory');
const translationEngines = ['免费机器翻译', 'AI 大模型'];
const scenarioGroups = computed(() => [...new Set(scenarios.map(s => s.group))].map(name => ({ name, items: scenarios.filter(s => s.group === name) })));
const scenarioLineCount = computed(() => scenarios.reduce((n, s) => n + (Array.isArray(s.lines) ? s.lines.length : 0), 0));
const scenarioExampleCount = computed(() => scenarios.reduce((n, s) => n + (Array.isArray(s.examples) ? s.examples.length : 0), 0));
const selectedScenario = ref(null);
const recording = ref(false);
const activePracticeLine = ref('');
const speechResult = ref({});
let recorder;
let recorderReady = false;
const gameScore = ref(0);
const gameCount = ref(1);
const gameAnswer = ref('');
const quizWord = ref(coreWords[Math.floor(Math.random() * coreWords.length)]);
const quizOptions = ref([]);
const today = (() => { const d = new Date(); const m = String(d.getMonth() + 1).padStart(2, '0'); const day = String(d.getDate()).padStart(2, '0'); return `${d.getFullYear()}-${m}-${day}`; })();
const todayLabel = new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' });
const todayProgress = ref(learnedToday.value[today] || []);
const todayLearned = computed(() => todayProgress.value.length);
const masteredCount = computed(() => libMastered.value.length);
const progressPercent = computed(() => Math.min(100, Math.round(todayLearned.value / dailyGoal.value * 100)));
const phrases = phraseData;
const phrasePage = computed(() => phrases.slice(phraseStart.value, phraseStart.value + 20));
const currentWord = computed(() => {
  if (todayProgress.value.length >= dailyGoal.value) return null;
  const now = Date.now();
  const lm = libMastered.value;
  const lr = libReview.value;
  const due = activeWords.value.find(w => lr[w.w] && lr[w.w].due <= now && !todayProgress.value.includes(w.w));
  if (due) return due;
  const newWord = activeWords.value.find(w => !lm.includes(w.w) && !todayProgress.value.includes(w.w) && !lr[w.w]);
  if (newWord) return newWord;
  const learning = activeWords.value.find(w => !lm.includes(w.w) && !todayProgress.value.includes(w.w));
  return learning || null;
});
const filteredWords = computed(() => {
  const q = keyword.value.trim().toLowerCase();
  return activeWords.value.filter(w => (filter.value === 'all' || (filter.value === 'known') === libMastered.value.includes(w.w)) && (!q || w.w.toLowerCase().includes(q) || (w.t || '').toLowerCase().includes(q)));
});

/* 单词详情：英文释义 + 两条带译文例句，跟随当前词卡自动加载 */
const wordDetail = ref(null);
const wordLoading = ref(false);
const wordDefs = computed(() => (wordDetail.value && Array.isArray(wordDetail.value.defs) ? wordDetail.value.defs : []));
const wordExamples = computed(() => (wordDetail.value && Array.isArray(wordDetail.value.examples) ? wordDetail.value.examples : []));
async function loadWordDetail(word) {
  if (!word) return;
  if (wordDetail.value && wordDetail.value.w === word) return;
  wordLoading.value = true;
  wordDetail.value = null;
  try {
    const data = await request('/english-api/word', { w: word });
    if (data && data.ok && data.entry) wordDetail.value = data.entry;
  } catch (_) {
    wordDetail.value = null;
  } finally {
    wordLoading.value = false;
  }
}
watch(() => (currentWord.value ? currentWord.value.w : ''), (w) => { if (w) loadWordDetail(w); }, { immediate: true });
const vocabPageIndex = ref(0);
const vocabPage = computed(() => filteredWords.value.slice(vocabPageIndex.value * 30, vocabPageIndex.value * 30 + 30));
watch([keyword, filter], () => { vocabPageIndex.value = 0; });
onMounted(async () => { normalizeLibRecords(); loadNews(); nextQuiz(); await loadProgressFromServer(); await ensureLibraryWords(libraryName.value); const libWords = new Set(activeWords.value.map(w => w.w)); todayProgress.value = (learnedToday.value[today] || []).filter(w => libWords.has(w)); nextQuiz(); });
// 词表缓存就绪后重抽今日词卡/猜词，避免异步拉表期间界面停留在空态
watch(nceCache, () => { if (activeWords.value.length) { todayProgress.value = (learnedToday.value[today] || []).filter(w => activeWords.value.some(x => x.w === w)); nextQuiz(); } }, { deep: true });
function request(url, data = {}, options = {}) {
  const { method = 'GET', header = {} } = options;
  return new Promise((resolve, reject) => uni.request({
    url: BASE_URL + url, data, method, timeout: 30000,
    header: { ...(getToken() ? { 'x-token': getToken() } : {}), ...header },
    success: r => {
      if (r.statusCode >= 400) return reject(new Error('请求失败：' + r.statusCode));
      let body = r.data;
      if (typeof body === 'string' && body.trim()) { try { body = JSON.parse(body); } catch (_) { /* 非 JSON 文本原样返回 */ } }
      resolve(body);
    },
    fail: reject
  }));
}
async function loadNews() { newsError.value = ''; try { const data = await request('/english-api/news'); if (!data.ok) throw new Error(data.error || '新闻暂时不可用'); newsItems.value = data.items || []; if (!newsItems.value.length) newsError.value = '暂时没有可用新闻，请稍后刷新。'; } catch (_) { newsError.value = '新闻加载失败，请检查网络或后端服务。'; } }
function shortDate(date) { try { return new Date(date).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }); } catch (_) { return ''; } }
async function openNews(item) { uni.showLoading({ title: '正在加载文章' }); try { const data = await request('/english-api/article', { url: item.url }); if (!data.ok) throw new Error(data.error || '文章获取失败'); selectedArticle.value = { title: (data.title && data.title !== '未命名文章') ? data.title : (item.title || '未命名文章'), source: item.source }; articleBlocks.value = data.blocks || []; translations.value = {}; showBilingual.value = false; } catch (_) { uni.showToast({ title: '文章加载失败', icon: 'none' }); } finally { uni.hideLoading(); } }
function openPastedText() { const blocks = pasteText.value.split(/\n+/).map(s => s.trim()).filter(Boolean); if (!blocks.length) return uni.showToast({ title: '请先粘贴英文文章', icon: 'none' }); selectedArticle.value = { title: '我的英语阅读', source: '本地文本' }; articleBlocks.value = blocks; translations.value = {}; showBilingual.value = false; }
async function translateLine(index) { const text = articleBlocks.value[index]; if (!text) return; uni.showLoading({ title: '翻译中' }); try { const result = await new Promise((resolve, reject) => uni.request({ url: BASE_URL + '/english-api/translate', method: 'POST', data: { text, engine: translateEngine.value, llm: llm.value }, timeout: 90000, success: r => r.statusCode < 400 ? resolve(r.data) : reject(new Error('翻译失败')), fail: reject })); if (!result.ok) throw new Error(result.error || '翻译失败'); translations.value = { ...translations.value, [index]: result.text }; showBilingual.value = true; } catch (e) { uni.showToast({ title: e.message || '翻译失败', icon: 'none' }); } finally { uni.hideLoading(); } }
async function translateAll() { translatingAll.value = true; for (let i = 0; i < articleBlocks.value.length; i++) { if (!translations.value[i]) await translateLine(i); } translatingAll.value = false; showBilingual.value = true; }
function toggleBilingual() { showBilingual.value = !showBilingual.value; }
function tokenize(text) { return String(text).split(/(\b[A-Za-z][A-Za-z'-]*\b)/g).filter(Boolean); }
function isEnglishWord(token) { return /^[A-Za-z][A-Za-z'-]*$/.test(token); }
async function lookupWord(token) { const word = token.toLowerCase(); const local = activeWords.value.find(w => w.w === word) || coreWords.find(w => w.w === word); wordLookup.value = local || { w: word, p: '', t: '', d: '' }; if (wordLookup.value.t) return; try { const data = await request('/english-api/dict', { w: word }); if (data.ok && data.entry) wordLookup.value = data.entry; } catch (_) {} }
async function selectLibrary(e) {
  const next = libraryNames[Number(e.detail.value)];
  libraryName.value = next;
  uni.setStorageSync('gongkong_english_library_name', next);
  await ensureLibraryWords(next);
  // 切词库：掌握/复习记录按新词库隔离；今日进度只保留当前词库内已学词，避免旧词库残留导致新词被判定“已完成”
  normalizeLibRecords();
  const libWords = new Set(activeWords.value.map(w => w.w));
  const todayList = (learnedToday.value[today] || []).filter(w => libWords.has(w));
  todayProgress.value = todayList;
  learnedToday.value = { ...learnedToday.value, [today]: todayList };
  // 切词库后重置跟打队列、重新抽题，避免旧词库残留
  typingQueue.value = [];
  typingIndex.value = 0;
  typingInput.value = '';
  typingFeedback.value = '';
  nextQuiz();
  save();
}

// 切到新概念分册时按需拉取对应词表；已缓存则直接复用
async function ensureLibraryWords(name) {
  const book = NCE_BOOKS.find(b => b.name === name);
  if (!book || nceCache.value[book.tag]) return;
  nceLoading.value = name;
  uni.showLoading({ title: '词库加载中…', mask: true });
  try {
    const data = await request(`/english/data/nce/${book.file}`);
    const words = Array.isArray(data) ? data.filter(w => w && w.w) : [];
    if (!words.length) throw new Error('词表为空');
    nceCache.value = { ...nceCache.value, [book.tag]: words };
    uni.showToast({ title: `${book.name} · ${words.length} 词`, icon: 'none' });
  } catch (e) {
    console.error('词库加载失败', book.file, e);
    uni.showToast({ title: '词库加载失败，请检查网络后重试', icon: 'none' });
  } finally {
    nceLoading.value = '';
    uni.hideLoading();
  }
}
function showWordImportMenu() { uni.showActionSheet({ itemList: ['选择单词文件', '扫描图片识别'], success: r => r.tapIndex === 0 ? chooseWordFile() : chooseWordImage() }); }
function chooseWordImage() { uni.chooseImage({ count: 1, sourceType: ['album', 'camera'], success: r => { const f = r.tempFiles[0]; importWordFile(f.path, f.name || 'scan.jpg', f.path.endsWith('.png') ? 'image/png' : 'image/jpeg'); } }); }
const WORD_FILE_EXT = ['txt', 'json', 'csv', 'xlsx', 'docx', 'md', 'pdf'];
const WORD_FILE_ACCEPT = '.txt,.json,.md,.csv,.xlsx,.docx,.pdf';
function chooseWordFile() {
  if (typeof uni.chooseMessageFile !== 'function') return chooseWordFileH5();
  uni.chooseMessageFile({ count: 1, type: 'file', extension: WORD_FILE_EXT, success: r => importWordFile(r.tempFiles[0].path, r.tempFiles[0].name), fail: e => { if (!e || !/cancel/.test(e.errMsg || '')) uni.showToast({ title: '选择文件失败', icon: 'none' }); } });
}
function chooseWordFileH5() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = WORD_FILE_ACCEPT;
  input.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0';
  document.body.appendChild(input);
  input.onchange = () => {
    const file = input.files && input.files[0];
    if (!file) { input.remove(); return; }
    if (file.size > 7 * 1024 * 1024) { input.remove(); return uni.showToast({ title: '文件超过 7 MB，请压缩后重试', icon: 'none' }); }
    const reader = new FileReader();
    reader.onload = () => { input.remove(); importWordPayload(String(reader.result).split(',')[1] || '', file.name, file.type || ''); };
    reader.onerror = () => { input.remove(); uni.showToast({ title: '文件读取失败，请重试', icon: 'none' }); };
    reader.readAsDataURL(file);
  };
  input.click();
}
async function importWordFile(path, name, mime = '') { try { const base64 = await readBase64(path); importWordPayload(base64, name, mime); } catch (e) { uni.showToast({ title: e.message || '文件读取失败', icon: 'none', duration: 3000 }); } }
async function importWordPayload(base64, name, mime = '') {
  const ext = String(name).split('.').pop().toLowerCase();
  uni.showLoading({ title: '正在导入' });
  try {
    const result = await new Promise((resolve, reject) => uni.request({ url: BASE_URL + '/english-api/import', method: 'POST', data: { name, base64, mime, llm: llm.value }, timeout: 120000, success: r => r.statusCode < 400 ? resolve(r.data) : reject(new Error((r.data && r.data.error) || '导入失败')), fail: () => reject(new Error('网络异常，请确认后端已启动')) }));
    if (!result.ok) throw new Error(result.error || '导入失败');
    let parsed = [];
    if (ext === 'json') { const data = JSON.parse(result.text); parsed = Array.isArray(data) ? data : (data.words || []); }
    else if (ext === 'xlsx') { const rows = JSON.parse(result.text); const head = String((rows[0] || [])[0] || '').toLowerCase(); const skip = /word|单词|词汇|英文/.test(head) ? 1 : 0; parsed = rows.slice(skip).map(row => ({ w: row[0], p: row[1] || '', t: row[2] || '' })); }
    else { parsed = parseWordLines(result.text); }
    const words = (parsed || []).map(w => typeof w === 'string' ? { w: w.toLowerCase(), p: '', t: '', d: '' } : ({ w: String(w.w || w.word || '').toLowerCase(), p: w.p || w.phonetic || '', t: w.t || w.meaning || w.translation || '', d: w.d || '' })).filter(w => /^[a-z][a-z'-]*$/i.test(w.w));
    if (!words.length) throw new Error('没有识别到单词；每行一个，格式如“apple,苹果”');
    words.forEach((w, i) => { w.r = String(i + 1); });
    importedWords.value = words;
    libraryName.value = '导入词库';
    uni.setStorageSync('gongkong_english_imported_words', words);
    uni.setStorageSync('gongkong_english_library_name', libraryName.value);
    uni.showToast({ title: '导入 ' + words.length + ' 个单词', icon: 'success' });
  } catch (e) { uni.showToast({ title: e.message || '导入失败', icon: 'none', duration: 3000 }); }
  finally { uni.hideLoading(); }
}
function parseWordLines(text) {
  return String(text || '').split(/\r?\n/).map(raw => {
    const s = raw.replace(/\u00a0/g, ' ').trim();
    if (!s || /^#/.test(s)) return null;
    const m = s.match(/^([A-Za-z][A-Za-z'’\-]*(?:\s[A-Za-z][A-Za-z'’\-]*){0,2})\s*[，,;；\t|:]+\s*(.*)$/);
    if (m) {
      let rest = (m[2] || '').trim(), p = '';
      const pm = rest.match(/^(\/[^\/]+\/)\s*(.*)$/);
      if (pm) { p = pm[1].trim(); rest = pm[2].trim(); }
      return { w: m[1].toLowerCase(), p, t: rest.replace(/\s+/g, ' '), d: '' };
    }
    const parts = s.split(/[，,;；\t|]+/).map(x => x.trim()).filter(Boolean);
    if (/^\/.+\/$/.test(parts[1] || '')) return { w: (parts[0] || '').toLowerCase(), p: parts[1], t: parts.slice(2).join('；'), d: '' };
    return { w: (parts[0] || '').toLowerCase(), p: '', t: parts.slice(1).join('；'), d: '' };
  }).filter(Boolean);
}
function changeEngine(e) { translateEngine.value = Number(e.detail.value) === 1 ? 'llm' : 'mymemory'; uni.setStorageSync('gongkong_english_engine', translateEngine.value); }
function saveLlmSettings() { uni.setStorageSync('gongkong_english_llm', llm.value); uni.showToast({ title: '设置已保存', icon: 'success' }); }
function chooseDocument() { uni.chooseMessageFile({ count: 1, type: 'file', extension: ['pdf', 'docx', 'txt', 'md'], success: r => importLocalFile(r.tempFiles[0].path, r.tempFiles[0].name, '') , fail: () => uni.showToast({ title: '未选择文件', icon: 'none' }) }); }
function chooseImage() { uni.chooseImage({ count: 1, sizeType: ['compressed'], sourceType: ['album', 'camera'], success: r => { const file = r.tempFiles[0]; const name = file.name || 'image.jpg'; const ext = name.split('.').pop().toLowerCase(); const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : ext === 'bmp' ? 'image/bmp' : 'image/jpeg'; importLocalFile(file.path, name, mime); }, fail: () => uni.showToast({ title: '未选择图片', icon: 'none' }) }); }
async function readBase64(filePath) {
  if (typeof uni.getFileSystemManager !== 'function') {
    const resp = await fetch(filePath);
    const blob = await resp.blob();
    return await new Promise((resolve, reject) => { const fr = new FileReader(); fr.onload = () => resolve(String(fr.result).split(',')[1] || ''); fr.onerror = () => reject(new Error('文件读取失败')); fr.readAsDataURL(blob); });
  }
  return new Promise((resolve, reject) => uni.getFileSystemManager().readFile({ filePath, encoding: 'base64', success: r => resolve(r.data), fail: reject }));
}
async function importLocalFile(filePath, name, mime) { uni.showLoading({ title: '正在识别文件', mask: true }); try { const base64 = await readBase64(filePath); if (base64.length > 10 * 1024 * 1024) throw new Error('文件超过 7 MB，请压缩后重试'); const result = await new Promise((resolve, reject) => uni.request({ url: BASE_URL + '/english-api/import', method: 'POST', data: { name, mime, base64, llm: llm.value }, timeout: 120000, success: r => r.statusCode < 400 ? resolve(r.data) : reject(new Error(r.data?.error || '导入失败')), fail: reject })); if (!result.ok) throw new Error(result.error || '文件识别失败'); pasteText.value = result.text; selectedArticle.value = { title: result.title || name, source: name }; articleBlocks.value = result.text.split(/\n+/).map(s => s.trim()).filter(Boolean); translations.value = {}; showBilingual.value = false; } catch (e) { uni.showToast({ title: e.message || '文件导入失败', icon: 'none', duration: 3000 }); } finally { uni.hideLoading(); } }
function setTypingMode(mode) { typingMode.value = mode; typingQueue.value = []; typingIndex.value = 0; typingInput.value = ''; typingFeedback.value = ''; if (mode === 'words') startTyping(); }
function startTyping() { typingMode.value = 'words'; const pool = activeWords.value.length ? activeWords.value : coreWords; const lm = libMastered.value; typingQueue.value = pool.filter(w => !lm.includes(w.w)).slice(0, 30).map(w => w.w); if (!typingQueue.value.length) typingQueue.value = pool.slice(0, 30).map(w => w.w); typingIndex.value = 0; typingInput.value = ''; typingFeedback.value = ''; typingStreak.value = 0; }
function loadTypingArticle() { const lines = typingArticle.value.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(s => /[A-Za-z]/.test(s)); if (!lines.length) return uni.showToast({ title: '请先粘贴英文文章', icon: 'none' }); typingMode.value = 'article'; typingQueue.value = lines; typingIndex.value = 0; typingInput.value = ''; typingFeedback.value = ''; typingStreak.value = 0; }
function checkTyping() { const value = typingInput.value; if (!value) return; typingTyped.value++; const target = typingTarget.value; if (target.startsWith(value)) { if (value === target) { typingCorrect.value++; typingStreak.value++; typingFeedback.value = '正确 ✓'; setTimeout(() => nextTyping(), 220); } else typingFeedback.value = '继续…'; } else { typingStreak.value = 0; typingFeedback.value = '有拼写错误，检查后继续'; } }
function nextTyping() { if (!typingTarget.value) return; typingIndex.value = (typingIndex.value + 1) % typingQueue.value.length; typingInput.value = ''; typingFeedback.value = ''; }
function nextQuiz() { if (gameAnswer.value) gameCount.value++; const pool = activeWords.value.length ? activeWords.value : coreWords; quizWord.value = pool[Math.floor(Math.random() * pool.length)]; const distractors = []; while (distractors.length < 3) { const w = pool[Math.floor(Math.random() * pool.length)].w; if (w && w !== quizWord.value.w && !distractors.includes(w)) distractors.push(w); } quizOptions.value = [...distractors, quizWord.value.w].sort(() => Math.random() - .5); gameAnswer.value = ''; }
function answerQuiz(option) { if (gameAnswer.value) return; gameAnswer.value = option; if (option === quizWord.value.w) gameScore.value++; }
function buildProgressPayload() {
  return {
    dailyGoal: dailyGoal.value,
    learnedToday: learnedToday.value,
    mastered: libMastered.value,
    masteredPhrases: masteredPhrases.value,
    reviewState: libReview.value,
    masteredByLib: masteredByLib.value,
    reviewByLib: reviewByLib.value
  };
}
function save() {
  uni.setStorageSync(storageKey, buildProgressPayload());
  syncProgressToServer();
}

// 把当前进度与所选词库静默同步到后端；失败不打断本机学习
function syncProgressToServer() {
  request('/english-api/progress', { libraryName: libraryName.value, progress: buildProgressPayload(), deviceId: getDeviceId() }, { method: 'POST', silent: true }).catch(() => {});
}

// 进入页面先回读后端进度：后端有记录则覆盖本机，保证换设备/重装后进度不丢
async function loadProgressFromServer() {
  try {
    const data = await request('/english-api/progress', { deviceId: getDeviceId() }, { silent: true });
    if (!data || !data.ok || !data.progress) return;
    const p = data.progress;
    if (Number(p.dailyGoal)) dailyGoal.value = Number(p.dailyGoal);
    if (p.learnedToday && typeof p.learnedToday === 'object') learnedToday.value = p.learnedToday;
    if (Array.isArray(p.masteredPhrases)) masteredPhrases.value = p.masteredPhrases;
    // 按词库隔离的掌握/复习记录：优先新结构 masteredByLib / reviewByLib；
    // 旧扁平 mastered / reviewState 归入后端记录的词库，避免跨词库污染。
    const savedLib = data.libraryName && libraryNames.includes(data.libraryName) ? data.libraryName : libraryName.value;
    if (p.masteredByLib && typeof p.masteredByLib === 'object') masteredByLib.value = p.masteredByLib;
    else masteredByLib.value = { ...masteredByLib.value, [savedLib]: Array.isArray(p.mastered) ? p.mastered : [] };
    if (p.reviewByLib && typeof p.reviewByLib === 'object') reviewByLib.value = p.reviewByLib;
    else reviewByLib.value = { ...reviewByLib.value, [savedLib]: p.reviewState && typeof p.reviewState === 'object' ? p.reviewState : {} };
    // 旧扁平字段同步一份，供兜底读取（normalizeLibRecords 里可能发生词库改名，之后要重算一次）
    normalizeLibRecords();
    mastered.value = masteredByLib.value[libraryName.value] || [];
    reviewState.value = reviewByLib.value[libraryName.value] || {};
    // 后端记录的词库仅在本机未显式选择过时沿用；本机已存词库优先，避免回读把用户切好的词库改回去
    if (data.libraryName && libraryNames.includes(data.libraryName) && !uni.getStorageSync('gongkong_english_library_name')) {
      libraryName.value = data.libraryName;
      uni.setStorageSync('gongkong_english_library_name', data.libraryName);
    }
    todayProgress.value = learnedToday.value[today] || [];
  } catch (_) {
    /* 后端不可用时沿用本机进度 */
  }
}
function firstPos(value) { return String(value || '').split(/[\n,]/)[0].trim(); }
function isKnown(word) { return libMastered.value.includes(word); }
function toggleKnown(word) {
  const cur = libraryName.value;
  const next = isKnown(word) ? libMastered.value.filter(x => x !== word) : [...libMastered.value, word];
  masteredByLib.value = { ...masteredByLib.value, [cur]: next };
  save();
}
function rateWord(rating) {
  if (!currentWord.value) return;
  const cur = libraryName.value;
  const word = currentWord.value.w;
  const prior = libReview.value[word] || { interval: 0 };
  const interval = rating === 'forget' ? 10 / 1440 : rating === 'fuzzy' ? 8 / 24 : Math.min(35, Math.max(1, prior.interval * 2 || 1));
  const nextReview = { ...libReview.value, [word]: { interval, due: Date.now() + interval * 86400000 } };
  reviewByLib.value = { ...reviewByLib.value, [cur]: nextReview };
  let nextMastered;
  if (rating === 'know') nextMastered = libMastered.value.includes(word) ? libMastered.value : [...libMastered.value, word];
  else nextMastered = libMastered.value.filter(w => w !== word);
  masteredByLib.value = { ...masteredByLib.value, [cur]: nextMastered };
  todayProgress.value = [...todayProgress.value, word];
  learnedToday.value = { ...learnedToday.value, [today]: todayProgress.value };
  showExample.value = false;
  save();
}
/* 发音：长句按长度切片排队播放，避免整段超过 tts 接口上限导致没声音 */
let ttsQueue = [];
let ttsAudio = null;
function chunkForSpeech(text) {
  const raw = String(text || '').replace(/\s+/g, ' ').trim();
  if (!raw) return [];
  const sentences = raw.match(/[^.!?;。！？；]+[.!?;。！？；]?/g) || [raw];
  const chunks = [];
  let cur = '';
  for (const s of sentences) {
    const piece = s.trim();
    if (!piece) continue;
    if (piece.length > 160) {
      if (cur) { chunks.push(cur); cur = ''; }
      for (let i = 0; i < piece.length; i += 150) chunks.push(piece.slice(i, i + 150));
      continue;
    }
    if ((cur ? cur.length + 1 : 0) + piece.length <= 160) cur = cur ? cur + ' ' + piece : piece;
    else { if (cur) chunks.push(cur); cur = piece; }
  }
  if (cur) chunks.push(cur);
  return chunks;
}
function playNextTts() {
  if (!ttsQueue.length) { if (ttsAudio) { ttsAudio.destroy(); ttsAudio = null; } return; }
  const text = ttsQueue.shift();
  const audio = uni.createInnerAudioContext();
  ttsAudio = audio;
  audio.src = `${BASE_URL}/english-api/tts?text=${encodeURIComponent(text)}&accent=2`;
  audio.onEnded(() => { audio.destroy(); if (ttsAudio === audio) ttsAudio = null; playNextTts(); });
  audio.onError(() => { audio.destroy(); if (ttsAudio === audio) ttsAudio = null; playNextTts(); });
  audio.play();
}
function speakText(text) {
  const chunks = chunkForSpeech(text);
  if (!chunks.length) return;
  if (ttsAudio) { ttsAudio.stop(); ttsAudio.destroy(); ttsAudio = null; }
  ttsQueue = chunks;
  playNextTts();
}
function pronounce(text) { speakText(text); }
function stopSpeaking() { ttsQueue = []; if (ttsAudio) { ttsAudio.stop(); ttsAudio.destroy(); ttsAudio = null; } }
function recordLine(target) {
  if (recording.value) { recorder?.stop(); recording.value = false; return; }
  if (!llm.value.baseUrl || !llm.value.apiKey) return uni.showToast({ title: '请先在阅读页配置语音识别服务', icon: 'none' });
  try {
    recorder = recorder || uni.getRecorderManager();
    if (!recorderReady) {
      recorder.onStop(({ tempFilePath }) => transcribeSpeech(tempFilePath, activePracticeLine.value));
      recorder.onError(() => { recording.value = false; uni.showToast({ title: '录音启动失败，请检查麦克风权限', icon: 'none' }); });
      recorderReady = true;
    }
    activePracticeLine.value = target; recording.value = true;
    recorder.start({ duration: 30000, sampleRate: 16000, numberOfChannels: 1, encodeBitRate: 96000, format: 'mp3' });
  } catch (_) { recording.value = false; uni.showToast({ title: '当前设备不支持录音', icon: 'none' }); }
}
async function transcribeSpeech(filePath, target) {
  if (!filePath) return;
  uni.showLoading({ title: '正在对比口语' });
  try {
    const base64 = await readBase64(filePath);
    const result = await new Promise((resolve, reject) => uni.request({ url: BASE_URL + '/english-api/speech', method: 'POST', data: { base64, llm: llm.value, fileName: 'practice.mp3' }, timeout: 90000, success: r => r.statusCode < 400 ? resolve(r.data) : reject(new Error('语音识别失败')), fail: reject }));
    if (!result.ok) throw new Error(result.error || '语音识别失败');
    speechResult.value = { ...speechResult.value, [target]: { text: result.text, score: similarity(target, result.text) } };
  } catch (e) { uni.showToast({ title: e.message || '口语对比失败', icon: 'none', duration: 3000 }); }
  finally { recording.value = false; uni.hideLoading(); }
}
function similarity(expected, actual) {
  const a = expected.toLowerCase().replace(/[^a-z0-9]/g, ''), b = actual.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!a.length) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const row = [i]; for (let j = 1; j <= b.length; j++) row[j] = Math.min(row[j - 1] + 1, prev[j] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = row; }
  return Math.max(0, Math.round((1 - prev[b.length] / a.length) * 100));
}
function cycleGoal() { dailyGoal.value = dailyGoal.value === 10 ? 20 : dailyGoal.value === 20 ? 30 : dailyGoal.value === 30 ? 50 : 10; save(); }
function restartToday() { todayProgress.value = []; learnedToday.value = { ...learnedToday.value, [today]: [] }; save(); }
function isPhraseKnown(phrase) { return masteredPhrases.value.includes(phrase); }
function togglePhrase(phrase) { masteredPhrases.value = isPhraseKnown(phrase) ? masteredPhrases.value.filter(x => x !== phrase) : [...masteredPhrases.value, phrase]; save(); }
</script>

<style lang="scss" scoped>
.page{min-height:100vh;background:#F6F8FC;padding:24rpx 28rpx calc(150rpx + env(safe-area-inset-bottom));box-sizing:border-box;color:#1F3240}.hero{position:relative;overflow:hidden;border-radius:32rpx;padding:32rpx;background:linear-gradient(135deg,#0E76AC,#3FA9B8);color:white;box-shadow:0 16rpx 36rpx rgba(14,118,172,.22)}.hero:after{content:"A";position:absolute;right:20rpx;bottom:-86rpx;font-size:300rpx;font-weight:800;color:rgba(255,255,255,.055);font-family:Georgia}.hero-bird{position:relative;width:136rpx;height:126rpx;display:flex;align-items:flex-end;justify-content:center}.hero-bird:after{content:"";position:absolute;left:50%;bottom:-4rpx;width:92rpx;height:20rpx;margin-left:-46rpx;border-radius:50%;background:radial-gradient(ellipse at center,rgba(4,45,70,.34) 0%,rgba(4,45,70,0) 72%);animation:birdShadow 3.6s ease-in-out infinite}.bird-img{width:132rpx;height:116rpx;transform-origin:50% 92%;animation:birdFloat 3.6s ease-in-out infinite}@keyframes birdFloat{0%,100%{transform:translateY(0) rotate(-1.6deg)}50%{transform:translateY(-9rpx) rotate(1.6deg)}}@keyframes birdShadow{0%,100%{transform:scale(1);opacity:.75}50%{transform:scale(.84);opacity:.4}}.hero-body{display:flex;align-items:flex-start;gap:16rpx}.hero-main{flex:1;min-width:0}.hero-side{width:140rpx;flex:none;display:flex;flex-direction:column;align-items:center;gap:12rpx}.hero-foot{display:flex;justify-content:space-between;align-items:center}.eyebrow{font-size:19rpx;letter-spacing:3rpx;color:#BFE6F2}.hero-day{font-size:20rpx;color:#EAF7FB;padding:5rpx 14rpx;border-radius:20rpx;background:rgba(255,255,255,.16)}.hero-title{display:block;margin-top:22rpx;font-size:38rpx;font-weight:700;letter-spacing:1rpx}.hero-sub{display:block;margin-top:10rpx;color:#D2EAF1;font-size:24rpx}.progress-line{height:10rpx;border-radius:10rpx;background:rgba(255,255,255,.2);margin-top:30rpx;overflow:hidden}.progress-fill{height:100%;border-radius:10rpx;background:#FDE78C;transition:width .2s}.hero-foot{margin-top:14rpx;font-size:21rpx;color:#E2F1F6}.switcher{display:flex;margin:28rpx 0 30rpx;background:#EAF1F7;border-radius:20rpx;padding:7rpx}.switch-item{flex:1;text-align:center;padding:18rpx 4rpx;font-size:24rpx;color:#6B8296;border-radius:14rpx}.switch-item.active{background:white;color:#0E76AC;font-weight:700;box-shadow:0 3rpx 10rpx rgba(38,78,90,.08)}.section-heading{display:flex;align-items:center;justify-content:space-between;margin:6rpx 2rpx 20rpx}.section-title{display:block;font-size:32rpx;font-weight:700}.section-caption{display:block;margin-top:7rpx;color:#8FA1AF;font-size:21rpx}.goal-chip{padding:11rpx 17rpx;border-radius:30rpx;background:#E6F2FA;color:#0E76AC;font-size:21rpx}.word-card,.done-card{background:#fff;border:1rpx solid #ECF1F6;border-radius:28rpx;padding:30rpx;box-shadow:0 12rpx 28rpx rgba(24,63,92,.06)}.word-meta{display:flex;justify-content:space-between;color:#8FA1AF;font-size:20rpx}.rank{letter-spacing:2rpx}.word-pos{color:#0E76AC;background:#E9F3FA;padding:5rpx 14rpx;border-radius:20rpx}.word-en{display:block;margin-top:36rpx;font:700 58rpx Georgia,serif;color:#1D3A47}.word-cn{display:block;margin-top:18rpx;font-size:28rpx;line-height:1.65;color:#426066;white-space:pre-line}.word-detail{margin-top:28rpx;padding:20rpx;border-radius:16rpx;background:#F3F8FB;color:#456267;font-size:23rpx;line-height:1.6}.detail-label{display:block;color:#0E76AC;font-weight:700;margin-bottom:8rpx}.detail-gap{display:block;margin-top:22rpx}.def-line{display:flex;gap:10rpx;margin-top:10rpx}.def-pos{flex:none;color:#0E76AC;font-size:20rpx}.def-text{flex:1;color:#3F5D62;font-size:22rpx;line-height:1.55}.def-empty{display:block;margin-top:8rpx;color:#96A8AA;font-size:21rpx}.example-line{margin-top:14rpx;padding:14rpx;border-radius:12rpx;background:#fff}.example-head{display:flex;gap:12rpx;align-items:flex-start}.example-en{flex:1;color:#1D4247;font:24rpx/1.5 Georgia,serif}.example-play{flex:none;font-size:24rpx}.example-zh{display:block;margin-top:6rpx;color:#7B9092;font-size:21rpx;line-height:1.5}.card-actions{display:flex;gap:14rpx;margin-top:34rpx}.outline-btn,.solid-btn{height:82rpx;display:flex;justify-content:center;align-items:center;border-radius:16rpx;font-size:23rpx}.outline-btn{flex:1;color:#0E76AC;border:1rpx solid #BBDCEF;background:white}.solid-btn{flex:1.5;background:#0E76AC;color:white;font-weight:700}.solid-btn text{margin-left:12rpx}.study-note{display:flex;align-items:flex-start;gap:12rpx;margin:22rpx 5rpx;color:#8FA1AF;font-size:20rpx;line-height:1.55}.note-mark{width:27rpx;height:27rpx;line-height:27rpx;text-align:center;border:1rpx solid #9DB9C2;border-radius:50%;font-size:18rpx;flex:none}.done-card{text-align:center;padding:50rpx 30rpx}.done-mark{display:block;margin:auto;width:80rpx;height:80rpx;line-height:80rpx;border-radius:50%;background:#E6F4EC;color:#3E9E5F;font-size:42rpx}.done-title,.done-sub{display:block}.done-title{margin-top:22rpx;font-size:30rpx;font-weight:700}.done-sub{margin:10rpx 0 25rpx;color:#819699;font-size:22rpx}.phrase-list,.vocab-list{display:flex;flex-direction:column;gap:14rpx}.phrase-card,.vocab-card{display:flex;align-items:center;background:#fff;border:1rpx solid #EDF1F5;border-radius:20rpx;padding:22rpx}.phrase-number{color:#A2B6B5;font:22rpx Georgia;width:52rpx}.phrase-copy{flex:1;min-width:0}.phrase-en{display:block;color:#1A4247;font:700 27rpx Georgia,serif}.phrase-zh{display:block;color:#829699;font-size:21rpx;margin-top:7rpx}.phrase-mark{width:48rpx;height:48rpx;line-height:46rpx;text-align:center;border-radius:50%;border:1rpx solid #CBDAD8;color:#85A09E;font-size:32rpx}.phrase-mark.checked{background:#E7F5EF;border-color:#B8E3D0;color:#3E9E5F;font-size:25rpx}.pager{display:flex;align-items:center;justify-content:space-between;color:#6B898B;font-size:21rpx;padding:24rpx 4rpx}.search-box{height:76rpx;display:flex;align-items:center;background:#fff;border:1rpx solid #E5ECF0;border-radius:18rpx;padding:0 18rpx;margin-bottom:18rpx}.search-icon{font-size:36rpx;color:#6FA8BE;margin-right:10rpx}.search-input{flex:1;font-size:23rpx}.filter-row{display:flex;gap:12rpx;margin:5rpx 0 18rpx}.filter-chip{padding:10rpx 20rpx;border:1rpx solid #DCE8EC;border-radius:24rpx;color:#6E898B;font-size:21rpx}.filter-chip.selected{background:#E6F2FA;color:#0E76AC;border-color:#C2E0F0}.vocab-card{display:block;padding:20rpx 22rpx}.vocab-main{display:flex;align-items:center;gap:13rpx}.vocab-en{font:700 27rpx Georgia,serif;color:#1B4146}.vocab-pos{font-size:19rpx;color:#6FA8BE}.vocab-status{margin-left:auto;color:#9AABAD;font-size:19rpx}.vocab-status.known{color:#3E9E5F}.vocab-cn{display:block;margin-top:9rpx;color:#72888C;font-size:21rpx;line-height:1.5;white-space:pre-line}.vocab-definition{display:block;margin-top:12rpx;padding-top:12rpx;border-top:1rpx solid #EDF1F1;color:#587477;font-size:20rpx}.vocab-action{text-align:right;color:#0E76AC;font-size:20rpx;margin-top:12rpx}.empty{text-align:center;padding:55rpx;color:#91A2A3;font-size:22rpx}.footer{text-align:center;color:#A2B0B0;font-size:18rpx;padding:35rpx 0 5rpx}
.reader-top{display:flex;justify-content:space-between;align-items:center;margin:4rpx 2rpx 20rpx}.back-link{color:#0E76AC;font-size:23rpx}.reader-source{color:#8DA0A2;font-size:20rpx}.reader-card,.news-card,.game-card{background:#fff;border:1rpx solid #E7EEEE;border-radius:24rpx;padding:26rpx;margin-bottom:18rpx}.reader-title{display:block;font-size:34rpx;line-height:1.45;font-weight:700;color:#193D42}.reader-tools{display:flex;gap:24rpx;margin:20rpx 0;padding-bottom:18rpx;border-bottom:1rpx solid #EDF1F1;color:#0E76AC;font-size:22rpx}.reader-paragraph{padding:18rpx 0;border-bottom:1rpx solid #F0F3F2}.reader-en,.reader-zh{display:block;font-size:24rpx;line-height:1.75;color:#304E53}.reader-zh{margin-top:12rpx;color:#0E76AC;background:#EFF6FB;padding:12rpx;border-radius:10rpx}.line-translate{display:block;margin-top:9rpx;text-align:right;color:#0E76AC;font-size:20rpx}.paste-card{margin-top:24rpx}.paste-input{margin-top:18rpx;width:100%;min-height:180rpx;padding:16rpx;box-sizing:border-box;border:1rpx solid #DFE9E7;border-radius:12rpx;font-size:22rpx}.paste-button{margin-top:16rpx;width:100%}.news-list{display:flex;flex-direction:column;gap:14rpx}.news-card{margin:0}.news-source,.news-title,.news-summary,.news-open{display:block}.news-source{font-size:19rpx;color:#0E76AC}.news-title{margin-top:12rpx;font-size:28rpx;line-height:1.45;font-weight:700;color:#23454A}.news-summary{margin-top:10rpx;font-size:21rpx;line-height:1.55;color:#7B9092}.news-open{margin-top:15rpx;text-align:right;color:#0E76AC;font-size:20rpx}.game-card{padding:30rpx}.game-count{display:block;color:#0E76AC;font-size:20rpx}.game-clue{display:block;margin:24rpx 0;font-size:28rpx;line-height:1.6;color:#23454A}.quiz-option{margin-top:12rpx;padding:20rpx;border:1rpx solid #DFE9E7;border-radius:14rpx;color:#32565A;font-size:24rpx}.quiz-option.correct{background:#E7F6EE;border-color:#B9E6D0;color:#3E9E5F}.quiz-option.wrong{background:#FFF0ED;border-color:#F2C9BE;color:#BE5948}.game-next{width:100%;margin-top:23rpx}
.switcher{display:block;white-space:nowrap;overflow:hidden}.switch-item{display:inline-block;min-width:142rpx;box-sizing:border-box}.rating-row{display:flex;gap:12rpx;margin-top:15rpx}.rating{flex:1;box-sizing:border-box;padding:18rpx 8rpx;border-radius:12rpx;font-size:26rpx;text-align:center;white-space:nowrap}.rating.forget{background:#FFF0ED;color:#BD5E4F}.rating.fuzzy{background:#FFF7E4;color:#A47D27}.rating.know{background:#E6F4EC;color:#3E9E5F;font-weight:700}
.reader-en .tappable{color:#0E76AC;border-bottom:1rpx dotted #79AAA2}.reader-actions{display:flex;gap:28rpx;justify-content:flex-end;margin-top:12rpx;color:#0E76AC;font-size:20rpx}.lookup-mask{position:fixed;left:0;top:0;right:0;bottom:0;z-index:90;background:rgba(10,24,26,.08)}.word-lookup{position:sticky;bottom:16rpx;background:#1D3A47;color:white;padding:20rpx;border-radius:18rpx;margin:12rpx 0 20rpx;box-shadow:0 8rpx 25rpx rgba(16,52,55,.2)}.word-lookup.floating{position:fixed;z-index:95;margin:0;bottom:auto;max-height:60vh;overflow-y:auto;box-shadow:0 12rpx 36rpx rgba(9,32,35,.34)}.lookup-head{display:flex;align-items:center;gap:20rpx}.lookup-head text:first-child{margin-right:auto}.lookup-word{font-size:29rpx;font-weight:700}.lookup-phonetic{display:block;margin-top:6rpx;color:#B7D9D5;font-size:20rpx}.lookup-meaning{display:block;margin-top:9rpx;font-size:23rpx;line-height:1.5}.import-actions{display:flex;gap:14rpx;margin-top:18rpx}.import-actions .outline-btn{height:70rpx}.ai-settings{margin-top:22rpx;padding-top:18rpx;border-top:1rpx solid #EDF1F1}.settings-title{display:block;font-weight:700;color:#375A5E;font-size:22rpx;margin-bottom:10rpx}.setting-input{height:72rpx;margin-top:10rpx;padding:0 16rpx;background:#F5F8F7;border-radius:12rpx;font-size:21rpx}.setting-row{display:flex;justify-content:space-between;align-items:center;margin-top:16rpx;color:#557174;font-size:21rpx}.engine-picker{padding:12rpx 16rpx;border:1rpx solid #DCE8EC;border-radius:10rpx;color:#0E76AC}
.scene-card{display:flex;align-items:center;gap:18rpx;margin:24rpx 0 6rpx;padding:18rpx;background:white;border:1rpx solid #E8EEEE;border-radius:22rpx;box-shadow:0 8rpx 20rpx rgba(24,66,68,.05)}.scene-art{width:108rpx;height:108rpx;border-radius:18rpx;background:linear-gradient(145deg,#F8A722,#3E9E5F);display:flex;flex-direction:column;align-items:center;justify-content:center;color:white}.scene-art text:first-child{font-size:43rpx}.scene-art-small{font-size:9rpx;letter-spacing:1rpx}.scene-copy{flex:1}.scene-title{display:block;font-size:27rpx;font-weight:700}.scene-sub{display:block;margin-top:8rpx;color:#829597;font-size:19rpx}.scene-arrow{font-size:40rpx;color:#739491}.scenario-back{display:block;margin:5rpx 0 20rpx}.scenario-group{margin-bottom:22rpx}.scenario-group-title{display:block;margin:5rpx 0 12rpx;color:#668084;font-size:22rpx;font-weight:700}.scenario-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:14rpx}.scenario-tile{padding:12rpx;background:#fff;border:1rpx solid #E6EEEE;border-radius:20rpx;overflow:hidden}.scenario-tile-art{height:132rpx;border-radius:14rpx;display:flex;align-items:center;justify-content:center}.scenario-tile-art text{font-size:64rpx}.scenario-tile-title{display:block;margin:12rpx 4rpx 0;font-size:24rpx;font-weight:700;color:#28474C}.scenario-tile-sub{display:block;margin:5rpx 4rpx 3rpx;color:#8A9C9E;font-size:18rpx}.scenario-hero{height:220rpx;border-radius:24rpx;padding:26rpx;color:white;display:flex;flex-direction:column;justify-content:center;box-sizing:border-box}.scenario-emoji{font-size:55rpx}.scenario-title{font-size:35rpx;font-weight:700;margin-top:4rpx}.scenario-subtitle{font-size:21rpx;color:rgba(255,255,255,.8);margin-top:4rpx}.scenario-dialog{margin-top:20rpx;padding:22rpx;background:white;border:1rpx solid #E7EEEE;border-radius:22rpx}.dialog-heading{display:flex;flex-direction:column;gap:6rpx;padding-bottom:14rpx;border-bottom:1rpx solid #EDF1F1;font-weight:700;color:#35595D}.dialog-heading text+text{font-weight:400;color:#899B9D;font-size:18rpx}.dialog-line{padding:18rpx 0;border-bottom:1rpx solid #F0F3F3}.dialog-en,.dialog-zh{display:block;font-size:24rpx;line-height:1.5}.dialog-en{color:#20464A;font-weight:600}.dialog-zh{margin-top:6rpx;color:#829497;font-size:21rpx}.dialog-actions{display:flex;gap:26rpx;margin-top:12rpx;color:#0E76AC;font-size:20rpx}.speech-result{margin-top:12rpx;padding:12rpx;border-radius:10rpx;background:#EDF7F2;color:#4F7770;font-size:19rpx;display:flex;flex-direction:column;gap:5rpx}.similarity{font-weight:700;color:#3E9E5F}.practice-tip{margin:15rpx 3rpx;color:#87999B;font-size:18rpx;line-height:1.5}
.typing-card{margin-top:12rpx}.typing-meaning{display:block;margin-top:24rpx;color:#779092;font-size:23rpx}.typing-target{display:block;margin:24rpx 0;color:#193D42;font:700 36rpx/1.6 Georgia,serif;word-break:break-word}.typing-input{box-sizing:border-box;width:100%;min-height:110rpx;margin-top:18rpx;padding:20rpx;border:2rpx solid #BBDCEF;border-radius:16rpx;background:#F8FBFA;font:26rpx/1.6 Georgia,serif}.typing-feedback{display:block;min-height:34rpx;margin-top:12rpx;color:#0E76AC;font-size:20rpx}.typing-progress{margin-top:18rpx}
.sync-bar{margin:20rpx 0 0;padding:16rpx 20rpx;border-radius:16rpx;background:#EDF5FB;border:1rpx solid #D6E8F4;display:flex;justify-content:center}.sync-ok{color:#0E76AC;font-size:21rpx}.sync-guest{color:#8A9C9E;font-size:21rpx}
.top-tools{display:flex;gap:14rpx;margin:22rpx 0 0}.tool-button{padding:18rpx 24rpx;border:1rpx solid #BBDCEF;border-radius:16rpx;background:#fff;color:#0E76AC;font-size:22rpx}.primary-tool{background:#0E76AC;border-color:#0E76AC;color:white}
.example-block{margin-top:16rpx;background:linear-gradient(180deg,#F6FBFE,#FFFFFF);border-color:#DCEBF5}.example-block .dialog-heading{color:#0E76AC}.example-block .dialog-en{color:#1B3D4C}
</style>

