import { describe, expect, it } from 'vitest'
import { getTaxRules } from '../config/taxRules'
import { applyRebate87A, computeSlabTax } from './slabCalculator'

describe('slabCalculator', () => {
  const rules = getTaxRules('ay_2026_27')

  it('computes AY 2026-27 new-regime tax on ₹11,45,000', () => {
    const result = computeSlabTax(1145000, rules.regimes.new.slabs)
    expect(result.tax).toBe(54500)
  })

  it('applies full 87A rebate when new-regime income is within ₹12 lakh', () => {
    const rebate = applyRebate87A({
      totalIncome: 1145000,
      taxOnEligibleIncome: 54500,
      rules: rules.regimes.new.rebate87A,
      isResident: true,
    })
    expect(rebate.rebate).toBe(54500)
    expect(rebate.taxAfterRebate).toBe(0)
  })

  it('applies marginal relief just above ₹12 lakh', () => {
    const tax = computeSlabTax(1210000, rules.regimes.new.slabs).tax
    const rebate = applyRebate87A({
      totalIncome: 1210000,
      taxOnEligibleIncome: tax,
      rules: rules.regimes.new.rebate87A,
      isResident: true,
    })
    expect(rebate.taxAfterRebate).toBe(10000)
  })

  it('uses original 115BAC slabs and no standard deduction for AY 2022-23', () => {
    const ay202223 = getTaxRules('ay_2022_23')
    expect(ay202223.regimes.new.standardDeductionSalary).toBe(0)
    expect(computeSlabTax(750000, ay202223.regimes.new.slabs).tax).toBe(37500)
    expect(ay202223.regimes.new.rebate87A.maxAmount).toBe(12500)
    expect(ay202223.capitalGains.indianListedEquitySTCG.rate).toBe(0.15)
    expect(ay202223.capitalGains.indianListedEquityLTCG.exemption).toBe(100000)
  })

  it('uses Budget 2023 new-regime slabs for AY 2024-25', () => {
    const ay202425 = getTaxRules('ay_2024_25')
    expect(ay202425.regimes.new.standardDeductionSalary).toBe(50000)
    expect(computeSlabTax(700000, ay202425.regimes.new.slabs).tax).toBe(25000)
    expect(ay202425.regimes.new.rebate87A.incomeThreshold).toBe(700000)
    expect(ay202425.capitalGains.indianListedEquityLTCG.rate).toBe(0.1)
  })
})
