/**
 * 用户状态：令牌、openid、系统配置（公告/联系方式/免责声明）
 * 登录逻辑：uni.login 拿 code -> 后端换 openid -> 存令牌
 */
import { defineStore } from 'pinia';
import api from '@/api';
import { getToken, setToken } from '@/utils/request';

const OPENID_KEY = 'gk_openid';
const ACCOUNT_KEY = 'gk_account';
const ENGLISH_PROGRESS_KEY = 'gongkong_english_progress_v1';
const ENGLISH_LIBRARY_KEY = 'gongkong_english_library_name';

function readAccount() {
  try {
    return uni.getStorageSync(ACCOUNT_KEY) || null;
  } catch (e) {
    return null;
  }
}

function getCode() {
  return new Promise((resolve) => {
    uni.login({
      provider: 'weixin',
      success: (res) => resolve(res.code || `dev-${Date.now()}`),
      // H5 或工具里没有 code 时，用时间戳兜底，方便本地调试
      fail: () => resolve(`dev-${Date.now()}`)
    });
  });
}

export const useUserStore = defineStore('user', {
  state: () => ({
    token: getToken(),
    openid: '',
    account: readAccount(),
    config: {
      notice: '',
      home_text: '叽里单词 · 每日英语学习助手',
      contact: '',
      disclaimer: '本小程序内容仅供现场参考，实际操作请以设备厂家手册为准。'
    },
    loading: false
  }),

  getters: {
    isLogin: (state) => !!state.token,
    isAccount: (state) => !!(state.account && state.account.username),
    accountName: (state) => (state.account && (state.account.nickname || state.account.username)) || '',
    notice: (state) => state.config.notice,
    contact: (state) => state.config.contact,
    disclaimer: (state) => state.config.disclaimer
  },

  actions: {
    async ensureLogin(force = false) {
      if (this.token && !force) return this.token;
      if (this.loading) return this.token;
      this.loading = true;
      try {
        const code = await getCode();
        const data = await api.login(code);
        this.token = data.token;
        this.openid = data.openid;
        setToken(data.token);
        uni.setStorageSync(OPENID_KEY, data.openid);
        return this.token;
      } finally {
        this.loading = false;
      }
    },

    async loadConfig() {
      try {
        const data = await api.configAll();
        this.config = { ...this.config, ...(data || {}) };
      } catch (e) {
        /* 公告拉不到不影响使用 */
      }
    },

    /** 用户名 + 密码登录（register=true 时先注册再登录） */
    async loginAccount({ username, password, register = false }) {
      const payload = { username, password };
      const data = register ? await api.appRegister(payload) : await api.appLogin(payload);
      this.token = data.token;
      this.openid = data.openid;
      setToken(data.token);
      this.account = data.user || { username };
      uni.setStorageSync(ACCOUNT_KEY, this.account);
      uni.setStorageSync(OPENID_KEY, data.openid);
      await this.mergeLocalProgress();
      return data;
    },

    /** 把当前浏览器里的英语学习进度并入账号（只在登录后调用一次） */
    async mergeLocalProgress() {
      try {
        const progress = uni.getStorageSync(ENGLISH_PROGRESS_KEY);
        if (!progress || typeof progress !== 'object') return;
        await api.mergeProgress({
          progress,
          libraryName: uni.getStorageSync(ENGLISH_LIBRARY_KEY) || ''
        });
      } catch (e) {
        /* 合并失败不阻断登录，下次学习仍会继续往账号同步 */
      }
    },

    logoutAccount() {
      this.logout();
      this.account = null;
      uni.removeStorageSync(ACCOUNT_KEY);
    },

    logout() {
      this.token = '';
      this.openid = '';
      setToken('');
      uni.removeStorageSync(OPENID_KEY);
    }
  }
});

export default useUserStore;
