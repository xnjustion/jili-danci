<template>
  <div class="page-container">
    <el-card shadow="never">
      <div class="toolbar">
        <span style="color: #606266; font-size: 14px">
          小程序端只读这些配置，修改保存后用户重新进入小程序即可看到最新内容
        </span>
        <el-button type="success" style="margin-left: auto" @click="openCreate">新增配置</el-button>
      </div>

      <el-table v-loading="loading" :data="rows" stripe border>
        <el-table-column prop="config_key" label="配置键" width="180" />
        <el-table-column prop="config_value" label="配置值" min-width="280" show-overflow-tooltip />
        <el-table-column prop="remark" label="说明" min-width="160" show-overflow-tooltip />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑配置' : '新增配置'" width="560px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="配置键" prop="config_key">
          <el-input v-model="form.config_key" :disabled="!!form.id" placeholder="如：notice" />
        </el-form-item>
        <el-form-item label="配置值" prop="config_value">
          <el-input v-model="form.config_value" type="textarea" :rows="6" placeholder="支持多行文本" />
        </el-form-item>
        <el-form-item label="说明" prop="remark">
          <el-input v-model="form.remark" placeholder="给管理员看的备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { configList, configSave, configRemove } from '../api';

const loading = ref(false);
const rows = ref([]);

async function fetchList() {
  loading.value = true;
  try {
    rows.value = await configList();
  } finally {
    loading.value = false;
  }
}

const dialogVisible = ref(false);
const saving = ref(false);
const formRef = ref(null);
const form = reactive({ id: null, config_key: '', config_value: '', remark: '' });

const rules = {
  config_key: [{ required: true, message: '请输入配置键', trigger: 'blur' }],
  config_value: [{ required: true, message: '请输入配置值', trigger: 'blur' }]
};

function openCreate() {
  Object.assign(form, { id: null, config_key: '', config_value: '', remark: '' });
  dialogVisible.value = true;
}

function openEdit(row) {
  Object.assign(form, {
    id: row.id,
    config_key: row.config_key,
    config_value: row.config_value,
    remark: row.remark
  });
  dialogVisible.value = true;
}

async function handleSave() {
  await formRef.value.validate();
  saving.value = true;
  try {
    await configSave({
      key: form.config_key,
      value: form.config_value,
      remark: form.remark
    });
    ElMessage.success('配置已保存');
    dialogVisible.value = false;
    fetchList();
  } finally {
    saving.value = false;
  }
}

async function handleDelete(row) {
  await ElMessageBox.confirm(`确定删除配置「${row.config_key}」吗？`, '删除确认', {
    type: 'warning'
  });
  await configRemove(row.config_key);
  ElMessage.success('已删除');
  fetchList();
}

onMounted(fetchList);
</script>
