<template>
  <view class="page">
    <view class="head">
      <view class="logo">
        <image class="logo-img" src="/static/brand/avatar-bird.png" mode="aspectFit"></image>
      </view>
      <text class="name">叽里单词</text>
      <text class="slogan">每日英语学习助手</text>
    </view>

    <view class="gk-card block">
      <view class="gk-section-title"><text class="title">这个工具能做什么</text></view>
      <view class="feature" v-for="f in features" :key="f.name">
        <text class="feature-name">{{ f.name }}</text>
        <text class="feature-desc">{{ f.desc }}</text>
      </view>
    </view>

    <view class="gk-card block">
      <view class="gk-section-title"><text class="title">产品信息</text></view>
      <view class="row">
        <text class="row-label">版本</text>
        <text class="row-value">v1.0.0</text>
      </view>
      <view class="row">
        <text class="row-label">技术栈</text>
        <text class="row-value">UniApp Vue3 + Express + MySQL</text>
      </view>
      <view class="row">
        <text class="row-label">联系方式</text>
        <text class="row-value">{{ user.contact || '暂未配置' }}</text>
      </view>
    </view>

    <view class="gk-card block">
      <view class="gk-section-title"><text class="title">反馈与建议</text></view>
      <text class="block-text">发现词表有误、缺少释义或功能问题，欢迎直接反馈，我们会核对词源后更新。</text>
      <view class="btn-row">
        <u-button type="primary" plain shape="circle" text="去反馈" @click="goFeedback"></u-button>
        <u-button shape="circle" text="查看免责声明" @click="goDisclaimer"></u-button>
      </view>
    </view>
  </view>
</template>

<script setup>
import { useUserStore } from '@/store/user';

const user = useUserStore();

const features = [
  { name: '分级词库', desc: '考纲、新概念分册与公共英语三级等多套词表，可自由切换每日学习词库' },
  { name: '每日词卡', desc: '按遗忘节奏安排新词与复习，支持记一词自动抽下一词' },
  { name: '跟打与新闻', desc: '英文跟打练习、新闻阅读与常用词组积累' },
  { name: '进度同步', desc: '登录后学习记录跨设备保存，按词库分别累计掌握情况' }
];

function goFeedback() {
  uni.navigateTo({ url: '/pages/feedback/index' });
}

function goDisclaimer() {
  uni.navigateTo({ url: '/pages/disclaimer/index' });
}
</script>

<style lang="scss" scoped>
.page {
  padding: 24rpx;
}

.head {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 50rpx 0 30rpx;

  .logo {
    width: 132rpx;
    height: 132rpx;
    border-radius: 36rpx;
    background: linear-gradient(135deg, #E9F5FC, #CFE7F6);
    border: 2rpx solid #C6E0F2;
    display: flex;
    align-items: center;
    justify-content: center;

    .logo-img {
      width: 118rpx;
      height: 118rpx;
    }
  }

  .name {
    margin-top: 20rpx;
    font-size: 38rpx;
    font-weight: 700;
    color: #1f2430;
  }

  .slogan {
    margin-top: 8rpx;
    font-size: 24rpx;
    color: #8a94a6;
  }
}

.block {
  margin-bottom: 24rpx;

  .feature {
    padding: 16rpx 0;
    border-bottom: 1rpx solid #f7f8fa;

    &:last-child {
      border-bottom: none;
    }

    .feature-name {
      font-size: 28rpx;
      font-weight: 600;
      color: #1f2430;
    }

    .feature-desc {
      display: block;
      margin-top: 6rpx;
      font-size: 23rpx;
      color: #8a94a6;
      line-height: 1.6;
    }
  }

  .row {
    display: flex;
    justify-content: space-between;
    padding: 16rpx 0;
    border-bottom: 1rpx solid #f7f8fa;

    &:last-child {
      border-bottom: none;
    }

    .row-label {
      font-size: 25rpx;
      color: #5c667a;
    }

    .row-value {
      font-size: 24rpx;
      color: #1f2430;
    }
  }

  .block-text {
    font-size: 25rpx;
    color: #3b4252;
    line-height: 1.8;
  }

  .btn-row {
    margin-top: 26rpx;
    display: flex;
    flex-direction: column;
    gap: 18rpx;
  }
}
</style>
