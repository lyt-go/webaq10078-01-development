import * as river_section from './river_section'
import * as water_quality from './water_quality'
import * as outfall_log from './outfall_log'
import * as bank_erosion from './bank_erosion'
import * as water_level from './water_level'
import * as trash_log from './trash_log'
import * as algae_bloom from './algae_bloom'
import * as fish_survey from './fish_survey'
import * as embank_damage from './embank_damage'
import * as sand_mining from './sand_mining'
import * as photo_log from './photo_log'
import * as rainfall from './rainfall'
import * as shift_log from './shift_log'
import * as equip_maint from './equip_maint'
import * as monthly_report from './monthly_report'
import * as restoration from './restoration'
import * as emergency_plan from './emergency_plan'
import * as punishment_log from './punishment_log'

const DOMAINS = {
  river_section,
  water_quality,
  outfall_log,
  bank_erosion,
  water_level,
  trash_log,
  algae_bloom,
  fish_survey,
  embank_damage,
  sand_mining,
  photo_log,
  rainfall,
  shift_log,
  equip_maint,
  monthly_report,
  restoration,
  emergency_plan,
  punishment_log,
}

export function domainFor(key: string) {
  const domain = DOMAINS[key as keyof typeof DOMAINS]
  if (!domain) throw new Error(`没有登记名为 ${key} 的本地领域模块`)
  return domain
}
