import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'sand_mining'
export const ENTITY = '采砂监控'
export const NAME = '采砂监控'
export const OPERATION_TERM = "标记发现"
export const FIELDS = ["采砂位置", "采砂规模", "许可编号", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["采砂位置", "采砂规模", "许可编号"]
export const STATUS_ORDER = ["待确认", "已核验", "已上报", "已停机"]
export const ACTION_RULES: Record<string, string> = {"标记发现": "已核验", "核验许可": "已核验", "上报水政": "已上报"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const license = values['许可编号']?.trim()
  if (license === '无证') {
    const punishRows = _allRows['punishment_log'] ?? []
    if (punishRows.length === 0) {
      issues.push('发现无证采砂但执法记录模块尚无数据')
    }
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const verified = rows.filter(r => r.status === '已核验').length
  const reported = rows.filter(r => r.status === '已上报').length
  const illegal = rows.filter(r => String(r['许可编号'] ?? '') === '无证').length
  const verifyRate = total > 0 ? Math.round((verified / total) * 100) : 0
  const byScale: Record<string, number> = {}
  for (const r of rows) {
    const s = String(r['采砂规模'] ?? '未知')
    byScale[s] = (byScale[s] || 0) + 1
  }
  return { total, verified, reported, illegal, verifyRate, byScale }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  for (const r of rows) {
    const location = String(r['采砂位置'] ?? '')
    const license = String(r['许可编号'] ?? '')
    if (!location) anomalies.push({ id: Number(r.id), reason: '缺少采砂位置' })
    if (!license) anomalies.push({ id: Number(r.id), reason: '缺少许可编号' })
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