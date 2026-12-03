<template>
  <div class="page-container">
    <el-card shadow="never">
      <!-- 筛选栏 -->
      <div class="toolbar">
        <el-input
          v-model="query.keyword"
          placeholder="故障码 / 名称 / 解释"
          clearable
          style="width: 240px"
          @keyup.enter="handleSearch"
        />
        <el-input v-model="query.brand" placeholder="品牌" clearable style="width: 150px" />
        <el-select v-model="query.type" placeholder="设备类型" clearable style="width: 150px">
          <el-option v-for="t in typeOptions" :key="t" :label="t" :value="t" />
        </el-select>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
        <el-button type="success" style="margin-left: auto" @click="openCreate">新增故障码</el-button>
      </div>

      <!-- 列表 -->
      <el-table v-loading="loading" :data="rows" stripe border style="width: 100%">
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="brand" label="品牌" width="110" />
        <el-table-column prop="type" label="类型" width="100" />
        <el-table-column prop="code" label="故障码" width="120" />
        <el-table-column prop="title" label="故障名称" min-width="160" show-overflow-tooltip />
        <el-table-column prop="create_time" label="创建时间" width="180" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-bar">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.page_size"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="fetchList"
          @current-change="fetchList"
        />
      </div>
    </el-card>

    <!-- 新增 / 编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑故障码' : '新增故障码'" width="640px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="品牌" prop="brand">
              <el-input v-model="form.brand" placeholder="如：三菱" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="设备类型" prop="type">
              <el-select v-model="form.type" style="width: 100%">
                <el-option v-for="t in typeOptions" :key="t" :label="t" :value="t" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="故障码" prop="code">
              <el-input v-model="form.code" placeholder="如：E.OC1" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="故障名称" prop="title">
              <el-input v-model="form.title" placeholder="如：加速中过流" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="故障解释" prop="desc">
          <el-input v-model="form.desc" type="textarea" :rows="4" placeholder="这个故障码代表什么" />
        </el-form-item>
        <el-form-item label="解决方法" prop="solve">
          <el-input
            v-model="form.solve"
            type="textarea"
            :rows="5"
            placeholder="现场排查步骤，建议按 1. 2. 3. 编写"
          />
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
import { faultList, faultCreate, faultUpdate, faultRemove } from '../api';

const typeOptions = ['变频器', '伺服', 'PLC'];

const loading = ref(false);
const rows = ref([]);
const total = ref(0);
const query = reactive({ keyword: '', brand: '', type: '', page: 1, page_size: 10 });

async function fetchList() {
  loading.value = true;
  try {
    const data = await faultList(query);
    rows.value = data.list;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  query.page = 1;
  fetchList();
}

function handleReset() {
  query.keyword = '';
  query.brand = '';
  query.type = '';
  query.page = 1;
  fetchList();
}

// ===== 弹窗 =====
const dialogVisible = ref(false);
const saving = ref(false);
const formRef = ref(null);
const form = reactive({
  id: null,
  brand: '',
  type: '变频器',
  code: '',
  title: '',
  desc: '',
  solve: ''
});

const rules = {
  brand: [{ required: true, message: '请输入品牌', trigger: 'blur' }],
  type: [{ required: true, message: '请选择设备类型', trigger: 'change' }],
  code: [{ required: true, message: '请输入故障码', trigger: 'blur' }],
  title: [{ required: true, message: '请输入故障名称', trigger: 'blur' }]
};

function openCreate() {
  Object.assign(form, { id: null, brand: '', type: '变频器', code: '', title: '', desc: '', solve: '' });
  dialogVisible.value = true;
}

function openEdit(row) {
  Object.assign(form, { ...row });
  dialogVisible.value = true;
}

async function handleSave() {
  await formRef.value.validate();
  saving.value = true;
  try {
    if (form.id) {
      await faultUpdate(form.id, { ...form });
      ElMessage.success('已保存');
    } else {
      await faultCreate({ ...form });
      ElMessage.success('故障码已添加');
    }
    dialogVisible.value = false;
    fetchList();
  } finally {
    saving.value = false;
  }
}

async function handleDelete(row) {
  await ElMessageBox.confirm(
    `确定删除故障码「${row.code} ${row.title}」吗？相关用户收藏会一并清理。`,
    '删除确认',
    { type: 'warning' }
  );
  await faultRemove(row.id);
  ElMessage.success('已删除');
  fetchList();
}

onMounted(fetchList);
</script>
