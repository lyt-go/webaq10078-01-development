import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'bank_erosion'
export const ENTITY = '岸线冲刷'
export const NAME = '岸线冲刷'
export const OPERATION_TERM = "登记冲刷"
export const FIELDS = ["坍塌位置", "坍塌长度", "严重程度", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["坍塌位置", "坍塌长度", "严重程度"]
export const STATUS_ORDER = ["待记录", "已记录", "已列入", "已修复"]
export const ACTION_RULES: Record<string, string> = {"登记冲刷": "已记录", "列入计划": "已列入", "标记修复": "已修复"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const severity = values['严重程度']?.trim()
  if (severity === '严重') {
    const erosionRows = _allRows['restoration'] ?? []
    if (erosionRows.length === 0) {
      issues.push('存在严重岸线冲刷但治理工程模块尚无记录')
    }
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const planned = rows.filter(r => r.status === '已列入' || r.status === '已修复').length
  const repaired = rows.filter(r => r.status === '已修复').length
  const repairRate = total > 0 ? Math.round((repaired / total) * 100) : 0
  // 严重程度分布
  const bySeverity: Record<string, number> = {}
  for (const r of rows) {
    const s = String(r['严重程度'] ?? '未知')
    bySeverity[s] = (bySeverity[s] || 0) + 1
  }
  // 坍塌总长度
  let totalLength = 0
  for (const r of rows) totalLength += parseFloat(String(r['坍塌长度'] ?? '0')) || 0
  return { total, planned, repaired, repairRate, bySeverity, totalLength }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  for (const r of rows) {
    const length = parseFloat(String(r['坍塌长度'] ?? '-1'))
    if (length < 0) anomalies.push({ id: Number(r.id), reason: `坍塌长度${length}为负数` })
    if (length > 500) anomalies.push({ id: Number(r.id), reason: `坍塌长度${length}m过大` })
  }
  return { anomalies, total: anomalies.length }
}

export function domainSnapshot(rows: EntryRow[]) {
  const stats = aggregations(rows)
  const anomalyCheck = detectAnomalies(rows)
  return {
    module: MODULE,
    entity: ENTITY,
    artifact: `${ENTITY}状态记录`,
    count: rows.length,
    abnormal: rows.filter((row) => row.abnormal).length,
    byStatus: Object.fromEntries(
      STATUS_ORDER.map((status) => [status, rows.filter((row) => row.status === status).length]),
    ),
    aggregations: stats,
    anomalyCount: anomalyCheck.total,
  }
}