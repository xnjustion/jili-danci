<template>
  <div class="brand-page">
    <el-alert
      type="info"
      show-icon
      :closable="false"
      title="这里管理小程序「工控」页的厂家品牌和品牌下的型号说明书资料"
      description="链路：品牌卡片 → 品类（变频器 / PLC）→ 型号列表 → 说明书要点。品牌标文字显示在卡片上方，主色用于标识配色；型号正文为纯文本，换行即分段，原厂手册链接可填在「手册链接」里。"
      style="margin-bottom: 14px"
    />

    <div class="split">
      <!-- 左侧：品牌 -->
      <el-card shadow="never" class="left-card">
        <template #header>
          <div class="card-head">
            <span>品牌（{{ brands.length }}）</span>
            <el-button type="primary" size="small" @click="openBrand()">新增品牌</el-button>
          </div>
        </template>

        <div v-if="!brands.length" class="empty-tip">
          还没有品牌，点右上角新增；或执行 server/sql/brand.sql 灌入种子数据
        </div>

        <div
          v-for="b in brands"
          :key="b.id"
          class="brand-row"
          :class="{ active: currentBrand && currentBrand.id === b.id }"
          @click="selectBrand(b)"
        >
          <div class="brand-badge" :style="{ background: (b.color || '#2F7FE3') + '22', color: b.color || '#2F7FE3' }">
            {{ b.logo_text || b.name_en || b.name_cn }}
          </div>
          <div class="brand-info">
            <div class="brand-name">
              {{ b.name_cn }}
              <el-tag v-if="Number(b.status) === 0" size="small" type="info">已下架</el-tag>
            </div>
            <div class="brand-sub">{{ b.name_en || '—' }} · {{ b.model_count }} 条</div>
          </div>
          <div class="brand-ops" @click.stop>
            <el-button link type="primary" size="small" @click="openBrand(b)">编辑</el-button>
            <el-button link type="danger" size="small" @click="removeBrand(b)">删除</el-button>
          </div>
        </div>
      </el-card>

      <!-- 右侧：型号资料 -->
      <el-card shadow="never" class="right-card">
        <template #header>
          <div class="card-head">
            <span>
              型号资料
              <em v-if="currentBrand" class="cur-brand">— {{ currentBrand.name_cn }}</em>
            </span>
            <div>
              <el-select v-model="catFilter" placeholder="品类" clearable size="small" style="width: 130px; margin-right: 8px" @change="loadModels(1)">
                <el-option label="变频器" value="变频器" />
                <el-option label="PLC" value="PLC" />
              </el-select>
              <el-input
                v-model="keyword"
                placeholder="搜索型号 / 系列"
                size="small"
                clearable
                style="width: 170px; margin-right: 8px"
                @keyup.enter="loadModels(1)"
                @clear="loadModels(1)"
              />
              <el-button size="small" @click="loadModels(1)">搜索</el-button>
              <el-button type="primary" size="small" :disabled="!currentBrand" @click="openModel()">
                新增型号
              </el-button>
            </div>
          </div>
        </template>

        <el-table v-loading="modelLoading" :data="models" size="small" style="width: 100%" border>
          <el-table-column prop="model" label="型号" width="150" show-overflow-tooltip />
          <el-table-column prop="category" label="品类" width="90" align="center" />
          <el-table-column prop="series" label="系列" width="150" show-overflow-tooltip />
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
              <el-button link type="primary" size="small" @click="openModel(row)">编辑</el-button>
              <el-button link type="danger" size="small" @click="removeModel(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="pager">
          <el-pagination
            layout="total, prev, pager, next"
            :total="total"
            :page-size="pageSize"
            :current-page="page"
            @current-change="loadModels"
          />
        </div>
      </el-card>
    </div>

    <!-- ===== 品牌弹窗 ===== -->
    <el-dialog v-model="brandVisible" :title="brandForm.id ? '编辑品牌' : '新增品牌'" width="520px">
      <el-form ref="brandFormRef" :model="brandForm" label-width="100px">
        <el-form-item label="中文厂名" required>
          <el-input v-model="brandForm.name_cn" maxlength="50" show-word-limit placeholder="如 ABB" />
        </el-form-item>
        <el-form-item label="英文/商标名">
          <el-input v-model="brandForm.name_en" maxlength="80" placeholder="如 ABB / Schneider" />
        </el-form-item>
        <el-form-item label="品牌标文字">
          <el-input v-model="brandForm.logo_text" maxlength="30" style="width: 220px" placeholder="卡片上方显示的商标缩写" />
          <span class="hint">留空则显示英文商标名</span>
        </el-form-item>
        <el-form-item label="主色">
          <el-color-picker v-model="brandForm.color" />
          <span class="hint">{{ brandForm.color }}</span>
        </el-form-item>
        <el-form-item label="简介">
          <el-input v-model="brandForm.intro" type="textarea" :rows="2" maxlength="200" show-word-limit placeholder="一句话说明品牌主营" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="brandForm.sort" :min="0" :max="99999" />
          <span class="hint">越大越靠前</span>
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="brandForm.status" :active-value="1" :inactive-value="0" active-text="上架" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="brandVisible = false">取消</el-button>
        <el-button type="primary" :loading="brandSaving" @click="submitBrand">保存</el-button>
      </template>
    </el-dialog>

    <!-- ===== 型号弹窗 ===== -->
    <el-dialog v-model="modelVisible" :title="modelForm.id ? '编辑型号资料' : '新增型号资料'" width="760px" top="6vh">
      <el-form ref="modelFormRef" :model="modelForm" label-width="90px">
        <el-form-item label="所属品牌">
          <el-input :model-value="currentBrand ? currentBrand.name_cn : ''" disabled />
        </el-form-item>
        <el-form-item label="品类" required>
          <el-select v-model="modelForm.category" style="width: 240px">
            <el-option label="变频器" value="变频器" />
            <el-option label="PLC" value="PLC" />
          </el-select>
        </el-form-item>
        <el-form-item label="型号" required>
          <el-input v-model="modelForm.model" maxlength="80" show-word-limit placeholder="如 ACS580 / S7-1200" />
        </el-form-item>
        <el-form-item label="系列/别名">
          <el-input v-model="modelForm.series" maxlength="80" placeholder="如 全能型传动" />
        </el-form-item>
        <el-form-item label="摘要">
          <el-input v-model="modelForm.summary" maxlength="300" show-word-limit placeholder="列表里显示的一句话：功率段 / 适用场景" />
        </el-form-item>
        <el-form-item label="手册标题">
          <el-input v-model="modelForm.manual_title" maxlength="150" show-word-limit placeholder="如 ACS580 传动用户手册" />
        </el-form-item>
        <el-form-item label="手册链接">
          <el-input v-model="modelForm.manual_url" maxlength="255" placeholder="原厂 PDF / 官网手册链接，可留空" />
        </el-form-item>
        <el-form-item label="资料要点">
          <el-input
            v-model="modelForm.content"
            type="textarea"
            :rows="12"
            placeholder="纯文本，换行即分段。建议按：产品定位 / 上电检查 / 首次调试 / 常见排查 分段；完整参数与故障代码以官方手册为准。"
          />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="modelForm.sort" :min="0" :max="99999" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="modelForm.status" :active-value="1" :inactive-value="0" active-text="上架" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="modelVisible = false">取消</el-button>
        <el-button type="primary" :loading="modelSaving" @click="submitModel">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  brandList,
  brandSave,
  brandRemove,
  brandModelList,
  brandModelDetail,
  brandModelSave,
  brandModelRemove
} from '../api';

