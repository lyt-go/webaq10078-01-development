import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'restoration'
export const ENTITY = '治理工程'
export const NAME = '治理工程'
export const OPERATION_TERM = "标记启动"
export const FIELDS = ["工程名称", "治理河段", "工程进度", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["工程名称", "治理河段", "工程进度"]
export const STATUS_ORDER = ["待启动", "施工中", "已完工", "已验收"]
export const ACTION_RULES: Record<string, string> = {"标记启动": "施工中", "登记进度": "施工中", "申请验收": "已验收"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const section = values['治理河段']?.trim()
  if (section) {
    const sectionRows = _allRows['river_section'] ?? []
    if (!sectionRows.some(r => String(r['河段编号'] ?? '') === section || String(r['河流名称'] ?? '') === section)) {
      issues.push(`治理河段「${section}」不在巡查河段范围`)
    }
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const active = rows.filter(r => r.status === '施工中').length
  const completed = rows.filter(r => r.status === '已完工' || r.status === '已验收').length
  const accepted = rows.filter(r => r.status === '已验收').length
  const completeRate = total > 0 ? Math.round((completed / total) * 100) : 0
  const byProgress: Record<string, number> = {}
  for (const r of rows) {
    const p = String(r['工程进度'] ?? '未知')
    byProgress[p] = (byProgress[p] || 0) + 1
  }
  return { total, active, completed, accepted, completeRate, byProgress }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  for (const r of rows) {
    const progress = String(r['工程进度'] ?? '')
    if (!progress) anomalies.push({ id: Number(r.id), reason: '缺少工程进度' })
    if (r.status === '施工中' && !progress.includes('%')) {
      anomalies.push({ id: Number(r.id), reason: `进度「${progress}」格式不规范，建议使用百分比` })
    }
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