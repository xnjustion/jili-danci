<template>
  <div class="electric-page">
    <el-alert
      type="info"
      show-icon
      :closable="false"
      title="这里管理小程序首页「电工工具箱」的分类网格和每个分类下的图文内容"
      description="展示区决定这个分类出现在哪里：顶部彩卡 = 首页最上面三张彩色卡片；白卡区 = 中间白卡；下方网格 = 底部图标网格。跳转路径留空则点击进入该分类的内容列表。"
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
          还没有分类，点右上角新增；或执行 server/sql/electric.sql 灌入种子数据
        </div>

        <div
          v-for="c in categories"
          :key="c.id"
          class="cat-row"
          :class="{ active: currentCat && currentCat.id === c.id }"
          @click="selectCat(c)"
        >
          <div
            class="cat-badge"
            :style="{ background: (c.color || '#2F7FE3') + '22', color: c.color || '#2F7FE3' }"
          >
            <el-image v-if="c.icon_img" :src="iconFull(c.icon_img)" fit="contain" style="width: 30px; height: 30px" />
            <template v-else>{{ c.icon || '电' }}</template>
          </div>
          <div class="cat-info">
            <div class="cat-name">
              {{ c.name }}
              <el-tag v-if="Number(c.status) === 0" size="small" type="info">已下架</el-tag>
              <el-tag v-if="Number(c.zone) === 1" size="small" type="success">彩卡</el-tag>
              <el-tag v-else-if="Number(c.zone) === 2" size="small" type="warning">白卡</el-tag>
            </div>
            <div class="cat-sub">{{ c.sub || '—' }} · {{ c.item_count }} 条</div>
          </div>
          <div class="cat-ops" @click.stop>
            <el-button link type="primary" size="small" @click="openCategory(c)">编辑</el-button>
            <el-button link type="danger" size="small" @click="removeCategory(c)">删除</el-button>
          </div>
        </div>
      </el-card>

      <!-- 右侧：条目 -->
      <el-card shadow="never" class="right-card">
        <template #header>
          <div class="card-head">
            <span>
              内容条目
              <em v-if="currentCat" class="cur-cat">— {{ currentCat.name }}</em>
            </span>
            <div>
              <el-input
                v-model="keyword"
                placeholder="搜索标题"
                size="small"
                clearable
                style="width: 170px; margin-right: 8px"
                @keyup.enter="loadItems(1)"
                @clear="loadItems(1)"
              />
              <el-button size="small" @click="loadItems(1)">搜索</el-button>
              <el-button type="primary" size="small" :disabled="!currentCat" @click="openItem()">
                新增内容
              </el-button>
            </div>
          </div>
        </template>

        <el-table v-loading="itemLoading" :data="items" size="small" style="width: 100%" border>
          <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
          <el-table-column prop="badge" label="图标" width="80" align="center" />
          <el-table-column prop="summary" label="摘要" min-width="200" show-overflow-tooltip />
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
              <el-button link type="primary" size="small" @click="openItem(row)">编辑</el-button>
              <el-button link type="danger" size="small" @click="removeItem(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="pager">
          <el-pagination
            layout="total, prev, pager, next"
            :total="total"
            :page-size="pageSize"
            :current-page="page"
            @current-change="loadItems"
          />
        </div>
      </el-card>
    </div>

    <!-- ===== 分类弹窗 ===== -->
    <el-dialog v-model="catVisible" :title="catForm.id ? '编辑分类' : '新增分类'" width="520px">
      <el-form ref="catFormRef" :model="catForm" label-width="90px">
        <el-form-item label="分类名称" required>
          <el-input v-model="catForm.name" maxlength="50" show-word-limit placeholder="如 弱电系统工程" />
        </el-form-item>
        <el-form-item label="副标题">
          <el-input v-model="catForm.sub" maxlength="100" placeholder="如 监控 / 门禁 / 网络" />
        </el-form-item>
        <el-form-item label="图标字">
          <el-input v-model="catForm.icon" maxlength="2" style="width: 110px" placeholder="1 个字" />
          <span class="hint">图片图标留空时，用这个汉字代替图标</span>
        </el-form-item>
        <el-form-item label="图片图标">
          <el-input v-model="catForm.icon_img" maxlength="120" style="width: 360px" placeholder="/static/electric-icons/xxx.png" />
          <div class="hint-block">
            图标文件放在 client/src/static/electric-icons/ 下；填本地路径（/static/electric-icons/xxx.png），优先于图标字。左侧可预览。
          </div>
          <el-image v-if="catForm.icon_img" :src="iconFull(catForm.icon_img)" fit="contain" style="width: 56px; height: 56px; margin-top: 8px" />
        </el-form-item>
        <el-form-item label="主色">
          <el-color-picker v-model="catForm.color" />
          <span class="hint">{{ catForm.color }}</span>
        </el-form-item>
        <el-form-item label="展示区">
          <el-select v-model="catForm.zone" style="width: 240px">
            <el-option label="下方图标网格" :value="0" />
            <el-option label="顶部彩色卡片" :value="1" />
            <el-option label="中部白卡区" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item label="跳转路径">
          <el-input v-model="catForm.link" placeholder="留空则进入该分类的内容列表" />
          <div class="hint-block">
            常用：/pages/calculator/list　/pages/wiring/index　/pages/calculator/detail?key=voltage-drop
          </div>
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
        <el-button type="primary" :loading="catSaving" @click="submitCategory">保存</el-button>
      </template>
    </el-dialog>

    <!-- ===== 条目弹窗 ===== -->
    <el-dialog v-model="itemVisible" :title="itemForm.id ? '编辑内容' : '新增内容'" width="760px" top="6vh">
      <el-form ref="itemFormRef" :model="itemForm" label-width="80px">
        <el-form-item label="所属分类">
          <el-input :model-value="currentCat ? currentCat.name : ''" disabled />
        </el-form-item>
        <el-form-item label="标题" required>
          <el-input v-model="itemForm.title" maxlength="150" show-word-limit placeholder="如 三相电流与功率换算" />
        </el-form-item>
        <el-form-item label="摘要">
          <el-input v-model="itemForm.summary" maxlength="300" show-word-limit placeholder="列表里显示的一句话" />
        </el-form-item>
        <el-form-item label="列表图标">
          <el-input
            v-model="itemForm.badge"
            maxlength="8"
            style="width: 320px"
            placeholder="红色方块里的短标记，如 AN、C、电；留空则不显示"
          />
        </el-form-item>
        <el-form-item label="正文">
          <el-input
            v-model="itemForm.content"
            type="textarea"
            :rows="14"
            placeholder="纯文本，换行即分段。中英对照每行写「编号|英文|中文」→ 双行 + 发音按钮；插图单独一行写「img: symbols/xxx.png」→ 整宽居中图；图片文件放在 client/src/static/symbols 下"
          />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="itemForm.sort" :min="0" :max="99999" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="itemForm.status" :active-value="1" :inactive-value="0" active-text="上架" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="itemVisible = false">取消</el-button>
        <el-button type="primary" :loading="itemSaving" @click="submitItem">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  electricCategoryList,
  electricCategorySave,
  electricCategoryRemove,
  electricItemList,
  electricItemDetail,
  electricItemSave,
  electricItemRemove
} from '../api';

