<template>
  <div class="page-container">
    <el-card shadow="never">
      <div class="toolbar">
        <el-input
          v-model="query.keyword"
          placeholder="按标题搜索"
          clearable
          style="width: 240px"
          @keyup.enter="handleSearch"
        />
        <el-input v-model="query.category" placeholder="分类" clearable style="width: 180px" />
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
        <el-button type="success" style="margin-left: auto" @click="openCreate">新增资料</el-button>
      </div>

      <el-table v-loading="loading" :data="rows" stripe border style="width: 100%">
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="title" label="标题" min-width="220" show-overflow-tooltip />
        <el-table-column prop="category" label="分类" width="130" />
        <el-table-column label="封面" width="100">
          <template #default="{ row }">
            <el-image v-if="row.cover" :src="resolveImgSrc(row.cover)" fit="cover" style="width:72px;height:54px;border-radius:6px" />
            <span v-else class="el-text-color-secondary">—</span>
          </template>
        </el-table-column>
        <el-table-column prop="sort" label="排序" width="90" />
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

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑资料' : '新增资料'" width="720px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="资料标题" />
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="分类" prop="category">
              <el-input v-model="form.category" placeholder="如：强电基础" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="排序" prop="sort">
              <el-input-number v-model="form.sort" :min="0" :max="9999" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="封面图" prop="cover">
          <el-input v-model="form.cover" placeholder="/static/images/circuit/xxx.jpg 或完整图片链接" />
          <el-image v-if="form.cover" :src="resolveImgSrc(form.cover)" fit="contain" style="width:200px;height:150px;margin-top:10px;border-radius:8px" />
        </el-form-item>
        <el-form-item label="正文" prop="content">
          <el-input
            v-model="form.content"
            type="textarea"
            :rows="14"
            placeholder="支持纯文本与简单 HTML 标签（<p>、<br>、<b> 等）"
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
import { docList, docDetail, docCreate, docUpdate, docRemove } from '../api';

const loading = ref(false);
const rows = ref([]);
const total = ref(0);
const query = reactive({ keyword: '', category: '', page: 1, page_size: 10 });

async function fetchList() {
  loading.value = true;
  try {
    const data = await docList(query);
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
  query.category = '';
  query.page = 1;
  fetchList();
}

const dialogVisible = ref(false);
const saving = ref(false);
const formRef = ref(null);
const form = reactive({ id: null, title: '', category: '', sort: 0, cover: '', content: '' });

const rules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  category: [{ required: true, message: '请输入分类', trigger: 'blur' }]
};

function resolveImgSrc(cover) {
  if (!cover) return '';
  if (/^https?:\/\//.test(cover)) return cover;
  return 'http://127.0.0.1:3000' + (cover.startsWith('/') ? '' : '/') + cover;
}

function openCreate() {
  Object.assign(form, { id: null, title: '', category: '', sort: 0, cover: '', content: '' });
  dialogVisible.value = true;
}

async function openEdit(row) {
  // 列表不含正文，先拉完整详情再弹窗，避免保存时把正文覆盖成空
  const data = await docDetail(row.id);
  Object.assign(form, {
    id: data.id,
    title: data.title,
    category: data.category,
    sort: data.sort,
    cover: data.cover || '',
    content: data.content
  });
  dialogVisible.value = true;
}

async function handleSave() {
  await formRef.value.validate();
  saving.value = true;
  try {
    if (form.id) {
      await docUpdate(form.id, { ...form });
      ElMessage.success('已保存');
    } else {
      await docCreate({ ...form });
      ElMessage.success('资料已添加');
    }
    dialogVisible.value = false;
    fetchList();
  } finally {
    saving.value = false;
  }
}

async function handleDelete(row) {
  await ElMessageBox.confirm(
    `确定删除资料「${row.title}」吗？相关用户收藏会一并清理。`,
    '删除确认',
    { type: 'warning' }
  );
  await docRemove(row.id);
  ElMessage.success('已删除');
  fetchList();
}

onMounted(fetchList);
</script>
