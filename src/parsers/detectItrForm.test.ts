import { describe, expect, it } from 'vitest'
import { sampleItr1, sampleItr2UsStocks, sampleItr3FnO } from '../samples'
import { detectItrForm } from './detectItrForm'
import { parseItrJson } from './parseItrJson'

describe('detectItrForm', () => {
  it('detects ITR-1, ITR-2 and ITR-3 roots', () => {
    expect(detectItrForm(sampleItr1).formType).toBe('ITR-1')
    expect(detectItrForm(sampleItr2UsStocks).formType).toBe('ITR-2')
    expect(detectItrForm(sampleItr3FnO).formType).toBe('ITR-3')
  })

  it('normalizes AY 2026 to 2026-27', () => {
    expect(parseItrJson(sampleItr1).assessmentYear).toBe('2026-27')
  })

  it('reads AY 2022-23 NewTaxRegime N as the old regime', () => {
    const payload = {
      ITR: {
        ITR1: {
          Form_ITR1: { AssessmentYear: '2022' },
          FilingStatus: { NewTaxRegime: 'N' },
          PersonalInfo: { AssesseeName: { SurNameOrOrgName: 'Raman' }, PAN: 'ABCDE1234F' },
          ITR1_IncomeDeductions: { TotalIncome: 400000, IncomeFromSal: 400000 },
          ITR1_TaxComputation: { NetTaxLiability: 0 },
          TaxPaid: { TaxesPaid: { TotalTaxesPaid: 0 } },
        },
      },
    }
    const parsed = parseItrJson(payload)
    expect(parsed.assessmentYear).toBe('2022-23')
    expect(parsed.filing.regime).toBe('old')
  })

  it('reads AY 2022-23 NewTaxRegime Y as the new regime', () => {
    const payload = {
      ITR: {
        ITR1: {
          Form_ITR1: { AssessmentYear: '2022' },
          FilingStatus: { NewTaxRegime: 'Y' },
          PersonalInfo: { AssesseeName: { SurNameOrOrgName: 'Raman' }, PAN: 'ABCDE1234F' },
          ITR1_IncomeDeductions: { TotalIncome: 400000 },
        },
      },
    }
    expect(parseItrJson(payload).filing.regime).toBe('new')
  })

  it('maps AY 2023-24 ITR-2 15% and 10% capital-gain keys', () => {
    const payload = {
      ITR: {
        ITR2: {
          Form_ITR2: { AssessmentYear: '2023' },
          PartA_GEN1: {
            FilingStatus: { NewTaxRegime: 'N', ResidentialStatus: 'RES' },
            PersonalInfo: { AssesseeName: { SurNameOrOrgName: 'Raman' }, PAN: 'ABCDE1234F' },
          },
          'PartB-TI': {
            CapGain: {
              ShortTerm: { ShortTerm15Per: 50000, ShortTermAppRate: 0, TotalShortTerm: 50000 },
              LongTerm: { LongTerm10Per: 180000, LongTerm20Per: 40000, TotalLongTerm: 220000 },
            },
            TotalIncome: 270000,
          },
        },
      },
    }
    const parsed = parseItrJson(payload)
    expect(parsed.assessmentYear).toBe('2023-24')
    expect(parsed.filing.regime).toBe('old')
    expect(parsed.capitalGains.indianListedStcg.value).toBe(50000)
    expect(parsed.capitalGains.indianListedLtcg.value).toBe(180000)
    expect(parsed.capitalGains.otherLtcg112.value).toBe(40000)
  })

  it('reads AY 2024-25 OptOutNewTaxRegime Y as the old regime', () => {
    const payload = {
      ITR: {
        ITR1: {
          Form_ITR1: { AssessmentYear: '2024' },
          FilingStatus: { OptOutNewTaxRegime: 'Y' },
          PersonalInfo: { AssesseeName: { SurNameOrOrgName: 'Raman' }, PAN: 'ABCDE1234F' },
          ITR1_IncomeDeductions: { TotalIncome: 400000 },
        },
      },
    }
    expect(parseItrJson(payload).filing.regime).toBe('old')
  })
})