// ================= 分类 =================
const categories = ref([]);
const currentCat = ref(null);

const catVisible = ref(false);
const catSaving = ref(false);
const catFormRef = ref(null);
const catForm = reactive({
  id: 0,
  name: '',
  sub: '',
  icon: '电',
  icon_img: '',
  color: '#2F7FE3',
  link: '',
  zone: 0,
  sort: 0,
  status: 1
});

// 后台预览图标：数据库存 /static/... 本地相对路径，后台直连后端静态服务拼接
function iconFull(p) {
  if (!p) return '';
  if (/^https?:\/\//.test(p)) return p;
  return 'http://127.0.0.1:3000' + (p.startsWith('/') ? '' : '/') + p;
}

async function loadCategories() {
  try {
    const res = await electricCategoryList();
    categories.value = res.data || [];
    // 保持当前选中，选中的分类被删掉了就退回第一个
    if (currentCat.value) {
      const still = categories.value.find((c) => c.id === currentCat.value.id);
      currentCat.value = still || categories.value[0] || null;
    } else {
      currentCat.value = categories.value[0] || null;
    }
    if (currentCat.value) loadItems(1);
  } catch (e) {
    categories.value = [];
  }
}

function selectCat(c) {
  currentCat.value = c;
  keyword.value = '';
  loadItems(1);
}

function openCategory(row) {
  Object.assign(catForm, {
    id: 0,
    name: '',
    sub: '',
    icon: '电',
    icon_img: '',
    color: '#2F7FE3',
    link: '',
    zone: 0,
    sort: 0,
    status: 1
  });
  if (row) {
    Object.assign(catForm, {
      id: row.id,
      name: row.name,
      sub: row.sub || '',
      icon: row.icon || '电',
      icon_img: row.icon_img || '',
      color: row.color || '#2F7FE3',
      link: row.link || '',
      zone: Number(row.zone) || 0,
      sort: Number(row.sort) || 0,
      status: Number(row.status) === 0 ? 0 : 1
    });
  }
  catVisible.value = true;
}

async function submitCategory() {
  if (!catForm.name.trim()) {
    ElMessage.warning('分类名称不能为空');
    return;
  }
  catSaving.value = true;
  try {
    await electricCategorySave({ ...catForm });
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
      `删除「${row.name}」会同时删除它下面的 ${row.item_count} 条内容，确定继续？`,
      '删除确认',
      { type: 'warning' }
    );
  } catch (e) {
    return;
  }
  await electricCategoryRemove(row.id);
  ElMessage.success('已删除');
  if (currentCat.value && currentCat.value.id === row.id) currentCat.value = null;
  await loadCategories();
}

