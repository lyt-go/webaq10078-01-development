import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'algae_bloom'
export const ENTITY = '藻华监测'
export const NAME = '藻华监测'
export const OPERATION_TERM = "登记监测"
export const FIELDS = ["藻类密度", "水华面积", "监测日期", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["藻类密度", "水华面积", "监测日期"]
export const STATUS_ORDER = ["待监测", "已监测", "已预警", "已处置"]
export const ACTION_RULES: Record<string, string> = {"登记监测": "已监测", "触发预警": "已预警", "登记处置": "已处置"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const density = parseFloat(String(values['藻类密度'] ?? '0'))
  if (density > 100) {
    const emergencyRows = _allRows['emergency_plan'] ?? []
    if (emergencyRows.filter(r => r.status === '已发布' || r.status === '已激活').length === 0) {
      issues.push(`藻类密度${density}偏高但无可用的应急预案`)
    }
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const warned = rows.filter(r => r.status === '已预警' || r.status === '已处置').length
  const disposed = rows.filter(r => r.status === '已处置').length
  const warnRate = total > 0 ? Math.round((warned / total) * 100) : 0
  let totalDensity = 0
  for (const r of rows) totalDensity += parseFloat(String(r['藻类密度'] ?? '0')) || 0
  const avgDensity = total > 0 ? Math.round((totalDensity / total) * 10) / 10 : 0
  return { total, warned, disposed, warnRate, avgDensity }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  for (const r of rows) {
    const density = parseFloat(String(r['藻类密度'] ?? '-1'))
    const area = parseFloat(String(r['水华面积'] ?? '-1'))
    if (density < 0) anomalies.push({ id: Number(r.id), reason: `藻类密度${density}为负数` })
    if (area < 0) anomalies.push({ id: Number(r.id), reason: `水华面积${area}为负数` })
    if (area > 100000) anomalies.push({ id: Number(r.id), reason: `水华面积${area}m²过大` })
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