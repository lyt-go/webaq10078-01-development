import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'outfall_log'
export const ENTITY = '排污口登记'
export const NAME = '排污口登记'
export const OPERATION_TERM = "登记排污口"
export const FIELDS = ["排污口编号", "排放类型", "排放状态", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["排污口编号", "排放类型", "排放状态"]
export const STATUS_ORDER = ["待核验", "已登记", "已上报", "已封堵"]
export const ACTION_RULES: Record<string, string> = {"登记排污口": "已登记", "上报执法": "已上报", "标记封堵": "已封堵"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const status = values['排放状态']?.trim()
  if (status === '非法排放') {
    const punishRows = _allRows['punishment_log'] ?? []
    if (punishRows.length === 0) {
      issues.push('存在非法排放但执法记录模块尚无数据')
    }
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const reported = rows.filter(r => r.status === '已上报' || r.status === '已封堵').length
  const sealed = rows.filter(r => r.status === '已封堵').length
  const sealRate = total > 0 ? Math.round((sealed / total) * 100) : 0
  // 排放类型分布
  const byType: Record<string, number> = {}
  for (const r of rows) {
    const t = String(r['排放类型'] ?? '未知')
    byType[t] = (byType[t] || 0) + 1
  }
  // 排放状态分布
  const byStatus: Record<string, number> = {}
  for (const r of rows) {
    const s = String(r['排放状态'] ?? '未知')
    byStatus[s] = (byStatus[s] || 0) + 1
  }
  return { total, reported, sealed, sealRate, byType, byStatus }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  const seen = new Set<string>()
  for (const r of rows) {
    const outfallId = String(r['排污口编号'] ?? '')
    if (outfallId && seen.has(outfallId)) {
      anomalies.push({ id: Number(r.id), reason: `排污口编号「${outfallId}」重复` })
    }
    if (outfallId) seen.add(outfallId)
    // 非法排放长时间未上报
    if (String(r['排放状态'] ?? '') === '非法排放' && r.status === '已登记') {
      anomalies.push({ id: Number(r.id), reason: `非法排污口「${outfallId}」已登记但未上报执法` })
    }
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