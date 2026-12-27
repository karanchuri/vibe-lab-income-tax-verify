import { firstString, getAtPath } from './safeGet'
import type { ItrFormType } from '../types/normalizedItr'

export interface DetectedForm {
  formType: ItrFormType
  assessmentYear: string
  rootPath: string
  root: unknown
}

function normalizeAy(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '')
  if (digits.length === 4) {
    const start = Number(digits)
    return `${start}-${String(start + 1).slice(-2)}`
  }
  if (/^\d{4}-\d{2}$/.test(raw)) return raw
  return raw || '2026-27'
}

export function detectItrForm(payload: unknown): DetectedForm {
  if (!payload || typeof payload !== 'object') {
    throw new Error('The uploaded file is not a JSON object.')
  }

  const candidates: Array<{ formType: ItrFormType; paths: string[] }> = [
    { formType: 'ITR-1', paths: ['ITR.ITR1', 'ITR1'] },
    { formType: 'ITR-2', paths: ['ITR.ITR2', 'ITR2'] },
    { formType: 'ITR-3', paths: ['ITR.ITR3', 'ITR3'] },
  ]

  for (const candidate of candidates) {
    for (const path of candidate.paths) {
      const root = getAtPath(payload, path)
      if (root && typeof root === 'object') {
        const ay = firstString(root, [
          'Form_ITR1.AssessmentYear',
          'Form_ITR2.AssessmentYear',
          'Form_ITR3.AssessmentYear',
          'Form_ITR1.AssessmentYear[0]',
        ])
        return {
          formType: candidate.formType,
          assessmentYear: normalizeAy(ay.value),
          rootPath: path,
          root,
        }
      }
    }
  }

  throw new Error('Could not detect ITR-1, ITR-2, or ITR-3 in this JSON. Download the filed return JSON from the income-tax portal and try again.')
}
