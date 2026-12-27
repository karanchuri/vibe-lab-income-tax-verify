import { describe, expect, it } from 'vitest'
import { sampleItr1, sampleItr2UsStocks, sampleItr3FnO } from '../samples'
import { runFullAnalysis } from './runFullAnalysis'

describe('runFullAnalysis', () => {
  it('verifies the clean ITR-1 sample', () => {
    const report = runFullAnalysis(sampleItr1)
    expect(report.formType).toBe('ITR-1')
    expect(report.expectedTax).toBe(0)
    expect(report.filedTax).toBe(0)
    expect(report.verdict).toBe('VERIFIED')
  })

  it('flags the ITR-2 US-stock sample for missing Schedule FA and misclassification', () => {
    const report = runFullAnalysis(sampleItr2UsStocks)
    expect(report.formType).toBe('ITR-2')
    expect(report.flags.some((flag) => flag.id === 'missing-schedule-fa')).toBe(true)
    expect(report.flags.some((flag) => flag.id === 'foreign-equity-misclassified')).toBe(true)
    expect(report.flags.some((flag) => flag.id === 'form-67-checklist')).toBe(true)
    expect(report.verdict).toBe('CRITICAL_ISSUES')
  })

  it('parses the ITR-3 F&O and VDA sample', () => {
    const report = runFullAnalysis(sampleItr3FnO)
    expect(report.formType).toBe('ITR-3')
    expect(report.computation.business).toBe(220000)
    expect(report.computation.specialRateTax).toBe(10500)
    expect(report.flags.some((flag) => flag.id === 'vda-loss-present')).toBe(true)
  })
})
