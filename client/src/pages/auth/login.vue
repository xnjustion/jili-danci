<template>
  <view class="page">
    <view class="hero">
      <text class="hero-title">账号登录</text>
      <text class="hero-sub">登录后英语学习记录保存在服务器，换设备也能接着学</text>
    </view>

    <view class="gk-card form">
      <view class="tabs">
        <view :class="['tab', mode === 'login' ? 'active' : '']" @tap="switchMode('login')">登录</view>
        <view :class="['tab', mode === 'register' ? 'active' : '']" @tap="switchMode('register')">注册</view>
      </view>

      <input v-model="username" class="field" placeholder="用户名（3-20 位，字母/数字/中文）" maxlength="20" />
      <input v-model="password" class="field" password placeholder="密码（至少 6 位）" maxlength="64" />
      <input v-if="mode === 'register'" v-model="confirm" class="field" password placeholder="再次输入密码" maxlength="64" />

      <view :class="['submit', submitting ? 'disabled' : '']" @tap="submit">
        <text>{{ submitting ? '请稍候…' : (mode === 'login' ? '登录' : '注册并登录') }}</text>
      </view>

      <text class="hint">{{ mode === 'login' ? '忘记密码暂不支持找回，请联系管理员重置。' : '注册成功后自动登录，当前浏览器里的学习进度会并入账号。' }}</text>
    </view>

    <view class="guest">
      <text>不登录也能继续学习，但记录只存在当前浏览器，清缓存或换设备会丢。</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { useUserStore } from '@/store/user';

const user = useUserStore();
const mode = ref('login');
const username = ref('');
const password = ref('');
const confirm = ref('');
const submitting = ref(false);

function switchMode(next) {
  mode.value = next;
  confirm.value = '';
}

function toast(title) {
  uni.showToast({ title, icon: 'none', duration: 2200 });
}

async function submit() {
  if (submitting.value) return;
  const name = username.value.trim();
  if (name.length < 3) return toast('用户名至少 3 位');
  if (password.value.length < 6) return toast('密码至少 6 位');
  if (mode.value === 'register' && password.value !== confirm.value) return toast('两次输入的密码不一致');

  submitting.value = true;
  try {
    await user.loginAccount({ username: name, password: password.value, register: mode.value === 'register' });
    uni.showToast({ title: mode.value === 'register' ? '注册成功' : '登录成功', icon: 'success' });
    setTimeout(() => {
      const pages = getCurrentPages();
      if (pages.length > 1) uni.navigateBack();
      else uni.reLaunch({ url: '/pages/mine/mine' });
    }, 800);
  } catch (e) {
    toast(e.message || '操作失败，请稍后再试');
  } finally {
    submitting.value = false;
  }
}
</script>

<style lang="scss" scoped>
.page {
  padding: 24rpx;
}

.hero {
  padding: 20rpx 8rpx 28rpx;
  display: flex;
  flex-direction: column;

  .hero-title {
    font-size: 40rpx;
    font-weight: 700;
    color: #1f2430;
  }

  .hero-sub {
    margin-top: 10rpx;
    font-size: 24rpx;
    color: #8a94a6;
    line-height: 1.6;
  }
}

.form {
  padding: 20rpx 28rpx 32rpx;
}

.tabs {
  display: flex;
  background: #f4f6fa;
  border-radius: 16rpx;
  padding: 6rpx;
  margin-bottom: 24rpx;

  .tab {
    flex: 1;
    text-align: center;
    padding: 16rpx 0;
    font-size: 28rpx;
    color: #6b7484;
    border-radius: 12rpx;
  }

  .active {
    background: #ffffff;
    color: #0E76AC;
    font-weight: 600;
    box-shadow: 0 4rpx 12rpx rgba(14, 118, 172, 0.12);
  }
}

.field {
  height: 88rpx;
  border: 1rpx solid #E6EAF2;
  border-radius: 16rpx;
  padding: 0 24rpx;
  margin-bottom: 20rpx;
  font-size: 28rpx;
  background: #FBFCFE;
}

.submit {
  margin-top: 8rpx;
  height: 92rpx;
  border-radius: 16rpx;
  background: linear-gradient(135deg, #0E76AC, #3FA9B8);
  display: flex;
  align-items: center;
  justify-content: center;

  text {
    color: #ffffff;
    font-size: 30rpx;
    font-weight: 600;
    letter-spacing: 2rpx;
  }

  &.disabled {
    opacity: 0.6;
  }
}

.hint {
  display: block;
  margin-top: 20rpx;
  font-size: 22rpx;
  color: #9aa3b2;
  line-height: 1.6;
}

.guest {
  margin-top: 28rpx;
  padding: 0 8rpx;
  font-size: 22rpx;
  color: #9aa3b2;
  line-height: 1.7;
}
</style>
