<template>
  <div class="app-shell">
    <aside class="app-side">
      <h1 class="app-title">河道巡查记录台</h1>
      <nav class="nav-list">
        <RouterLink v-for="item in navItems" :key="item.path" :to="item.path" class="nav-item">
          {{ item.label }}
        </RouterLink>
      </nav>
      <nav class="nav-list" aria-label="专项工作台">
        <RouterLink class="nav-item" to="/observations">断面观测对照</RouterLink>
        <RouterLink class="nav-item" to="/handover">现场交接册</RouterLink>
        <RouterLink class="nav-item" to="/reports">公示月报</RouterLink>
      </nav>
    </aside>
    <main class="app-main">
      <header class="app-head">
        <span class="head-desc">记录河道巡查的水质数据、排污口状况与岸线变化，按河段追踪治理进展。</span>
      </header>
      <RouterView :key="$route.path" />
    </main>
  </div>
</template>

<script setup lang="ts">
const navItems = [{ label: "运营概览", path: "/" }, { label: "巡查河段", path: "/river_section" }, { label: "水质检测", path: "/water_quality" }, { label: "排污口登记", path: "/outfall_log" }, { label: "岸线冲刷", path: "/bank_erosion" }, { label: "水位记录", path: "/water_level" }, { label: "垃圾漂浮", path: "/trash_log" }, { label: "藻华监测", path: "/algae_bloom" }, { label: "鱼类调查", path: "/fish_survey" }, { label: "堤防病害", path: "/embank_damage" }, { label: "采砂监控", path: "/sand_mining" }, { label: "现场照片", path: "/photo_log" }, { label: "雨量观测", path: "/rainfall" }, { label: "交班记录", path: "/shift_log" }, { label: "设备维护", path: "/equip_maint" }, { label: "月度报告", path: "/monthly_report" }, { label: "治理工程", path: "/restoration" }, { label: "应急预案", path: "/emergency_plan" }, { label: "执法记录", path: "/punishment_log" }]
</script>
