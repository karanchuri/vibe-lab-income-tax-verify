import type { DetectedForm } from './detectItrForm'
import { firstNumber } from './safeGet'
import { adaptItr2or3 } from './itr2Adapter'
import type { NormalizedITR } from '../types/normalizedItr'

export function adaptItr3(detected: DetectedForm, raw: unknown): NormalizedITR {
  const root = detected.root
  const prefix = detected.rootPath
  const business = firstNumber(root, [
    'ITR3ScheduleBP.IncChrgUnHdProftGain',
    'ScheduleBP.IncChrgUnHdProftGain',
    'PartB-TI.ProfBusGain',
  ])
  const speculative = firstNumber(root, [
    'ITR3ScheduleBP.SpecBusinessInc.AdjustedPLFrmSpecuBus',
    'ITR3ScheduleBP.SpecBusinessInc.NetPLFromSpecBus',
    'PARTA_PL.NetIncomeFrmSpecActivity',
  ])
  const nonSpeculative = firstNumber(root, [
    'ITR3ScheduleBP.BusinessIncOthThanSpec.NetPLFromSpecifiedBus',
    'ITR3ScheduleBP.BusinessIncOthThanSpec.AdjustedPLOthThanSpecBus',
    'PARTA_PL.DebitsToPL.ProfitBeforeTax',
  ])

  return adaptItr2or3(detected, raw, {
    business: { value: business.value, path: `${prefix}.${business.path}` },
    speculativeBusiness: { value: speculative.value, path: `${prefix}.${speculative.path}` },
    nonSpeculativeBusiness: { value: nonSpeculative.value, path: `${prefix}.${nonSpeculative.path}` },
  })
}
