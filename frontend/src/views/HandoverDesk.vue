<template>
  <section class="page handover-desk">
    <header class="page-head">
      <div>
        <h2>现场交接册</h2>
        <p class="page-desc">查阅外业记录，勾选准备接手的单据并送到各自的工作台。</p>
      </div>
    </header>
    <div class="filter-bar">
      <label class="filter-item"><span>外业交班</span>
        <select v-model="choice">
          <option v-for="item in packetChoices" :key="item.key" :value="item.key">{{ item.label }}</option>
        </select>
      </label>
      <button class="btn" type="button" @click="openSample">查阅交接册</button>
      <label class="filter-item"><span>打开本地交接册</span><input type="file" accept="application/json,.json" @change="openFile"></label>
    </div>
    <div role="status">{{ message }}</div>
    <div v-if="packet">
      <h3>{{ packet.title }} · {{ packet.number }}</h3>
      <p>{{ packet.sender }} → {{ packet.recipient }} · {{ packet.created }}</p>
      <table class="data-table">
        <thead><tr><th>签收</th><th>单号</th><th>河段</th><th>业务</th><th>记录</th><th>办理</th></tr></thead>
        <tbody>
          <tr v-for="slip in packet.slips" :key="slip.reference">
            <td><input v-model="selected" type="checkbox" :value="slip.reference" :aria-label="`选中 ${slip.reference}`"></td>
            <td>{{ slip.reference }}</td><td>{{ slip.section }}</td><td>{{ slipTitle(slip) }}</td>
            <td>{{ Object.values(slip.fields).join(' · ') }}</td>
            <td><RouterLink :to="`/${slip.module}`">前往{{ slipTitle(slip) }}</RouterLink></td>
          </tr>
        </tbody>
      </table>
      <p><button class="btn primary" type="button" :disabled="!selected.length" @click="receiveSelected">签收所选单据</button></p>
      <ul v-if="receipts.length" aria-label="签收结果">
        <li v-for="receipt in receipts" :key="receipt.reference">{{ receipt.reference }} · {{ receipt.message }}</li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { fetchPacket, packetChoices, readPacket, receiveSlip, slipTitle } from '@/patrol/handover'
import type { Packet } from '@/patrol/handover'

const choice = ref(packetChoices[0].key)
const packet = ref<Packet>()
const selected = ref<string[]>([])
const message = ref('')
const receipts = ref<ReturnType<typeof receiveSlip>[]>([])

function usePacket(next: Packet) {
  for (const slip of next.slips) slipTitle(slip)
  packet.value = next
  selected.value = []
  receipts.value = []
  message.value = `${next.slips.length} 张单据可供核对`
}

async function openSample() {
  try {
    usePacket(await fetchPacket(choice.value))
  } catch (error) {
    message.value = error instanceof Error ? error.message : '交接册读取失败'
  }
}

async function openFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.item(0)
  if (!file) return
  try {
    usePacket(readPacket(await file.text()))
  } catch (error) {
    message.value = error instanceof Error ? error.message : '交接册读取失败'
  } finally {
    input.value = ''
  }
}

function receiveSelected() {
  const book = packet.value
  if (!book) return
  const chosen = new Set(selected.value)
  receipts.value = book.slips.filter(slip => chosen.has(slip.reference)).map(slip => receiveSlip(book, slip))
  message.value = `${receipts.value.filter(item => item.ok).length} 张单据已签收`
}
</script>
