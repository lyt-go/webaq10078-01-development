import type { EntryRow } from '@/data/types'
import { allRows } from '@/data/local-store'

export const MODULE = 'punishment_log'
export const ENTITY = '执法记录'
export const NAME = '执法记录'
export const OPERATION_TERM = "录入处罚"
export const FIELDS = ["违法类型", "处罚金额", "下达日期", "登记编号", "巡查员", "最后记录", "备注"]
export const REQUIRED_FIELDS = ["违法类型", "处罚金额", "下达日期"]
export const STATUS_ORDER = ["待录入", "已录入", "已执行", "已归档"]
export const ACTION_RULES: Record<string, string> = {"录入处罚": "已录入", "标记执行": "已执行", "归档案件": "已归档"}

export function validate(values: Record<string, string>): string[] {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function validateCrossModule(values: Record<string, string>, _allRows: Record<string, EntryRow[]> = allRows()): string[] {
  const issues: string[] = []
  const type = values['违法类型']?.trim()
  if (type === '非法排污') {
    const outfallRows = _allRows['outfall_log'] ?? []
    if (outfallRows.filter(r => r.status !== '已封堵').length === 0) {
      issues.push('执法类型为非法排污但所有排污口均已封堵')
    }
  }
  if (type === '非法采砂') {
    const sandRows = _allRows['sand_mining'] ?? []
    if (sandRows.filter(r => r.status === '已上报').length === 0) {
      issues.push('执法类型为非法采砂但无上报记录')
    }
  }
  return issues
}

export function aggregations(rows: EntryRow[]) {
  const total = rows.length
  const executed = rows.filter(r => r.status === '已执行' || r.status === '已归档').length
  const archived = rows.filter(r => r.status === '已归档').length
  const executeRate = total > 0 ? Math.round((executed / total) * 100) : 0
  // 违法类型分布
  const byType: Record<string, number> = {}
  for (const r of rows) {
    const t = String(r['违法类型'] ?? '未知')
    byType[t] = (byType[t] || 0) + 1
  }
  // 处罚金额统计
  let totalAmount = 0
  for (const r of rows) totalAmount += parseFloat(String(r['处罚金额'] ?? '0')) || 0
  return { total, executed, archived, executeRate, byType, totalAmount }
}

export function detectAnomalies(rows: EntryRow[], _allRows?: Record<string, EntryRow[]>) {
  const anomalies: { id: number; reason: string }[] = []
  for (const r of rows) {
    const amount = parseFloat(String(r['处罚金额'] ?? '-1'))
    if (amount < 0) anomalies.push({ id: Number(r.id), reason: `处罚金额${amount}为负数` })
    if (r.status === '已录入') {
      const date = String(r['下达日期'] ?? '')
      if (date) {
        const days = Math.floor((Date.now() - new Date(date).getTime()) / 86400000)
        if (days > 60) anomalies.push({ id: Number(r.id), reason: `处罚已下达${days}天未执行` })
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