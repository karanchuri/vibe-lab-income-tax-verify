import type { TaxRules } from '../types/taxRules'
import { formatInr, formatPct, roundRupee } from '../utils/money'

export interface SurchargeResult {
  rate: number
  surcharge: number
  cess: number
  explanation: string
}

function surchargeRateForIncome(totalIncome: number, rules: TaxRules, maxRate: number): number {
  for (const slab of rules.surchargeSlabs) {
    const withinMax = slab.max == null || totalIncome <= slab.max
    if (totalIncome > slab.min && withinMax) {
      return Math.min(slab.rate, maxRate)
    }
    if (slab.min === 0 && totalIncome <= (slab.max ?? 0)) return 0
  }
  return Math.min(rules.surchargeSlabs.at(-1)?.rate ?? 0, maxRate)
}

export function computeSurchargeAndCess(params: {
  totalIncome: number
  taxOnNormalIncome: number
  taxOnSpecialIncome: number
  taxOnDividend: number
  rules: TaxRules
  maxSurchargeRate: number
}): SurchargeResult {
  const { totalIncome, taxOnNormalIncome, taxOnSpecialIncome, taxOnDividend, rules, maxSurchargeRate } = params
  const rate = surchargeRateForIncome(totalIncome, rules, maxSurchargeRate)
  const specialCap = rules.capitalGains.indianListedEquitySTCG.surchargeCap ?? 0.15
  const dividendCap = rules.specialIncomes.dividendSurchargeCap
  const specialRate = Math.min(rate, specialCap)
  const dividendRate = Math.min(rate, dividendCap)
  const surcharge = roundRupee(
    taxOnNormalIncome * rate + taxOnSpecialIncome * specialRate + taxOnDividend * dividendRate,
  )
  const taxPlusSurcharge = taxOnNormalIncome + taxOnSpecialIncome + taxOnDividend + surcharge
  const cess = roundRupee(taxPlusSurcharge * rules.cessRate)

  return {
    rate,
    surcharge,
    cess,
    explanation: `Surcharge rate ${formatPct(rate)} on normal-rate tax, capped at ${formatPct(specialCap)} for special-rate gains and ${formatPct(dividendCap)} for dividends. Cess ${formatPct(rules.cessRate)} on tax + surcharge = ${formatInr(cess)}.`,
  }
}
