import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'river_section'
export const ENTITY = '巡查河段'
export const NAME = '巡查河段'
export const OPERATION_TERM = "开启巡查"
export const FIELDS = ["河段编号", "河流名称", "起止桩号", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["河段编号", "河流名称", "起止桩号"]
export const STATUS_ORDER = ["待巡查", "巡查中", "已巡查", "已归档"]
export const ACTION_RULES: Record<string, string> = {"开启巡查": "巡查中", "标记已巡查": "已巡查", "归档记录": "已归档"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const sectionId = values['河段编号']?.trim()
  if (!sectionId) return issues
  // 河段编号是否在水质检测中有记录
  const wqRows = _allRows['water_quality'] ?? []
  if (wqRows.some(row => String(row['检测断面'] ?? '') === sectionId)) {
    issues.push(`河段编号「${sectionId}」在水质检测中已有记录`)
  }
  // 河段编号是否在排污口登记中有记录
  const outfallRows = _allRows['outfall_log'] ?? []
  if (outfallRows.some(row => String(row['排污口编号'] ?? '') === sectionId)) {
    issues.push(`河段编号「${sectionId}」在排污口登记中已有记录`)
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const active = rows.filter(r => r.status === '巡查中' || r.status === '已巡查').length
  const archived = rows.filter(r => r.status === '已归档').length
  const activeRate = total > 0 ? Math.round((active / total) * 100) : 0
  // 按河流名称分布
  const byRiver: Record<string, number> = {}
  for (const r of rows) {
    const name = String(r['河流名称'] ?? '未知')
    byRiver[name] = (byRiver[name] || 0) + 1
  }
  return { total, active, archived, activeRate, byRiver }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const all = _allRows ?? allRows()
  const anomalies: { id: number; reason: string }[] = []
  const seen = new Set<string>()
  for (const r of rows) {
    const sectionId = String(r['河段编号'] ?? '')
    if (sectionId && seen.has(sectionId)) {
      anomalies.push({ id: Number(r.id), reason: `河段编号「${sectionId}」重复` })
    }
    if (sectionId) seen.add(sectionId)
    // 已归档但水质检测仍有未处理预警
    if (r.status === '已归档') {
      const wqRows = all['water_quality'] ?? []
      if (wqRows.some(wr => String(wr['检测断面'] ?? '') === sectionId && wr.status === '已预警')) {
        anomalies.push({ id: Number(r.id), reason: `已归档河段「${sectionId}」仍有未处理的水质预警` })
      }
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