// ================= 品牌 =================
const brands = ref([]);
const currentBrand = ref(null);

const brandVisible = ref(false);
const brandSaving = ref(false);
const brandFormRef = ref(null);
const brandForm = reactive({
  id: 0,
  name_cn: '',
  name_en: '',
  logo_text: '',
  color: '#2F7FE3',
  intro: '',
  sort: 0,
  status: 1
});

async function loadBrands() {
  try {
    const res = await brandList();
    brands.value = res.data || [];
    if (currentBrand.value) {
      const still = brands.value.find((b) => b.id === currentBrand.value.id);
      currentBrand.value = still || brands.value[0] || null;
    } else {
      currentBrand.value = brands.value[0] || null;
    }
    if (currentBrand.value) loadModels(1);
  } catch (e) {
    brands.value = [];
  }
}

function selectBrand(b) {
  currentBrand.value = b;
  keyword.value = '';
  catFilter.value = '';
  loadModels(1);
}

function openBrand(row) {
  Object.assign(brandForm, {
    id: 0,
    name_cn: '',
    name_en: '',
    logo_text: '',
    color: '#2F7FE3',
    intro: '',
    sort: 0,
    status: 1
  });
  if (row) {
    Object.assign(brandForm, {
      id: row.id,
      name_cn: row.name_cn || '',
      name_en: row.name_en || '',
      logo_text: row.logo_text || '',
      color: row.color || '#2F7FE3',
      intro: row.intro || '',
      sort: Number(row.sort) || 0,
      status: Number(row.status) === 0 ? 0 : 1
    });
  }
  brandVisible.value = true;
}

