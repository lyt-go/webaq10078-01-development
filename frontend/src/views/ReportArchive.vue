<template>
  <section class="page report-archive">
    <header class="page-head">
      <div><h2>公示月报</h2><p class="page-desc">按月回查已发版本，发现需要重核的口径时开具复核记录。</p></div>
    </header>
    <div class="filter-bar">
      <label class="filter-item"><span>选择公示月份</span><select v-model="month"><option v-for="item in reportMonths" :key="item">{{ item }}</option></select></label>
      <button class="btn" type="button" @click="load">查阅已公示版本</button>
    </div>
    <p role="status">{{ message }}</p>
    <div v-if="report">
      <h3>{{ report.month }} · {{ report.version }}</h3>
      <dl><dt>水质达标率</dt><dd>{{ report.passRate }}%</dd><dt>排污口状态</dt><dd>{{ report.outletCondition }}</dd><dt>发布日期</dt><dd>{{ report.published }}</dd></dl>
      <table v-if="appendix" class="data-table">
        <thead><tr><th>证据编号</th><th>河段</th><th>项目</th><th>结果</th><th>来源</th></tr></thead>
        <tbody><tr v-for="finding in appendix.findings" :key="finding.reference">
          <td>{{ finding.reference }}</td><td>{{ finding.section }}</td><td>{{ finding.type }}</td><td>{{ finding.result }}</td><td>{{ finding.source }}</td>
        </tr></tbody>
      </table>
      <ul class="publication-actions">
        <li><button class="btn" type="button" @click="followup">发起版本复核</button></li>
        <li><RouterLink to="/monthly_report">前往月度报告</RouterLink></li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { fetchReportFile, reportMonths, startFollowup } from '@/patrol/reports'
import type { ReportAppendix, ReportHeader } from '@/patrol/reports'

const month = ref(reportMonths[0])
const report = ref<ReportHeader>()
const appendix = ref<ReportAppendix>()
const message = ref('')
let loadRound = 0

async function load() {
  const round = ++loadRound
  const requestedMonth = month.value
  report.value = undefined
  appendix.value = undefined
  message.value = '正在读取公示版'
  try {
    const header = await fetchReportFile<ReportHeader>(requestedMonth, 'header')
    if (round !== loadRound) return
    report.value = header
    const details = await fetchReportFile<ReportAppendix>(requestedMonth, 'appendix')
    if (round !== loadRound) return
    appendix.value = details
    message.value = `${details.findings.length} 条公示明细`
  } catch (error) {
    if (round !== loadRound) return
    message.value = error instanceof Error ? error.message : '公示版读取失败'
  }
}

function followup() {
  if (report.value) message.value = startFollowup(report.value).message
}
</script>

<style scoped>
dl { display: grid; grid-template-columns: max-content 1fr; gap: .5rem 1rem; }
dd { margin: 0; }
.publication-actions { display: flex; align-items: center; gap: 1rem; list-style: none; padding: 0; }
</style>
