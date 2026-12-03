<template>
  <view class="page">
    <view class="gk-card block">
      <view class="gk-section-title"><text class="title">免责声明</text></view>
      <text class="text">{{ user.disclaimer }}</text>
    </view>

    <view class="gk-card block">
      <view class="gk-section-title"><text class="title">具体说明</text></view>
      <text class="text" v-for="(item, i) in items" :key="i">{{ i + 1 }}. {{ item }}</text>
    </view>

    <view class="footer">
      <text class="footer-text">继续使用本小程序，视为您已阅读并同意以上说明。</text>
    </view>
  </view>
</template>

<script setup>
import { useUserStore } from '@/store/user';

const user = useUserStore();

const items = [
  '词表释义、音标与例句来自公开词库整理，可能因版本、机型批次与地区差异存在出入，具体以权威词典和考试大纲为准。',
  '本工具提供的是记忆与复习辅助，不代表任何考试的官方范围或押题结果。',
  '用户自行导入的单词与学习进度仅保存在本服务中，请自行定期备份，因未备份导致的数据丢失本产品不承担责任。',
  '本小程序不提供任何仿真、参数修改或远程控制功能，不对用户的学习结果承担责任。'
];
</script>

<style lang="scss" scoped>
.page {
  padding: 24rpx;
}

.block {
  margin-bottom: 24rpx;

  .text {
    display: block;
    font-size: 26rpx;
    color: #3b4252;
    line-height: 1.9;
    margin-bottom: 12rpx;
  }
}

.footer {
  padding: 10rpx 8rpx 40rpx;

  .footer-text {
    font-size: 22rpx;
    color: #9aa3b2;
  }
}
</style>
