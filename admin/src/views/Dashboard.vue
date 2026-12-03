<template>
  <div class="page-container">
    <el-row :gutter="16">
      <el-col v-for="item in stats.tables" :key="item.table" :span="6" style="margin-bottom: 16px">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-label">{{ item.label }}</div>
          <div class="stat-value">{{ item.total }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never">
      <template #header>
        <span style="font-weight: 600">最近 7 天新增工单</span>
      </template>
      <el-table :data="stats.weekLedger" stripe style="width: 100%">
        <el-table-column prop="day" label="日期" min-width="180">
          <template #default="{ row }">{{ formatDay(row.day) }}</template>
        </el-table-column>
        <el-table-column prop="total" label="新增工单数" min-width="160" />
      </el-table>
      <el-empty v-if="!stats.weekLedger.length" description="最近 7 天暂无工单" />
    </el-card>
  </div>
</template>

<script setup>
import { reactive, onMounted } from 'vue';
import { getStats } from '../api';

const stats = reactive({ tables: [], weekLedger: [] });

onMounted(async () => {
  const data = await getStats();
  stats.tables = data.tables;
  stats.weekLedger = data.weekLedger;
});

function formatDay(value) {
  if (!value) return '';
  return new Date(value).toISOString().slice(0, 10);
}
</script>