// ================= 条目 =================
const items = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const keyword = ref('');
const itemLoading = ref(false);
const itemVisible = ref(false);
const itemSaving = ref(false);
const itemFormRef = ref(null);
const itemForm = reactive({
  id: 0,
  title: '',
  summary: '',
  badge: '',
  content: '',
  sort: 0,
  status: 1
});

async function loadItems(p = 1) {
  if (!currentCat.value) {
    items.value = [];
    total.value = 0;
    return;
  }
  page.value = p;
  itemLoading.value = true;
  try {
    const res = await electricItemList({
      category_id: currentCat.value.id,
      keyword: keyword.value.trim(),
      page: p,
      pageSize: pageSize.value
    });
    const data = res.data || {};
    items.value = data.list || [];
    total.value = data.total || 0;
  } finally {
    itemLoading.value = false;
  }
}

async function openItem(row) {
  if (!row) {
    Object.assign(itemForm, { id: 0, title: '', summary: '', badge: '', content: '', sort: 0, status: 1 });
    itemVisible.value = true;
    return;
  }
  // 列表里没有 content，编辑时单独取一次详情
  const detail = await electricItemDetail(row.id);
  const d = detail.data || row;
  Object.assign(itemForm, {
    id: d.id,
    title: d.title || '',
    summary: d.summary || '',
    badge: d.badge || '',
    content: d.content || '',
    sort: Number(d.sort) || 0,
    status: Number(d.status) === 0 ? 0 : 1
  });
  itemVisible.value = true;
}

async function submitItem() {
  if (!itemForm.title.trim()) {
    ElMessage.warning('标题不能为空');
    return;
  }
  if (!currentCat.value) {
    ElMessage.warning('请先选择分类');
    return;
  }
  itemSaving.value = true;
  try {
    await electricItemSave({
      ...itemForm,
      category_id: currentCat.value.id
    });
    ElMessage.success('内容已保存');
    itemVisible.value = false;
    await loadItems(page.value);
    await loadCategories();
  } finally {
    itemSaving.value = false;
  }
}

async function removeItem(row) {
  try {
    await ElMessageBox.confirm(`确定删除「${row.title}」？`, '删除确认', { type: 'warning' });
  } catch (e) {
    return;
  }
  await electricItemRemove(row.id);
  ElMessage.success('已删除');
  await loadItems(page.value);
  await loadCategories();
}

onMounted(() => {
  loadCategories();
});
</script>

<style scoped>
.electric-page {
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
  font-size: 16px;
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
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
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

.hint-block {
  width: 100%;
  font-size: 12px;
  color: #909399;
  line-height: 1.6;
  margin-top: 4px;
}
</style>
