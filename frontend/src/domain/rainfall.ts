import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'rainfall'
export const ENTITY = '雨量观测'
export const NAME = '雨量观测'
export const OPERATION_TERM = "登记雨量"
export const FIELDS = ["观测时段", "降雨量", "降雨强度", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["观测时段", "降雨量", "降雨强度"]
export const STATUS_ORDER = ["待记录", "已记录", "已加密", "已恢复"]
export const ACTION_RULES: Record<string, string> = {"登记雨量": "已记录", "启动加密": "已加密", "恢复正常": "已恢复"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const intensity = values['降雨强度']?.trim()
  if (intensity === '暴雨' || intensity === '大暴雨') {
    const levelRows = _allRows['water_level'] ?? []
    if (levelRows.filter(r => r.status === '已通知').length === 0) {
      issues.push('暴雨预警下水位记录模块无通知记录')
    }
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const emergency = rows.filter(r => r.status === '已加密').length
  const restored = rows.filter(r => r.status === '已恢复').length
  const encryptRate = total > 0 ? Math.round((emergency / total) * 100) : 0
  const byIntensity: Record<string, number> = {}
  for (const r of rows) {
    const i = String(r['降雨强度'] ?? '未知')
    byIntensity[i] = (byIntensity[i] || 0) + 1
  }
  let totalRain = 0
  for (const r of rows) totalRain += parseFloat(String(r['降雨量'] ?? '0')) || 0
  const avgRain = total > 0 ? Math.round((totalRain / total) * 10) / 10 : 0
  return { total, emergency, restored, encryptRate, byIntensity, avgRain }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  for (const r of rows) {
    const rain = parseFloat(String(r['降雨量'] ?? '-1'))
    if (rain < 0) anomalies.push({ id: Number(r.id), reason: `降雨量${rain}为负数` })
    if (rain > 500) anomalies.push({ id: Number(r.id), reason: `降雨量${rain}mm异常过大` })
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