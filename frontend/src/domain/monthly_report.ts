import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'monthly_report'
export const ENTITY = '月度报告'
export const NAME = '月度报告'
export const OPERATION_TERM = "提交报告"
export const FIELDS = ["报告月份", "水质达标率", "排污口状态", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["报告月份", "水质达标率", "排污口状态"]
export const STATUS_ORDER = ["待编辑", "已提交", "已审核", "已公示"]
export const ACTION_RULES: Record<string, string> = {"提交报告": "已提交", "审核报告": "已审核", "公示报告": "已公示"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const rate = parseFloat(String(values['水质达标率'] ?? '-1'))
  if (rate < 0 || rate > 100) {
    issues.push(`水质达标率${rate}越界（应为0-100%）`)
  }
  const wqRows = _allRows['water_quality'] ?? []
  if (wqRows.length === 0) {
    issues.push('水质检测模块无数据，无法验证达标率')
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const approved = rows.filter(r => r.status === '已审核' || r.status === '已公示').length
  const published = rows.filter(r => r.status === '已公示').length
  const approveRate = total > 0 ? Math.round((approved / total) * 100) : 0
  let totalRate = 0
  for (const r of rows) totalRate += parseFloat(String(r['水质达标率'] ?? '0')) || 0
  const avgRate = total > 0 ? Math.round((totalRate / total) * 10) / 10 : 0
  return { total, approved, published, approveRate, avgRate }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  const seen = new Set<string>()
  for (const r of rows) {
    const month = String(r['报告月份'] ?? '')
    if (month && seen.has(month)) {
      anomalies.push({ id: Number(r.id), reason: `报告月份「${month}」存在重复报告` })
    }
    if (month) seen.add(month)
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