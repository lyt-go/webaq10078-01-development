<template>
  <section class="page observations">
    <header class="page-head">
      <div>
        <h2>断面观测对照</h2>
        <p class="page-desc">核查相邻站点的水位和降雨，把需办理的观测抄录到水位记录。</p>
      </div>
      <button class="btn" type="button" @click="compare">读取三站手簿</button>
    </header>
    <div role="status">{{ message }}</div>
    <article v-for="station in stations" :key="station.code" class="observation-sheet" :data-station="station.code">
      <h3>{{ station.name }}</h3>
      <p>警戒水位 {{ station.alert }} 米</p>
      <p v-if="errors[station.code]" class="error-text">{{ errors[station.code] }}</p>
      <p v-else-if="!results[station.code]">手簿尚未读取</p>
      <table v-else class="data-table">
        <thead>
          <tr><th>观测时刻</th><th>水位（米）</th><th>流量（立方米/秒）</th><th>雨量（毫米）</th><th>办理</th></tr>
        </thead>
        <tbody>
          <tr v-for="row in results[station.code]" :key="`${row.id}/${row.revision}`">
            <td>{{ row.time }} · 第 {{ row.revision }} 版</td><td>{{ row.level }}</td><td>{{ row.flow }}</td><td>{{ row.rainfall }}</td>
            <td><button class="link" type="button" @click="record(station, row)">抄录 {{ row.id }}</button></td>
          </tr>
        </tbody>
      </table>
    </article>
    <RouterLink to="/water_level">前往水位记录办理</RouterLink>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { readObservations, recordObservation, stations } from '@/patrol/observations'
import type { Observation, Station } from '@/patrol/observations'

const results = ref<Record<string, Observation[]>>({})
const errors = ref<Record<string, string>>({})
const message = ref('')
let compareRound = 0

async function compare() {
  const round = ++compareRound
  results.value = {}
  errors.value = {}
  message.value = '正在读取手簿'
  for (const station of stations) {
    try {
      const rows = await readObservations(station)
      if (round !== compareRound) return
      results.value[station.code] = rows
    } catch (error) {
      if (round !== compareRound) return
      errors.value[station.code] = error instanceof Error ? error.message : '手簿读取失败'
    }
  }
  message.value = `已读取 ${Object.keys(results.value).length} 站`
}

function record(station: Station, row: Observation) {
  message.value = recordObservation(station, row).message
}
</script>

<style scoped>
.observation-sheet { margin: 1rem 0; }
.observation-sheet h3 { margin-bottom: 0; }
</style>
