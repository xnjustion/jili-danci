<template>
  <view class="page">
    <view class="profile">
      <view class="avatar">
        <image class="avatar-img" src="/static/brand/avatar-bird.png" mode="aspectFit"></image>
      </view>
      <view class="profile-info">
        <text class="nick">{{ user.isAccount ? user.accountName : '访客模式' }}</text>
        <text class="sub">{{ user.isAccount ? '账号：' + user.account.username : '登录后学习记录可跨设备同步' }}</text>
      </view>
      <view class="profile-badge" v-if="user.isAccount">
        <text class="badge-text">已登录</text>
      </view>
      <view class="profile-badge login-badge" v-else @tap="goLogin">
        <text class="badge-text">去登录</text>
      </view>
    </view>

    <view class="gk-card menu">
      <view class="menu-item" v-if="!user.isAccount" @tap="goLogin">
        <u-icon name="account" color="#0E76AC" size="20"></u-icon>
        <text class="menu-name">登录 / 注册</text>
        <text class="menu-desc">学习记录跨设备同步</text>
        <u-icon name="arrow-right" color="#C0C6D2" size="14"></u-icon>
      </view>
      <view class="menu-item" v-for="m in menus" :key="m.url" @tap="go(m.url)">
        <u-icon :name="m.icon" color="#0E76AC" size="20"></u-icon>
        <text class="menu-name">{{ m.name }}</text>
        <text class="menu-desc">{{ m.desc }}</text>
        <u-icon name="arrow-right" color="#C0C6D2" size="14"></u-icon>
      </view>
      <view class="menu-item" v-if="user.isAccount" @tap="logoutAccount">
        <u-icon name="close-circle" color="#E05B5B" size="20"></u-icon>
        <text class="menu-name">退出登录</text>
        <text class="menu-desc">{{ user.account.username }}</text>
        <u-icon name="arrow-right" color="#C0C6D2" size="14"></u-icon>
      </view>
    </view>

    <view class="gk-card about">
      <view class="about-row">
        <text class="about-label">联系方式</text>
        <text class="about-value">{{ user.contact || '暂未配置' }}</text>
      </view>
      <view class="about-row">
        <text class="about-label">版本</text>
        <text class="about-value">v1.0.0</text>
      </view>
    </view>

    <view class="footer-tip">
      <text>{{ user.disclaimer }}</text>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue';
import { useUserStore } from '@/store/user';

const user = useUserStore();

const shortId = computed(() => {
  const id = user.openid || '';
  return id ? `${id.slice(0, 6)}…${id.slice(-4)}` : '';
});

const menus = [
  { name: '反馈建议', desc: '告诉我们缺什么', icon: 'chat', url: '/pages/feedback/index' },
  { name: '关于我们', desc: '产品说明', icon: 'info-circle', url: '/pages/about/index' },
  { name: '免责声明', desc: '使用须知', icon: 'error-circle', url: '/pages/disclaimer/index' }
];

function go(url) {
  if (!url) return;
  uni.navigateTo({ url });
}

function goLogin() {
  uni.navigateTo({ url: '/pages/auth/login' });
}

function logoutAccount() {
  uni.showModal({
    title: '退出登录',
    content: '退出后学习记录仍保存在服务器，重新登录即可继续。',
    success: (res) => {
      if (!res.confirm) return;
      user.logoutAccount();
      uni.showToast({ title: '已退出登录', icon: 'none' });
    }
  });
}
</script>

<style lang="scss" scoped>
.page {
  padding: 24rpx 24rpx calc(150rpx + env(safe-area-inset-bottom));
}

.profile {
  display: flex;
  align-items: center;
  gap: 24rpx;
  padding: 36rpx 30rpx;
  background: linear-gradient(135deg, #FFFFFF 0%, #EAF3FA 100%);
  border-radius: 28rpx;

  .avatar {
    width: 108rpx;
    height: 108rpx;
    border-radius: 54rpx;
    background: linear-gradient(135deg, #E9F5FC, #D3EAF7);
    border: 2rpx solid #CBE4F4;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;

    .avatar-img {
      width: 94rpx;
      height: 94rpx;
    }
  }

  .profile-info {
    flex: 1;
    display: flex;
    flex-direction: column;

    .nick {
      font-size: 34rpx;
      font-weight: 700;
      color: #1F3240;
    }

    .sub {
      margin-top: 8rpx;
      font-size: 22rpx;
      color: #8A94A6;
    }
  }

  .profile-badge {
    background: rgba(62, 158, 95, 0.12);
    border-radius: 100rpx;
    padding: 6rpx 18rpx;

    .badge-text {
      font-size: 22rpx;
      color: #3E9E5F;
    }
  }

  .login-badge {
    background: rgba(14, 118, 172, 0.1);

    .badge-text {
      color: #0E76AC;
    }
  }
}

.menu {
  margin-top: 24rpx;
  padding: 8rpx 28rpx;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 18rpx;
  padding: 26rpx 0;
  border-bottom: 1rpx solid #f2f4f8;

  &:last-child {
    border-bottom: none;
  }

  .menu-name {
    font-size: 28rpx;
    color: #1f2430;
    font-weight: 500;
  }

  .menu-desc {
    flex: 1;
    text-align: right;
    font-size: 22rpx;
    color: #9aa3b2;
  }
}

.about {
  margin-top: 24rpx;

  .about-row {
    display: flex;
    justify-content: space-between;
    padding: 16rpx 0;
    border-bottom: 1rpx solid #f7f8fa;

    &:last-child {
      border-bottom: none;
    }

    .about-label {
      font-size: 26rpx;
      color: #5c667a;
      flex: none;
      margin-right: 24rpx;
    }

    .about-value {
      flex: 1;
      min-width: 0;
      font-size: 24rpx;
      color: #1f2430;
      text-align: right;
      line-height: 1.5;
      word-break: break-all;
    }
  }
}

.footer-tip {
  margin-top: 30rpx;
  padding: 0 8rpx;
  font-size: 22rpx;
  color: #9aa3b2;
  line-height: 1.7;
}
</style>
