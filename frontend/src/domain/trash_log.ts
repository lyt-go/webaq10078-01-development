import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'trash_log'
export const ENTITY = '垃圾漂浮'
export const NAME = '垃圾漂浮'
export const OPERATION_TERM = "登记漂浮"
export const FIELDS = ["漂浮物类型", "覆盖面积", "发现位置", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["漂浮物类型", "覆盖面积", "发现位置"]
export const STATUS_ORDER = ["待记录", "已记录", "已通知", "已清理"]
export const ACTION_RULES: Record<string, string> = {"登记漂浮": "已记录", "通知保洁": "已通知", "标记清理": "已清理"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const location = values['发现位置']?.trim()
  if (location) {
    const sectionRows = _allRows['river_section'] ?? []
    if (sectionRows.length > 0 && !sectionRows.some(r => String(r['起止桩号'] ?? '').includes(location))) {
      issues.push(`发现位置「${location}」与现有河段桩号不匹配`)
    }
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const notified = rows.filter(r => r.status === '已通知' || r.status === '已清理').length
  const cleaned = rows.filter(r => r.status === '已清理').length
  const cleanRate = total > 0 ? Math.round((cleaned / total) * 100) : 0
  const byType: Record<string, number> = {}
  for (const r of rows) {
    const t = String(r['漂浮物类型'] ?? '未知')
    byType[t] = (byType[t] || 0) + 1
  }
  let totalArea = 0
  for (const r of rows) totalArea += parseFloat(String(r['覆盖面积'] ?? '0')) || 0
  return { total, notified, cleaned, cleanRate, byType, totalArea }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  for (const r of rows) {
    const area = parseFloat(String(r['覆盖面积'] ?? '-1'))
    if (area < 0) anomalies.push({ id: Number(r.id), reason: `覆盖面积${area}为负数` })
    if (area > 1000) anomalies.push({ id: Number(r.id), reason: `覆盖面积${area}m²过大` })
  }
  return { anomalies, total: anomalies.length }
}

export function domainSnapshot(rows: EntryRow[]) {
  const stats = aggregations(rows)
  const anomalyCheck = detectAnomalies(rows)
  return {
    module: MODULE, entity: ENTITY, artifact: `${ENTITY}状态记录`, count: rows.length,
    abnormal: rows.filter((row) => row.abnormal).length,
    byStatus: Object.fromEntries(STATUS_ORDER.map((s) => [s, rows.filter((r) => r.status === s).length])),
    aggregations: stats, anomalyCount: anomalyCheck.total,
  }
}