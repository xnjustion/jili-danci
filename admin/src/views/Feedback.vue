<template>
  <div class="page-container">
    <el-card shadow="never">
      <el-table v-loading="loading" :data="rows" stripe border>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="openid" label="用户 openid" width="260" show-overflow-tooltip />
        <el-table-column prop="content" label="反馈内容" min-width="320" show-overflow-tooltip />
        <el-table-column prop="create_time" label="提交时间" width="180" />
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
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
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { feedbackList, feedbackRemove } from '../api';

const loading = ref(false);
const rows = ref([]);
const total = ref(0);
const query = reactive({ page: 1, page_size: 10 });

async function fetchList() {
  loading.value = true;
  try {
    const data = await feedbackList(query);
    rows.value = data.list;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

async function handleDelete(row) {
  await ElMessageBox.confirm('确定删除这条反馈吗？', '删除确认', { type: 'warning' });
  await feedbackRemove(row.id);
  ElMessage.success('已删除');
  fetchList();
}

onMounted(fetchList);
</script>
