import { createEntry, listEntries } from '@/api/local-service'

export interface Observation {
  id: string
  time: string
  level: number
  flow: number
  rainfall: number
  revision: number
}

export const stations = [
  { code: 'RIVE-0001', name: '青石桥', alert: 3.65 },
  { code: 'RIVE-0002', name: '南汊闸', alert: 3.25 },
  { code: 'RIVE-0003', name: '西洲渡口', alert: 4.1 },
] as const

export type Station = typeof stations[number]

export async function readObservations(station: Station): Promise<Observation[]> {
  const response = await fetch(`${import.meta.env.BASE_URL}patrol/observations/${station.code}.json`)
  if (!response.ok) throw new Error(`${station.name}手簿暂不可读取（${response.status}）`)
  return await response.json() as Observation[]
}

export function recordObservation(station: Station, row: Observation) {
  const number = `${station.code}/${row.id}`
  if (listEntries('water_level', { 登记编号: number }).items.some(item => item.登记编号 === number)) {
    return { ok: false, message: `${number} 已抄录` }
  }
  return createEntry('water_level', {
    观测时刻: row.time,
    水位高程: String(row.level),
    流量数值: String(row.flow),
    登记编号: number,
    备注: `${station.name}，源手簿第 ${row.revision} 版`,
  })
}
