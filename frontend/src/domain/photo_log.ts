import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'photo_log'
export const ENTITY = '现场照片'
export const NAME = '现场照片'
export const OPERATION_TERM = "上传照片"
export const FIELDS = ["拍摄位置", "拍摄方向", "拍摄日期", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["拍摄位置", "拍摄方向", "拍摄日期"]
export const STATUS_ORDER = ["待上传", "已关联", "已退回", "已归档"]
export const ACTION_RULES: Record<string, string> = {"上传照片": "已关联", "关联河段": "已关联", "退回重拍": "待上传"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const location = values['拍摄位置']?.trim()
  if (location) {
    const sectionRows = _allRows['river_section'] ?? []
    if (sectionRows.length > 0 && !sectionRows.some(r => String(r['起止桩号'] ?? '').includes(location) || String(r['河段编号'] ?? '') === location)) {
      issues.push(`拍摄位置「${location}」与现有河段信息不匹配`)
    }
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const linked = rows.filter(r => r.status === '已关联' || r.status === '已归档').length
  const archived = rows.filter(r => r.status === '已归档').length
  const linkRate = total > 0 ? Math.round((linked / total) * 100) : 0
  const byDirection: Record<string, number> = {}
  for (const r of rows) {
    const d = String(r['拍摄方向'] ?? '未知')
    byDirection[d] = (byDirection[d] || 0) + 1
  }
  return { total, linked, archived, linkRate, byDirection }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  for (const r of rows) {
    const location = String(r['拍摄位置'] ?? '')
    if (!location) anomalies.push({ id: Number(r.id), reason: '缺少拍摄位置' })
    if (r.status === '已退回') {
      anomalies.push({ id: Number(r.id), reason: `照片于位置「${location}」已被退回，需重拍` })
    }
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