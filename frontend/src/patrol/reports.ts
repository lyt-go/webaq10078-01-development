import { createEntry, listEntries } from '@/api/local-service'

export interface ReportHeader {
  month: string
  version: string
  passRate: number
  outletCondition: string
  published: string
}

export interface ReportAppendix {
  version: string
  findings: { reference: string; section: string; type: string; result: string; source: string }[]
}

export const reportMonths = ['2026-09', '2026-08']

export async function fetchReportFile<T>(month: string, file: 'header' | 'appendix'): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL}patrol/reports/${month}/${file}.json`)
  if (!response.ok) throw new Error(`月报${file === 'header' ? '摘要' : '明细'}暂不可读取（${response.status}）`)
  return await response.json() as T
}

export function startFollowup(report: ReportHeader) {
  const number = `复核-${report.version}`
  if (listEntries('monthly_report', { 登记编号: number }).items.some(row => row.登记编号 === number)) {
    return { ok: true, message: `已存在 ${number}` }
  }
  return createEntry('monthly_report', {
    报告月份: report.month,
    水质达标率: String(report.passRate),
    排污口状态: report.outletCondition,
    登记编号: number,
    最后记录: report.published,
    备注: `复核公示版 ${report.version}`,
  })
}
