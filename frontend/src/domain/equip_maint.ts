import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'equip_maint'
export const ENTITY = '设备维护'
export const NAME = '设备维护'
export const OPERATION_TERM = "登记维护"
export const FIELDS = ["设备名称", "维护类型", "维护日期", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["设备名称", "维护类型", "维护日期"]
export const STATUS_ORDER = ["待维护", "已维护", "已校准", "已更换"]
export const ACTION_RULES: Record<string, string> = {"登记维护": "已维护", "完成校准": "已校准", "更换设备": "已更换"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(_values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  // 设备维护与水质检测设备关联，已更换设备影响检测计划
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const calibrated = rows.filter(r => r.status === '已校准').length
  const replaced = rows.filter(r => r.status === '已更换').length
  const maintRate = total > 0 ? Math.round(((rows.length - rows.filter(r => r.status === '待维护').length) / total) * 100) : 0
  const byType: Record<string, number> = {}
  for (const r of rows) {
    const t = String(r['维护类型'] ?? '未知')
    byType[t] = (byType[t] || 0) + 1
  }
  return { total, calibrated, replaced, maintRate, byType }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  for (const r of rows) {
    const name = String(r['设备名称'] ?? '')
    const maintDate = String(r['维护日期'] ?? '')
    if (!name) anomalies.push({ id: Number(r.id), reason: '缺少设备名称' })
    if (r.status === '待维护' && maintDate) {
      const days = Math.floor((Date.now() - new Date(maintDate).getTime()) / 86400000)
      if (days > 90) anomalies.push({ id: Number(r.id), reason: `设备「${name}」超期${days}天未维护` })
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