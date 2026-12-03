<script>
import { useUserStore } from '@/store/user';

export default {
  onLaunch() {
    // 启动即登录 + 拉取公告，失败不阻塞进入首页
    const user = useUserStore();
    user.ensureLogin().catch(() => {});
    user.loadConfig().catch(() => {});
  },
  onShow() {},
  onHide() {}
};
</script>

<style lang="scss">
/* uview-plus 全局样式 */
@import 'uview-plus/index.scss';

page {
  background-color: #F6F8FC;
  color: #1F3240;
  font-size: 28rpx;
  font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

/* 统一卡片与区块，页面里就不用反复写 */
.gk-card {
  background: #ffffff;
  border-radius: 28rpx;
  padding: 28rpx;
  box-shadow: 0 8rpx 28rpx rgba(14, 118, 172, 0.08);
}

.gk-section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8rpx 4rpx 20rpx;

  .title {
    font-size: 32rpx;
    font-weight: 600;
    color: #1F3240;
  }

  .more {
    font-size: 24rpx;
    color: #8A94A6;
  }
}

.gk-muted {
  color: #8A94A6;
  font-size: 24rpx;
}

/* #ifdef H5 */
/* ---------- PC 宽屏适配 ----------
   manifest 里把 rpxCalcMaxDeviceWidth 定到 750，屏幕宽于 750px 时 1rpx = 1px，
   所以宽屏下页面按 750 设计稿等比呈现，这里再把整页居中限宽，避免 1920 屏上铺成一条。
   768px 以下（手机 / 平板竖屏）完全保持原来的移动端版式。 */
@media screen and (min-width: 768px) {
  html,
  body {
    background: #eceff3;
  }

  .page {
    max-width: 1120px;
    margin-left: auto;
    margin-right: auto;
    min-height: calc(100vh - 44px);
  }

  /* H5 顶部导航条与底部 tabBar 同样居中限宽，跟页面壳对齐 */
  .uni-page-head,
  .uni-tabbar {
    left: 0 !important;
    right: 0 !important;
    width: 100% !important;
    max-width: 1120px;
    margin-left: auto !important;
    margin-right: auto !important;
    transform: none;
  }
}

/* 超宽屏（≥1440px）给页面壳再放宽一点，内容区不显得局促 */
@media screen and (min-width: 1440px) {
  .page {
    max-width: 1280px;
  }

  .uni-page-head,
  .uni-tabbar {
    max-width: 1280px;
  }
}
/* #endif */</style>
