<template>
  <div class="page-container">
    <el-card shadow="never">
      <div class="toolbar">
        <el-input
          v-model="query.keyword"
          placeholder="项目 / 设备 / openid"
          clearable
          style="width: 260px"
          @keyup.enter="handleSearch"
        />
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <el-button @click="handleReset">重置</el-button>
      </div>

      <el-table v-loading="loading" :data="rows" stripe border>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="openid" label="用户" width="200" show-overflow-tooltip />
        <el-table-column prop="project_name" label="项目名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="address" label="地址" min-width="150" show-overflow-tooltip />
        <el-table-column prop="device_name" label="设备" min-width="130" show-overflow-tooltip />
        <el-table-column prop="fault_desc" label="故障现象" min-width="170" show-overflow-tooltip />
        <el-table-column prop="solve_method" label="处理方案" min-width="170" show-overflow-tooltip />
        <el-table-column prop="replace_part" label="更换配件" min-width="140" show-overflow-tooltip />
        <el-table-column prop="create_time" label="创建时间" width="170" />
        <el-table-column prop="update_time" label="更新时间" width="170" />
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
import { ledgerList } from '../api';

const loading = ref(false);
const rows = ref([]);
const total = ref(0);
const query = reactive({ keyword: '', page: 1, page_size: 10 });

async function fetchList() {
  loading.value = true;
  try {
    const data = await ledgerList(query);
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
  query.page = 1;
  fetchList();
}

onMounted(fetchList);
</script>
