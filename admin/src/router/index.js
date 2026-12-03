import { createRouter, createWebHashHistory } from 'vue-router';

const routes = [
  {
    path: '/login',
    component: () => import('../views/Login.vue'),
    meta: { public: true }
  },
  {
    path: '/',
    component: () => import('../views/Layout.vue'),
    redirect: '/dashboard',
    children: [
      { path: 'dashboard', name: '仪表盘', component: () => import('../views/Dashboard.vue') },
      { path: 'fault', name: '故障码管理', component: () => import('../views/Fault.vue') },
      { path: 'doc', name: '资料管理', component: () => import('../views/Doc.vue') },
      { path: 'electric', name: '电工', component: () => import('../views/Electric.vue') },
      { path: 'brand', name: '品牌资料', component: () => import('../views/Brand.vue') },
      { path: 'material', name: '工控资料', component: () => import('../views/Material.vue') },
      { path: 'config', name: '系统配置', component: () => import('../views/Config.vue') },
      { path: 'feedback', name: '用户反馈', component: () => import('../views/Feedback.vue') },
      { path: 'ledger', name: '工单台账', component: () => import('../views/Ledger.vue') },
      { path: 'history', name: '计算记录', component: () => import('../views/History.vue') }
    ]
  }
];

const router = createRouter({
  history: createWebHashHistory(),
  routes
});

// 登录守卫：未登录一律跳登录页
router.beforeEach((to) => {
  const token = localStorage.getItem('admin_token');
  if (!to.meta.public && !token) return '/login';
  if (to.path === '/login' && token) return '/';
  return true;
});

export default router;