async function submitBrand() {
  if (!brandForm.name_cn.trim()) {
    ElMessage.warning('中文厂名不能为空');
    return;
  }
  brandSaving.value = true;
  try {
    await brandSave({ ...brandForm });
    ElMessage.success('品牌已保存');
    brandVisible.value = false;
    await loadBrands();
  } finally {
    brandSaving.value = false;
  }
}

async function removeBrand(row) {
  try {
    await ElMessageBox.confirm(
      `删除「${row.name_cn}」会同时删除它下面的 ${row.model_count} 条型号资料，确定继续？`,
      '删除确认',
      { type: 'warning' }
    );
  } catch (e) {
    return;
  }
  await brandRemove(row.id);
  ElMessage.success('已删除');
  if (currentBrand.value && currentBrand.value.id === row.id) currentBrand.value = null;
  await loadBrands();
}

// ================= 型号资料 =================
const models = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const keyword = ref('');
const catFilter = ref('');
const modelLoading = ref(false);
const modelVisible = ref(false);
const modelSaving = ref(false);
const modelFormRef = ref(null);
const modelForm = reactive({
  id: 0,
  category: '变频器',
  model: '',
  series: '',
  summary: '',
  manual_title: '',
  manual_url: '',
  content: '',
  sort: 0,
  status: 1
});

async function loadModels(p = 1) {
  if (!currentBrand.value) {
    models.value = [];
    total.value = 0;
    return;
  }
  page.value = p;
  modelLoading.value = true;
  try {
    const res = await brandModelList({
      brand_id: currentBrand.value.id,
      category: catFilter.value,
      keyword: keyword.value.trim(),
      page: p,
      pageSize: pageSize.value
    });
    const data = res.data || {};
    models.value = data.list || [];
    total.value = data.total || 0;
  } finally {
    modelLoading.value = false;
  }
}

async function openModel(row) {
  if (!row) {
    Object.assign(modelForm, {
      id: 0,
      category: catFilter.value || '变频器',
      model: '',
      series: '',
      summary: '',
      manual_title: '',
      manual_url: '',
      content: '',
      sort: 0,
      status: 1
    });
    modelVisible.value = true;
    return;
  }
  const detail = await brandModelDetail(row.id);
  const d = detail.data || row;
  Object.assign(modelForm, {
    id: d.id,
    category: d.category || '变频器',
    model: d.model || '',
    series: d.series || '',
    summary: d.summary || '',
    manual_title: d.manual_title || '',
    manual_url: d.manual_url || '',
    content: d.content || '',
    sort: Number(d.sort) || 0,
    status: Number(d.status) === 0 ? 0 : 1
  });
  modelVisible.value = true;
}

async function submitModel() {
  if (!modelForm.model.trim()) {
    ElMessage.warning('型号不能为空');
    return;
  }
  if (!currentBrand.value) {
    ElMessage.warning('请先选择品牌');
    return;
  }
  modelSaving.value = true;
  try {
    await brandModelSave({
      ...modelForm,
      brand_id: currentBrand.value.id
    });
    ElMessage.success('型号资料已保存');
    modelVisible.value = false;
    await loadModels(page.value);
    await loadBrands();
  } finally {
    modelSaving.value = false;
  }
}

async function removeModel(row) {
  try {
    await ElMessageBox.confirm(`确定删除「${row.model}」？`, '删除确认', { type: 'warning' });
  } catch (e) {
    return;
  }
  await brandModelRemove(row.id);
  ElMessage.success('已删除');
  await loadModels(page.value);
  await loadBrands();
}

onMounted(() => {
  loadBrands();
});
</script>

<style scoped>
.brand-page {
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

.cur-brand {
  font-style: normal;
  color: #909399;
}

.brand-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 8px;
  border-radius: 6px;
  cursor: pointer;
  border: 1px solid transparent;
  transition: background 0.15s;
}

.brand-row:hover {
  background: #f5f7fa;
}

.brand-row.active {
  background: #ecf5ff;
  border-color: #b3d8ff;
}

.brand-badge {
  max-width: 120px;
  min-width: 34px;
  height: 34px;
  border-radius: 8px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 700;
  padding: 0 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.brand-info {
  flex: 1;
  min-width: 0;
}

.brand-name {
  font-size: 14px;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 6px;
}

.brand-sub {
  font-size: 12px;
  color: #909399;
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.brand-ops {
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
