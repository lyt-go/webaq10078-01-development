import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'shift_log'
export const ENTITY = '交班记录'
export const NAME = '交班记录'
export const OPERATION_TERM = "发起交接"
export const FIELDS = ["交班时刻", "交班人员", "接班人员", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["交班时刻", "交班人员", "接班人员"]
export const STATUS_ORDER = ["待交接", "已交接", "已确认", "已完成"]
export const ACTION_RULES: Record<string, string> = {"发起交接": "已交接", "完成交接": "已交接", "确认签收": "已确认"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const from = values['交班人员']?.trim()
  const to = values['接班人员']?.trim()
  if (from && to && from === to) {
    issues.push('交班人员与接班人员相同')
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const handed = rows.filter(r => r.status === '已交接' || r.status === '已确认' || r.status === '已完成').length
  const confirmed = rows.filter(r => r.status === '已确认' || r.status === '已完成').length
  const confirmRate = total > 0 ? Math.round((confirmed / total) * 100) : 0
  const byPerson: Record<string, number> = {}
  for (const r of rows) {
    const p = String(r['交班人员'] ?? '未知')
    byPerson[p] = (byPerson[p] || 0) + 1
  }
  return { total, handed, confirmed, confirmRate, byPerson }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  for (const r of rows) {
    if (r.status === '待交接') {
      const time = String(r['交班时刻'] ?? '')
      if (time) {
        const days = Math.floor((Date.now() - new Date(time).getTime()) / 86400000)
        if (days > 1) anomalies.push({ id: Number(r.id), reason: `交接已延迟${days}天未完成` })
      }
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