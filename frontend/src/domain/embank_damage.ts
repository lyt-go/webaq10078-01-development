import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'embank_damage'
export const ENTITY = '堤防病害'
export const NAME = '堤防病害'
export const OPERATION_TERM = "确认病害"
export const FIELDS = ["病害类型", "病害位置", "严重等级", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["病害类型", "病害位置", "严重等级"]
export const STATUS_ORDER = ["待确认", "已确认", "已维修", "已验收"]
export const ACTION_RULES: Record<string, string> = {"确认病害": "已确认", "登记维修": "已维修", "申请验收": "已验收"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const level = values['严重等级']?.trim()
  if (level === '高危') {
    const emergenceRows = _allRows['emergency_plan'] ?? []
    if (emergenceRows.filter(r => r.status === '已激活').length === 0) {
      issues.push('存在高危堤防病害但应急预案未激活')
    }
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const repaired = rows.filter(r => r.status === '已维修' || r.status === '已验收').length
  const accepted = rows.filter(r => r.status === '已验收').length
  const repairRate = total > 0 ? Math.round((repaired / total) * 100) : 0
  const byType: Record<string, number> = {}
  for (const r of rows) {
    const t = String(r['病害类型'] ?? '未知')
    byType[t] = (byType[t] || 0) + 1
  }
  const byLevel: Record<string, number> = {}
  for (const r of rows) {
    const l = String(r['严重等级'] ?? '未知')
    byLevel[l] = (byLevel[l] || 0) + 1
  }
  return { total, repaired, accepted, repairRate, byType, byLevel }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  for (const r of rows) {
    const level = String(r['严重等级'] ?? '')
    if (!level) anomalies.push({ id: Number(r.id), reason: '缺少严重等级' })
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