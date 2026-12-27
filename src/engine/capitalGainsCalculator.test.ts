import { describe, expect, it } from 'vitest'
import { getTaxRules } from '../config/taxRules'
import { parseItrJson } from '../parsers/parseItrJson'
import { sampleItr2UsStocks } from '../samples/sampleItr2UsStocks'
import { computeCapitalGainsTax } from './capitalGainsCalculator'

describe('capitalGainsCalculator', () => {
  it('taxes 112A LTCG only above the ₹1.25 lakh exemption', () => {
    const itr = parseItrJson(sampleItr2UsStocks)
    const result = computeCapitalGainsTax(itr, getTaxRules('ay_2026_27'))
    expect(result.ltcg112AExemption).toBe(125000)
    expect(result.indianLtcgTax).toBe(6875)
    expect(result.indianStcgTax).toBe(10000)
  })

  it('taxes AY 2023-24 112A LTCG at 10% above ₹1 lakh', () => {
    const itr = parseItrJson(sampleItr2UsStocks)
    const result = computeCapitalGainsTax(itr, getTaxRules('ay_2023_24'))
    expect(result.ltcg112AExemption).toBe(100000)
    expect(result.indianLtcgTax).toBe(8000)
    expect(result.indianStcgTax).toBe(7500)
  })
})
