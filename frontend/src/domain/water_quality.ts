import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'water_quality'
export const ENTITY = '水质检测'
export const NAME = '水质检测'
export const OPERATION_TERM = "登记检测"
export const FIELDS = ["检测断面", "溶解氧", "氨氮含量", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["检测断面", "溶解氧", "氨氮含量"]
export const STATUS_ORDER = ["待检测", "已检测", "已预警", "已处理"]
export const ACTION_RULES: Record<string, string> = {"登记检测": "已检测", "触发预警": "已预警", "登记处理": "已处理"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const section = values['检测断面']?.trim()
  if (!section) return issues
  // 检测断面是否在河段中存在
  const sectionRows = _allRows['river_section'] ?? []
  if (!sectionRows.some(row => String(row['河段编号'] ?? '') === section)) {
    issues.push(`检测断面「${section}」不在巡查河段范围`)
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const warned = rows.filter(r => r.status === '已预警' || r.status === '已处理').length
  const handled = rows.filter(r => r.status === '已处理').length
  const warnRate = total > 0 ? Math.round((warned / total) * 100) : 0
  // 溶解氧统计
  let totalDo = 0
  for (const r of rows) totalDo += parseFloat(String(r['溶解氧'] ?? '0')) || 0
  const avgDo = total > 0 ? Math.round((totalDo / total) * 10) / 10 : 0
  // 氨氮统计
  let totalNh3 = 0
  for (const r of rows) totalNh3 += parseFloat(String(r['氨氮含量'] ?? '0')) || 0
  const avgNh3 = total > 0 ? Math.round((totalNh3 / total) * 10) / 10 : 0
  return { total, warned, handled, warnRate, avgDo, avgNh3 }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  for (const r of rows) {
    const doVal = parseFloat(String(r['溶解氧'] ?? '-1'))
    const nh3 = parseFloat(String(r['氨氮含量'] ?? '-1'))
    // 溶解氧异常（过低）
    if (doVal < 0) anomalies.push({ id: Number(r.id), reason: `溶解氧${doVal}为负数` })
    if (doVal >= 0 && doVal < 2) anomalies.push({ id: Number(r.id), reason: `溶解氧${doVal}mg/L严重偏低` })
    // 氨氮异常（过高）
    if (nh3 < 0) anomalies.push({ id: Number(r.id), reason: `氨氮含量${nh3}为负数` })
    if (nh3 > 5) anomalies.push({ id: Number(r.id), reason: `氨氮含量${nh3}mg/L严重超标` })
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