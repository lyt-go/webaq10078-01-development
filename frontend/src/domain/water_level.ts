import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'water_level'
export const ENTITY = '水位记录'
export const NAME = '水位记录'
export const OPERATION_TERM = "登记水位"
export const FIELDS = ["观测时刻", "水位高程", "流量数值", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["观测时刻", "水位高程", "流量数值"]
export const STATUS_ORDER = ["待记录", "已记录", "已通知", "已回落"]
export const ACTION_RULES: Record<string, string> = {"登记水位": "已记录", "发送通知": "已通知", "标记回落": "已回落"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const level = parseFloat(String(values['水位高程'] ?? '0'))
  // 水位与降雨量关联
  const rainRows = _allRows['rainfall'] ?? []
  if (level > 10 && rainRows.length === 0) {
    issues.push(`水位高程${level}m偏高，建议同步记录降雨量数据`)
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const notified = rows.filter(r => r.status === '已通知' || r.status === '已回落').length
  const receded = rows.filter(r => r.status === '已回落').length
  const alertRate = total > 0 ? Math.round((notified / total) * 100) : 0
  let totalLevel = 0, maxLevel = -Infinity, minLevel = Infinity
  for (const r of rows) {
    const l = parseFloat(String(r['水位高程'] ?? '0')) || 0
    totalLevel += l
    if (l > maxLevel) maxLevel = l
    if (l < minLevel) minLevel = l
  }
  const avgLevel = total > 0 ? Math.round((totalLevel / total) * 100) / 100 : 0
  if (minLevel === Infinity) minLevel = 0
  if (maxLevel === -Infinity) maxLevel = 0
  return { total, notified, receded, alertRate, avgLevel, maxLevel, minLevel }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  for (const r of rows) {
    const level = parseFloat(String(r['水位高程'] ?? '0'))
    const flow = parseFloat(String(r['流量数值'] ?? '0'))
    if (level < 0) anomalies.push({ id: Number(r.id), reason: `水位高程${level}m为负数` })
    if (flow < 0) anomalies.push({ id: Number(r.id), reason: `流量数值${flow}为负数` })
    if (level > 50) anomalies.push({ id: Number(r.id), reason: `水位高程${level}m异常偏高` })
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