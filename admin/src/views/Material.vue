<template>
  <div class="material-page">
    <el-alert
      type="info"
      show-icon
      :closable="false"
      title="这里管理小程序「工控」页下方的「工控资料」分类和分类下的资料"
      description="链路：分类图标网格 → 分类下文件夹分组 / 文档列表 → 文档详情。分类图标显示 1-2 个字与主色；文档可选「文件夹」或「文档」，文件夹只填分组名，文档填标题、摘要、正文或附件链接。"
      style="margin-bottom: 14px"
    />

    <div class="split">
      <!-- 左侧：分类 -->
      <el-card shadow="never" class="left-card">
        <template #header>
          <div class="card-head">
            <span>分类（{{ categories.length }}）</span>
            <el-button type="primary" size="small" @click="openCategory()">新增分类</el-button>
          </div>
        </template>

        <div v-if="!categories.length" class="empty-tip">
          还没有分类，点右上角新增；或执行 server/sql/material.sql 灌入种子数据
        </div>

        <div
          v-for="c in categories"
          :key="c.id"
          class="cat-row"
          :class="{ active: currentCat && currentCat.id === c.id }"
          @click="selectCat(c)"
        >
          <div class="cat-badge" :style="{ background: (c.color || '#2F7FE3') + '22', color: c.color || '#2F7FE3' }">
            {{ c.icon || '资' }}
          </div>
          <div class="cat-info">
            <div class="cat-name">
              {{ c.name }}
              <el-tag v-if="Number(c.status) === 0" size="small" type="info">已下架</el-tag>
            </div>
            <div class="cat-sub">{{ c.doc_count }} 条内容</div>
          </div>
          <div class="cat-ops" @click.stop>
            <el-button link type="primary" size="small" @click="openCategory(c)">编辑</el-button>
            <el-button link type="danger" size="small" @click="removeCategory(c)">删除</el-button>
          </div>
        </div>
      </el-card>

      <!-- 右侧：文档 / 文件夹 -->
      <el-card shadow="never" class="right-card">
        <template #header>
          <div class="card-head">
            <span>
              资料内容
              <em v-if="currentCat" class="cur-cat">— {{ currentCat.name }}</em>
            </span>
            <div>
              <el-input
                v-model="keyword"
                placeholder="搜索标题 / 分组"
                size="small"
                clearable
                style="width: 180px; margin-right: 8px"
                @keyup.enter="loadDocs(1)"
                @clear="loadDocs(1)"
              />
              <el-button size="small" @click="loadDocs(1)">搜索</el-button>
              <el-button type="primary" size="small" :disabled="!currentCat" @click="openDoc()">
                新增内容
              </el-button>
            </div>
          </div>
        </template>

        <el-table v-loading="docLoading" :data="docs" size="small" style="width: 100%" border>
          <el-table-column label="类型" width="90" align="center">
            <template #default="{ row }">
              <el-tag :type="row.doc_type === 'folder' ? 'warning' : 'primary'" size="small">
                {{ row.doc_type === 'folder' ? '文件夹' : '文档' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="group_name" label="分组" width="180" show-overflow-tooltip />
          <el-table-column prop="title" label="标题" min-width="220" show-overflow-tooltip />
          <el-table-column prop="summary" label="摘要" min-width="180" show-overflow-tooltip />
          <el-table-column prop="sort" label="排序" width="70" align="center" />
          <el-table-column label="状态" width="80" align="center">
            <template #default="{ row }">
              <el-tag :type="Number(row.status) === 1 ? 'success' : 'info'" size="small">
                {{ Number(row.status) === 1 ? '上架' : '下架' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="120" align="center">
            <template #default="{ row }">
              <el-button link type="primary" size="small" @click="openDoc(row)">编辑</el-button>
              <el-button link type="danger" size="small" @click="removeDoc(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="pager">
          <el-pagination
            layout="total, prev, pager, next"
            :total="total"
            :page-size="pageSize"
            :current-page="page"
            @current-change="loadDocs"
          />
        </div>
      </el-card>
    </div>

    <!-- ===== 分类弹窗 ===== -->
    <el-dialog v-model="catVisible" :title="catForm.id ? '编辑分类' : '新增分类'" width="500px">
      <el-form :model="catForm" label-width="90px">
        <el-form-item label="分类名称" required>
          <el-input v-model="catForm.name" maxlength="50" show-word-limit placeholder="如 变频器 / PLC" />
        </el-form-item>
        <el-form-item label="图标文字">
          <el-input v-model="catForm.icon" maxlength="4" style="width: 160px" placeholder="1-2 个字" />
          <span class="hint">留空显示「资」</span>
        </el-form-item>
        <el-form-item label="主色">
          <el-color-picker v-model="catForm.color" />
          <span class="hint">{{ catForm.color }}</span>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="catForm.sort" :min="0" :max="99999" />
          <span class="hint">越大越靠前</span>
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="catForm.status" :active-value="1" :inactive-value="0" active-text="上架" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="catVisible = false">取消</el-button>
        <el-button type="primary" :loading="catSaving" @click="submitCat">保存</el-button>
      </template>
    </el-dialog>

    <!-- ===== 文档 / 文件夹弹窗 ===== -->
    <el-dialog v-model="docVisible" :title="docForm.id ? '编辑内容' : '新增内容'" width="720px" top="6vh">
      <el-form :model="docForm" label-width="90px">
        <el-form-item label="所属分类">
          <el-input :model-value="currentCat ? currentCat.name : ''" disabled />
        </el-form-item>
        <el-form-item label="类型">
          <el-radio-group v-model="docForm.doc_type">
            <el-radio value="folder">文件夹分组</el-radio>
            <el-radio value="doc">文档</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="docForm.doc_type === 'folder'" label="文件夹名" required>
          <el-input v-model="docForm.group_name" maxlength="80" show-word-limit placeholder="如 变频器说明书" />
        </el-form-item>
        <el-form-item v-else label="文档标题" required>
          <el-input v-model="docForm.title" maxlength="150" show-word-limit placeholder="如 616G3 安川变频器驱动电路图说" />
        </el-form-item>
        <el-form-item v-if="docForm.doc_type === 'doc'" label="所属分组">
          <el-input v-model="docForm.group_name" maxlength="80" placeholder="挂到哪个文件夹下，可留空" />
        </el-form-item>
        <el-form-item v-if="docForm.doc_type === 'doc'" label="摘要">
          <el-input v-model="docForm.summary" maxlength="300" show-word-limit placeholder="列表里显示的一句话说明" />
        </el-form-item>
        <el-form-item v-if="docForm.doc_type === 'doc'" label="附件链接">
          <el-input v-model="docForm.file_url" maxlength="255" placeholder="PDF / 图纸外链，可留空" />
        </el-form-item>
        <el-form-item v-if="docForm.doc_type === 'doc'" label="正文内容">
          <el-input
            v-model="docForm.content"
            type="textarea"
            :rows="10"
            placeholder="纯文本，换行即分段；没有附件时在此录入资料要点"
          />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="docForm.sort" :min="0" :max="99999" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="docForm.status" :active-value="1" :inactive-value="0" active-text="上架" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="docVisible = false">取消</el-button>
        <el-button type="primary" :loading="docSaving" @click="submitDoc">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  materialCategoryList,
  materialCategorySave,
  materialCategoryUpdate,
  materialCategoryRemove,
  materialDocList,
  materialDocDetail,
  materialDocSave,
  materialDocUpdate,
  materialDocRemove
} from '../api';

// ================= 分类 =================
const categories = ref([]);
const currentCat = ref(null);

const catVisible = ref(false);
const catSaving = ref(false);
const catForm = reactive({
  id: 0,
  name: '',
  icon: '',
  color: '#2F7FE3',
  sort: 0,
  status: 1
});

async function loadCategories() {
  try {
    const res = await materialCategoryList();
    categories.value = res.data || [];
    if (currentCat.value) {
      currentCat.value = categories.value.find((c) => c.id === currentCat.value.id) || categories.value[0] || null;
    } else {
      currentCat.value = categories.value[0] || null;
    }
    if (currentCat.value) loadDocs(1);
  } catch (e) {
    categories.value = [];
  }
}

function selectCat(c) {
  currentCat.value = c;
  keyword.value = '';
  loadDocs(1);
}

function openCategory(row) {
  Object.assign(catForm, { id: 0, name: '', icon: '', color: '#2F7FE3', sort: 0, status: 1 });
  if (row) {
    Object.assign(catForm, {
      id: row.id,
      name: row.name || '',
      icon: row.icon || '',
      color: row.color || '#2F7FE3',
      sort: Number(row.sort) || 0,
      status: Number(row.status) === 0 ? 0 : 1
    });
  }
  catVisible.value = true;
}

async function submitCat() {
  if (!catForm.name.trim()) {
    ElMessage.warning('分类名称不能为空');
    return;
  }
  catSaving.value = true;
  try {
    if (catForm.id) {
      await materialCategoryUpdate(catForm.id, { ...catForm });
    } else {
      await materialCategorySave({ ...catForm });
    }
    ElMessage.success('分类已保存');
    catVisible.value = false;
    await loadCategories();
  } finally {
    catSaving.value = false;
  }
}

async function removeCategory(row) {
  try {
    await ElMessageBox.confirm(
      `删除「${row.name}」会同时删除它下面的 ${row.doc_count} 条内容，确定继续？`,
      '删除确认',
      { type: 'warning' }
    );
  } catch (e) {
    return;
  }
  await materialCategoryRemove(row.id);
  ElMessage.success('已删除');
  if (currentCat.value && currentCat.value.id === row.id) currentCat.value = null;
  await loadCategories();
}

// ================= 文档 / 文件夹 =================
const docs = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const keyword = ref('');
const docLoading = ref(false);
const docVisible = ref(false);
const docSaving = ref(false);
const docForm = reactive({
  id: 0,
  doc_type: 'doc',
  group_name: '',
  title: '',
  summary: '',
  file_url: '',
  content: '',
  sort: 0,
  status: 1
});

async function loadDocs(p = 1) {
  if (!currentCat.value) {
    docs.value = [];
    total.value = 0;
    return;
  }
  page.value = p;
  docLoading.value = true;
  try {
    const res = await materialDocList({
      category_id: currentCat.value.id,
      keyword: keyword.value.trim(),
      page: p,
      pageSize: pageSize.value
    });
    const data = res.data || {};
    docs.value = data.list || [];
    total.value = data.total || 0;
  } finally {
    docLoading.value = false;
  }
}

async function openDoc(row) {
  if (!row) {
    Object.assign(docForm, {
      id: 0,
      doc_type: 'doc',
      group_name: '',
      title: '',
      summary: '',
      file_url: '',
      content: '',
      sort: 0,
      status: 1
    });
    docVisible.value = true;
    return;
  }
  const detail = await materialDocDetail(row.id);
  const d = detail.data || row;
  Object.assign(docForm, {
    id: d.id,
    doc_type: d.doc_type === 'folder' ? 'folder' : 'doc',
    group_name: d.group_name || '',
    title: d.title || '',
    summary: d.summary || '',
    file_url: d.file_url || '',
    content: d.content || '',
    sort: Number(d.sort) || 0,
    status: Number(d.status) === 0 ? 0 : 1
  });
  docVisible.value = true;
}

async function submitDoc() {
  if (!currentCat.value) {
    ElMessage.warning('请先选择分类');
    return;
  }
  if (docForm.doc_type === 'folder' && !docForm.group_name.trim()) {
    ElMessage.warning('文件夹名称不能为空');
    return;
  }
  if (docForm.doc_type === 'doc' && !docForm.title.trim()) {
    ElMessage.warning('文档标题不能为空');
    return;
  }
  docSaving.value = true;
  try {
    const payload = { ...docForm, category_id: currentCat.value.id };
    if (docForm.id) {
      await materialDocUpdate(docForm.id, payload);
    } else {
      await materialDocSave(payload);
    }
    ElMessage.success('内容已保存');
    docVisible.value = false;
    await loadDocs(page.value);
    await loadCategories();
  } finally {
    docSaving.value = false;
  }
}

async function removeDoc(row) {
  const label = row.doc_type === 'folder' ? row.group_name : row.title;
  try {
    await ElMessageBox.confirm(`确定删除「${label}」？`, '删除确认', { type: 'warning' });
  } catch (e) {
    return;
  }
  await materialDocRemove(row.id);
  ElMessage.success('已删除');
  await loadDocs(page.value);
  await loadCategories();
}

onMounted(() => {
  loadCategories();
});
</script>

<style scoped>
.material-page {
  padding: 16px;
}

.split {
  display: flex;
  gap: 14px;
  align-items: flex-start;
}

.left-card {
  width: 360px;
  flex: none;
}

.right-card {
  flex: 1;
  min-width: 0;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.cur-cat {
  font-style: normal;
  color: #909399;
}

.cat-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 8px;
  border-radius: 6px;
  cursor: pointer;
  border: 1px solid transparent;
  transition: background 0.15s;
}

.cat-row:hover {
  background: #f5f7fa;
}

.cat-row.active {
  background: #ecf5ff;
  border-color: #b3d8ff;
}

.cat-badge {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 700;
}

.cat-info {
  flex: 1;
  min-width: 0;
}

.cat-name {
  font-size: 14px;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 6px;
}

.cat-sub {
  font-size: 12px;
  color: #909399;
  margin-top: 2px;
}

.cat-ops {
  flex: none;
}

.pager {
  margin-top: 14px;
  display: flex;
  justify-content: flex-end;
}

.empty-tip {
  color: #909399;
  font-size: 13px;
  padding: 20px 0;
  text-align: center;
}

.hint {
  margin-left: 10px;
  font-size: 12px;
  color: #909399;
}
</style>
