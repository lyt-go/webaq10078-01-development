import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'fish_survey'
export const ENTITY = '鱼类调查'
export const NAME = '鱼类调查'
export const OPERATION_TERM = "登记调查"
export const FIELDS = ["鱼种名称", "捕获数量", "调查方法", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["鱼种名称", "捕获数量", "调查方法"]
export const STATUS_ORDER = ["待调查", "已调查", "已复核", "已归档"]
export const ACTION_RULES: Record<string, string> = {"登记调查": "已调查", "复核数据": "已复核", "归档记录": "已归档"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const species = values['鱼种名称']?.trim()
  if (species && species.includes('入侵')) {
    const algaeRows = _allRows['algae_bloom'] ?? []
    if (algaeRows.length === 0) {
      issues.push('发现入侵鱼种但藻华监测模块无记录')
    }
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const checked = rows.filter(r => r.status === '已复核' || r.status === '已归档').length
  const archived = rows.filter(r => r.status === '已归档').length
  const checkRate = total > 0 ? Math.round((checked / total) * 100) : 0
  const bySpecies: Record<string, number> = {}
  for (const r of rows) {
    const sp = String(r['鱼种名称'] ?? '未知')
    bySpecies[sp] = (bySpecies[sp] || 0) + 1
  }
  let totalCount = 0
  for (const r of rows) totalCount += parseInt(String(r['捕获数量'] ?? '0'), 10) || 0
  return { total, checked, archived, checkRate, bySpecies, totalCount }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  for (const r of rows) {
    const count = parseInt(String(r['捕获数量'] ?? '-1'), 10)
    if (count < 0) anomalies.push({ id: Number(r.id), reason: `捕获数量${count}为负数` })
  }
  return { anomalies, total: anomalies.length }
}

export function domainSnapshot(rows: EntryRow[]) {
  const stats = aggregations(rows)
  const anomalyCheck = detectAnomalies(rows)
  return {
    module: MODULE, entity: ENTITY, artifact: `${ENTITY}状态记录`, count: rows.length,
    abnormal: rows.filter((r) => r.abnormal).length,
    byStatus: Object.fromEntries(STATUS_ORDER.map((s) => [s, rows.filter((r) => r.status === s).length])),
    aggregations: stats, anomalyCount: anomalyCheck.total,
  }
}