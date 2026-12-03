<template>
  <view class="page">
    <view class="gk-card form">
      <view class="form-title">说说你遇到的问题</view>
      <view class="form-sub">缺哪个词、哪条释义或例句有误、哪里不好用，都可以直接写给我们</view>
      <textarea
        class="input"
        :value="content"
        placeholder="例如：希望增加某套词表；这个单词的释义或音标需要核对"
        :maxlength="1000"
        auto-height
        @input="onInput"
      />
      <view class="counter">
        <text class="gk-muted">{{ content.length }}/1000</text>
      </view>
      <u-button type="primary" shape="circle" text="提交反馈" @click="submit"></u-button>
    </view>

    <view class="gk-card contact">
      <view class="gk-section-title"><text class="title">也可以直接联系</text></view>
      <text class="contact-text">{{ user.contact || '联系方式暂未配置' }}</text>
    <text class="tip">提交的反馈仅用于产品改进，不会公开展示。</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import api from '@/api';
import { useUserStore } from '@/store/user';

const user = useUserStore();
const content = ref('');
const submitting = ref(false);

function onInput(e) {
  content.value = e.detail.value;
}

async function submit() {
  if (!content.value.trim()) {
    uni.showToast({ title: '请先填写反馈内容', icon: 'none' });
    return;
  }
  if (submitting.value) return;
  submitting.value = true;
  try {
    await user.ensureLogin();
    await api.feedbackCreate(content.value.trim());
    content.value = '';
    uni.showModal({
      title: '提交成功',
      content: '感谢反馈！我们会尽快处理并在后续版本中体现。',
      showCancel: false
    });
  } catch (e) {
    /* 拦截器已提示具体原因 */
  } finally {
    submitting.value = false;
  }
}
</script>

<style lang="scss" scoped>
.page {
  padding: 24rpx;
}

.form {
  .form-title {
    font-size: 32rpx;
    font-weight: 700;
    color: #1f2430;
  }

  .form-sub {
    margin-top: 10rpx;
    font-size: 23rpx;
    color: #8a94a6;
    line-height: 1.6;
  }

  .input {
    margin-top: 24rpx;
    width: 100%;
    min-height: 280rpx;
    padding: 24rpx;
    background: #f7f9fc;
    border-radius: 16rpx;
    font-size: 26rpx;
    color: #1f2430;
    line-height: 1.7;
    box-sizing: border-box;
  }

  .counter {
    text-align: right;
    padding: 10rpx 4rpx 20rpx;
  }
}

.contact {
  margin-top: 24rpx;

  .contact-text {
    font-size: 27rpx;
    color: #1f2430;
  }

  .tip {
    display: block;
    margin-top: 16rpx;
    font-size: 22rpx;
    color: #9aa3b2;
  }
}
</style>
