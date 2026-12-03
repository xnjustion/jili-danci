<template>
  <div class="page-container">
    <el-card shadow="never">
      <el-table v-loading="loading" :data="rows" stripe border>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="openid" label="用户" width="200" show-overflow-tooltip />
        <el-table-column prop="type" label="计算器类型" min-width="150" show-overflow-tooltip />
        <el-table-column prop="content" label="输入参数" min-width="240" show-overflow-tooltip />
        <el-table-column prop="result" label="计算结果" min-width="240" show-overflow-tooltip />
        <el-table-column prop="create_time" label="时间" width="180" />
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
import { calcList } from '../api';

const loading = ref(false);
const rows = ref([]);
const total = ref(0);
const query = reactive({ page: 1, page_size: 10 });

async function fetchList() {
  loading.value = true;
  try {
    const data = await calcList(query);
    rows.value = data.list;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

onMounted(fetchList);
</script>
