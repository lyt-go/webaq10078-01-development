import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'emergency_plan'
export const ENTITY = '应急预案'
export const NAME = '应急预案'
export const OPERATION_TERM = "发布预案"
export const FIELDS = ["预案名称", "适用范围", "激活条件", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["预案名称", "适用范围", "激活条件"]
export const STATUS_ORDER = ["待发布", "已发布", "已激活", "已关闭"]
export const ACTION_RULES: Record<string, string> = {"发布预案": "已发布", "激活预案": "已激活", "关闭预案": "已关闭"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const condition = values['激活条件']?.trim()
  if (condition && condition.includes('水质')) {
    const wqRows = _allRows['water_quality'] ?? []
    if (wqRows.length === 0) {
      issues.push('应急预案依赖水质数据但水质检测模块无记录')
    }
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const published = rows.filter(r => r.status !== '待发布').length
  const activated = rows.filter(r => r.status === '已激活').length
  const closed = rows.filter(r => r.status === '已关闭').length
  const publishRate = total > 0 ? Math.round((published / total) * 100) : 0
  return { total, published, activated, closed, publishRate }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  for (const r of rows) {
    const condition = String(r['激活条件'] ?? '')
    if (!condition) anomalies.push({ id: Number(r.id), reason: '缺少激活条件' })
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