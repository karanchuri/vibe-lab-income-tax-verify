import { detectItrForm } from './detectItrForm'
import { adaptItr1 } from './itr1Adapter'
import { adaptItr2 } from './itr2Adapter'
import { adaptItr3 } from './itr3Adapter'
import type { NormalizedITR } from '../types/normalizedItr'

export function parseItrJson(payload: unknown): NormalizedITR {
  const detected = detectItrForm(payload)
  if (detected.formType === 'ITR-1') return adaptItr1(detected, payload)
  if (detected.formType === 'ITR-2') return adaptItr2(detected, payload)
  return adaptItr3(detected, payload)
}

export function parseItrText(text: string): NormalizedITR {
  let payload: unknown
  try {
    payload = JSON.parse(text)
  } catch {
    throw new Error('This file is not valid JSON.')
  }
  return parseItrJson(payload)
}
