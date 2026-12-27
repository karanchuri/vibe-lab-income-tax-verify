import type { Rebate87ARules, TaxSlab } from '../types/taxRules'
import { formatInr, formatPct, roundRupee } from '../utils/money'

export interface SlabComputation {
  tax: number
  breakdown: string
  slices: Array<{ from: number; to: number; rate: number; tax: number }>
}

export function computeSlabTax(income: number, slabs: TaxSlab[]): SlabComputation {
  const taxable = Math.max(0, income)
  let remaining = taxable
  let previousCap = 0
  let tax = 0
  const slices: SlabComputation['slices'] = []
  const parts: string[] = []

  for (const slab of slabs) {
    if (remaining <= 0) break
    const cap = slab.upTo ?? Number.POSITIVE_INFINITY
    const width = Math.max(0, Math.min(taxable, cap) - previousCap)
    const sliceTax = width * slab.rate
    if (width > 0) {
      slices.push({ from: previousCap, to: previousCap + width, rate: slab.rate, tax: sliceTax })
      parts.push(`${formatInr(width)} × ${formatPct(slab.rate)} = ${formatInr(sliceTax)}`)
      tax += sliceTax
    }
    remaining = taxable - cap
    previousCap = cap
  }

  return {
    tax: roundRupee(tax),
    breakdown: parts.length ? parts.join('; ') : 'No slab tax on this income',
    slices,
  }
}

export interface RebateResult {
  rebate: number
  taxAfterRebate: number
  explanation: string
}

export function applyRebate87A(params: {
  totalIncome: number
  taxOnEligibleIncome: number
  rules: Rebate87ARules
  isResident: boolean
}): RebateResult {
  const { totalIncome, taxOnEligibleIncome, rules, isResident } = params
  if (rules.residentOnly && !isResident) {
    return {
      rebate: 0,
      taxAfterRebate: taxOnEligibleIncome,
      explanation: 'Rebate u/s 87A is available only to resident individuals.',
    }
  }

  if (totalIncome <= rules.incomeThreshold) {
    const rebate = Math.min(rules.maxAmount, Math.max(0, taxOnEligibleIncome))
    return {
      rebate: roundRupee(rebate),
      taxAfterRebate: roundRupee(Math.max(0, taxOnEligibleIncome - rebate)),
      explanation: `Income ${formatInr(totalIncome)} is within ${formatInr(rules.incomeThreshold)}, so rebate is min(${formatInr(rules.maxAmount)}, tax ${formatInr(taxOnEligibleIncome)}) = ${formatInr(rebate)}.`,
    }
  }

  if (rules.marginalRelief) {
    const excess = totalIncome - rules.incomeThreshold
    if (taxOnEligibleIncome > excess) {
      const taxAfterRebate = roundRupee(excess)
      const rebate = roundRupee(taxOnEligibleIncome - taxAfterRebate)
      return {
        rebate,
        taxAfterRebate,
        explanation: `Marginal relief: tax ${formatInr(taxOnEligibleIncome)} exceeds income above ${formatInr(rules.incomeThreshold)} (${formatInr(excess)}), so tax is limited to ${formatInr(excess)}.`,
      }
    }
  }

  return {
    rebate: 0,
    taxAfterRebate: taxOnEligibleIncome,
    explanation: `Income ${formatInr(totalIncome)} is above ${formatInr(rules.incomeThreshold)}, so section 87A rebate is not available.`,
  }
}
