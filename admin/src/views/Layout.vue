<template>
  <el-container style="height: 100%">
    <el-aside width="210px" class="layout-aside">
      <div class="logo-box">工控助手</div>
      <el-menu
        :default-active="activeMenu"
        background-color="#1f2d3d"
        text-color="#bfcbd9"
        active-text-color="#409eff"
        router
      >
        <el-menu-item index="/dashboard">
          <el-icon><DataAnalysis /></el-icon>
          <span>仪表盘</span>
        </el-menu-item>
        <el-menu-item index="/fault">
          <el-icon><Warning /></el-icon>
          <span>故障码管理</span>
        </el-menu-item>
        <el-menu-item index="/doc">
          <el-icon><Document /></el-icon>
          <span>资料管理</span>
        </el-menu-item>
        <el-menu-item index="/electric">
          <el-icon><Tools /></el-icon>
          <span>电工</span>
        </el-menu-item>
        <el-menu-item index="/brand">
          <el-icon><Collection /></el-icon>
          <span>品牌资料</span>
        </el-menu-item>
        <el-menu-item index="/material">
          <el-icon><FolderOpened /></el-icon>
          <span>工控资料</span>
        </el-menu-item>
        <el-menu-item index="/config">
          <el-icon><Setting /></el-icon>
          <span>系统配置</span>
        </el-menu-item>
        <el-menu-item index="/feedback">
          <el-icon><ChatDotRound /></el-icon>
          <span>用户反馈</span>
        </el-menu-item>
        <el-menu-item index="/ledger">
          <el-icon><Notebook /></el-icon>
          <span>工单台账</span>
        </el-menu-item>
        <el-menu-item index="/history">
          <el-icon><Histogram /></el-icon>
          <span>计算记录</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="layout-header" height="56px">
        <div style="font-size: 15px; color: #606266">{{ currentTitle }}</div>
        <el-dropdown @command="handleCommand">
          <span style="display: flex; align-items: center; gap: 8px; cursor: pointer">
            <el-avatar :size="30" style="background: #1f6feb">
              {{ adminName.charAt(0).toUpperCase() }}
            </el-avatar>
            <span style="font-size: 14px; color: #303133">{{ adminName }}</span>
            <el-icon><ArrowDown /></el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="password">修改密码</el-dropdown-item>
              <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </el-header>

      <el-main style="background: #f0f2f5; padding: 0">
        <router-view />
      </el-main>
    </el-container>
  </el-container>

  <!-- 修改密码 -->
  <el-dialog v-model="pwdVisible" title="修改密码" width="420px">
    <el-form ref="pwdFormRef" :model="pwdForm" :rules="pwdRules" label-width="90px">
      <el-form-item label="原密码" prop="old_password">
        <el-input v-model="pwdForm.old_password" type="password" show-password />
      </el-form-item>
      <el-form-item label="新密码" prop="new_password">
        <el-input v-model="pwdForm.new_password" type="password" show-password />
      </el-form-item>
      <el-form-item label="确认密码" prop="confirm_password">
        <el-input v-model="pwdForm.confirm_password" type="password" show-password />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="pwdVisible = false">取消</el-button>
      <el-button type="primary" :loading="pwdLoading" @click="submitPassword">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { changePassword } from '../api';

const route = useRoute();
const router = useRouter();

const adminName = localStorage.getItem('admin_name') || 'admin';
const activeMenu = computed(() => route.path);
const currentTitle = computed(() => route.name || '仪表盘');

function handleCommand(command) {
  if (command === 'logout') {
    ElMessageBox.confirm('确定要退出登录吗？', '提示', { type: 'warning' }).then(() => {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_name');
      router.push('/login');
    });
  } else if (command === 'password') {
    pwdVisible.value = true;
  }
}

// ===== 修改密码 =====
const pwdVisible = ref(false);
const pwdLoading = ref(false);
const pwdFormRef = ref(null);
const pwdForm = reactive({ old_password: '', new_password: '', confirm_password: '' });

const pwdRules = {
  old_password: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  new_password: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '新密码至少 6 位', trigger: 'blur' }
  ],
  confirm_password: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== pwdForm.new_password) callback(new Error('两次输入的密码不一致'));
        else callback();
      },
      trigger: 'blur'
    }
  ]
};

async function submitPassword() {
  await pwdFormRef.value.validate();
  pwdLoading.value = true;
  try {
    await changePassword({
      old_password: pwdForm.old_password,
      new_password: pwdForm.new_password
    });
    ElMessage.success('密码已修改，下次登录请使用新密码');
    pwdVisible.value = false;
    pwdForm.old_password = '';
    pwdForm.new_password = '';
    pwdForm.confirm_password = '';
  } finally {
    pwdLoading.value = false;
  }
}
</script>
