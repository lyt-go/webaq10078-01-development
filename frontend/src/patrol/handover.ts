import { createEntry, listEntries, moduleMeta } from '@/api/local-service'

export interface Slip {
  reference: string
  module: string
  section: string
  observer: string
  fields: Record<string, string>
}

export interface Packet {
  format: 1
  number: string
  title: string
  sender: string
  recipient: string
  created: string
  slips: Slip[]
}

export const packetChoices = [
  { key: 'west-bank', label: '西洲岸线交班' },
  { key: 'south-gate', label: '南汊闸雨后交班' },
  { key: 'bridge', label: '青石桥联合巡查' },
]

function isSlip(input: unknown): input is Slip {
  if (input === null || typeof input !== 'object') return false
  const slip = input as Partial<Slip>
  return typeof slip.reference === 'string' && typeof slip.module === 'string'
    && typeof slip.section === 'string' && typeof slip.observer === 'string'
    && !!slip.fields && Object.values(slip.fields).every(value => typeof value === 'string')
}

export function readPacket(text: string): Packet {
  const packet: Partial<Packet> = JSON.parse(text)
  if (!packet || packet.format !== 1 || typeof packet.number !== 'string' || typeof packet.title !== 'string'
    || typeof packet.sender !== 'string' || typeof packet.recipient !== 'string' || typeof packet.created !== 'string'
    || !Array.isArray(packet.slips) || !packet.slips.every(isSlip)) {
    throw new Error('交接册格式无法识别')
  }
  return packet as Packet
}

export async function fetchPacket(key: string) {
  const response = await fetch(`${import.meta.env.BASE_URL}patrol/packets/${key}.json`)
  if (!response.ok) throw new Error(`交接册暂不可读取（${response.status}）`)
  return readPacket(await response.text())
}

export function slipTitle(slip: Slip) {
  return moduleMeta(slip.module).name
}

export function receiveSlip(packet: Packet, slip: Slip) {
  const reference = `${packet.number}/${slip.reference}`
  const duplicate = listEntries(slip.module, { 登记编号: reference }).items.some(item => item.登记编号 === reference)
  if (duplicate) return { ok: true, message: `${reference} 已经签收`, reference }
  const result = createEntry(slip.module, {
    ...slip.fields, 登记编号: reference, 巡查员: slip.observer, 最后记录: packet.created,
    备注: `${packet.sender}移交给${packet.recipient}，来源河段 ${slip.section}`,
  })
  return { ...result, reference }
}
