import type { CalculationStep, TaxComputationResult } from '../types/auditReport'
import type { NormalizedITR } from '../types/normalizedItr'
import type { TaxRegimeId, TaxRules } from '../types/taxRules'
import { formatInr, formatPct, roundRupee } from '../utils/money'
import { resolveAgeBand } from './ageBand'
import { computeCapitalGainsTax } from './capitalGainsCalculator'
import { computeForeignTaxCredit } from './foreignDtaaCalculator'
import { applyRebate87A, computeSlabTax } from './slabCalculator'
import { computeSurchargeAndCess } from './surchargeCessCalculator'

function statusFor(expected: number, filed: number, tolerance: number): CalculationStep['status'] {
  if (filed === 0 && expected === 0) return 'VERIFIED'
  return Math.abs(expected - filed) <= tolerance ? 'VERIFIED' : 'MISMATCH'
}

function salaryForRegime(itr: NormalizedITR, rules: TaxRules, regime: TaxRegimeId): number {
  const gross = itr.income.salaryGross.value
  if (gross <= 0) return Math.max(0, itr.income.salaryNet.value)
  const std = rules.regimes[regime].standardDeductionSalary
  const exemptions = regime === 'old' ? itr.income.salaryExemptions.value : 0
  return Math.max(0, gross - exemptions - Math.min(std, gross))
}

export function computeTax(itr: NormalizedITR, rules: TaxRules, regime: TaxRegimeId): TaxComputationResult {
  const ageBand = resolveAgeBand(itr.taxpayer.dob, rules.metadata.fyEndDate)
  const regimeRules = rules.regimes[regime]
  const slabs = regime === 'new' ? rules.regimes.new.slabs : rules.regimes.old.slabsByAge[ageBand]
  const salaryNet = salaryForRegime(itr, rules, regime)
  const houseProperty = itr.income.houseProperty.value
  const otherSources = itr.income.otherSources.value
  const business = itr.income.business.value
  const cg = computeCapitalGainsTax(itr, rules)
  const via = regimeRules.allowChapterVia ? itr.deductions.chapterVia.value : 0

  const slabIncome = Math.max(0, salaryNet + houseProperty + otherSources + business + cg.slabAddOn - via)
  const specialIncome = cg.specialIncome
  const totalIncome = Math.max(0, slabIncome + specialIncome)
  const slab = computeSlabTax(slabIncome, slabs)
  const isResident = itr.taxpayer.residentialStatus !== 'NRI'
  const rebateBase = regimeRules.rebate87A.appliesTo === 'TOTAL_INCOME_TAX' ? slab.tax + cg.specialTax : slab.tax
  const rebate = applyRebate87A({
    totalIncome,
    taxOnEligibleIncome: regimeRules.rebate87A.appliesTo === 'NORMAL_INCOME_TAX' ? slab.tax : rebateBase,
    rules: regimeRules.rebate87A,
    isResident,
  })
  const taxAfterRebate = rebate.taxAfterRebate
  const dividendTaxApprox = 0
  const surcharge = computeSurchargeAndCess({
    totalIncome,
    taxOnNormalIncome: taxAfterRebate,
    taxOnSpecialIncome: cg.specialTax,
    taxOnDividend: dividendTaxApprox,
    rules,
    maxSurchargeRate: regimeRules.maxSurchargeRate,
  })
  const taxBeforeRelief = taxAfterRebate + cg.specialTax + surcharge.surcharge + surcharge.cess
  const ftc = computeForeignTaxCredit({ itr, totalIncome, taxBeforeRelief })
  const claimedRelief = itr.tax.relief90.value + itr.tax.relief91.value
  const relief = Math.min(claimedRelief || ftc.allowableCredit, ftc.allowableCredit || claimedRelief)
  const netTaxLiability = Math.max(0, roundRupee(taxBeforeRelief - relief))
  const tolerance = rules.metadata.roundingTolerance

  const steps: CalculationStep[] = [
    {
      id: 'salary',
      head: 'Salary',
      section: 'Schedule S / Section 16',
      netGainOrIncome: salaryNet,
      exemptionApplied: regime === 'old' ? itr.income.salaryExemptions.value : 0,
      taxableAmount: salaryNet,
      appliedRateLabel: 'Slab Rate',
      formulaBreakdown: `Gross ${formatInr(itr.income.salaryGross.value)} − standard deduction ${formatInr(regimeRules.standardDeductionSalary)} = ${formatInr(salaryNet)}`,
      expectedTax: 0,
      filedTax: 0,
      delta: 0,
      status: 'INFO',
      jsonSourcePath: itr.income.salaryNet.path,
    },
    {
      id: 'hp',
      head: 'House Property',
      section: 'Schedule HP',
      netGainOrIncome: houseProperty,
      exemptionApplied: 0,
      taxableAmount: houseProperty,
      appliedRateLabel: 'Slab Rate',
      formulaBreakdown: `Income from house property ${formatInr(houseProperty)} is taxed at slab rates.`,
      expectedTax: 0,
      filedTax: 0,
      delta: 0,
      status: 'INFO',
      jsonSourcePath: itr.income.houseProperty.path,
    },
    {
      id: 'os',
      head: 'Other Sources & Foreign Dividends',
      section: 'Schedule OS',
      netGainOrIncome: otherSources,
      exemptionApplied: 0,
      taxableAmount: otherSources,
      appliedRateLabel: 'Slab Rate',
      formulaBreakdown: `Other sources ${formatInr(otherSources)}, including foreign dividend ${formatInr(itr.income.foreignDividend.value)}, taxed at slab rates.`,
      expectedTax: 0,
      filedTax: 0,
      delta: 0,
      status: 'INFO',
      jsonSourcePath: itr.income.otherSources.path,
    },
    {
      id: 'bp',
      head: 'Business / F&O',
      section: 'Schedule BP',
      netGainOrIncome: business,
      exemptionApplied: 0,
      taxableAmount: Math.max(0, business),
      appliedRateLabel: 'Slab Rate',
      formulaBreakdown: `Business income ${formatInr(business)} (speculative ${formatInr(itr.income.speculativeBusiness.value)}, non-speculative ${formatInr(itr.income.nonSpeculativeBusiness.value)}).`,
      expectedTax: 0,
      filedTax: 0,
      delta: 0,
      status: business === 0 ? 'INFO' : 'INFO',
      jsonSourcePath: itr.income.business.path,
    },
    ...cg.lines.map((line) => ({
      id: line.id,
      head: line.head,
      section: line.section,
      netGainOrIncome: line.income,
      exemptionApplied: line.exemption,
      taxableAmount: line.taxable,
      appliedRateLabel: line.rateLabel,
      formulaBreakdown: line.formula,
      expectedTax: line.tax,
      filedTax: 0,
      delta: line.tax,
      status: 'INFO' as const,
      jsonSourcePath: line.path,
    })),
    {
      id: 'slab-tax',
      head: 'Tax on normal slab income',
      section: regimeRules.label,
      netGainOrIncome: slabIncome,
      exemptionApplied: via,
      taxableAmount: slabIncome,
      appliedRateLabel: 'Slab Rate',
      formulaBreakdown: `${slab.breakdown}. Chapter VI-A allowed: ${formatInr(via)}.`,
      expectedTax: slab.tax,
      filedTax: itr.tax.taxAtNormalRates.value,
      delta: slab.tax - itr.tax.taxAtNormalRates.value,
      status: statusFor(slab.tax, itr.tax.taxAtNormalRates.value || slab.tax, tolerance),
      jsonSourcePath: itr.tax.taxAtNormalRates.path,
    },
    {
      id: 'rebate-87a',
      head: 'Rebate u/s 87A',
      section: 'Section 87A',
      netGainOrIncome: totalIncome,
      exemptionApplied: rebate.rebate,
      taxableAmount: totalIncome,
      appliedRateLabel: formatInr(rebate.rebate),
      formulaBreakdown: rebate.explanation,
      expectedTax: -rebate.rebate,
      filedTax: -itr.tax.rebate87A.value,
      delta: itr.tax.rebate87A.value - rebate.rebate,
      status: statusFor(rebate.rebate, itr.tax.rebate87A.value, tolerance),
      jsonSourcePath: itr.tax.rebate87A.path,
    },
    {
      id: 'special-tax',
      head: 'Tax on special-rate income',
      section: 'Schedule SI',
      netGainOrIncome: specialIncome,
      exemptionApplied: cg.ltcg112AExemption,
      taxableAmount: specialIncome,
      appliedRateLabel: 'Special rates',
      formulaBreakdown: `111A ${formatInr(cg.indianStcgTax)} + 112A ${formatInr(cg.indianLtcgTax)} + 112 ${formatInr(cg.otherLtcgTax)} + VDA ${formatInr(cg.vdaTax)} = ${formatInr(cg.specialTax)}`,
      expectedTax: cg.specialTax,
      filedTax: itr.tax.taxAtSpecialRates.value,
      delta: cg.specialTax - itr.tax.taxAtSpecialRates.value,
      status: statusFor(cg.specialTax, itr.tax.taxAtSpecialRates.value || cg.specialTax, tolerance),
      jsonSourcePath: itr.tax.taxAtSpecialRates.path,
    },
    {
      id: 'surcharge',
      head: 'Surcharge',
      section: 'Surcharge',
      netGainOrIncome: totalIncome,
      exemptionApplied: 0,
      taxableAmount: taxAfterRebate + cg.specialTax,
      appliedRateLabel: formatPct(surcharge.rate),
      formulaBreakdown: surcharge.explanation,
      expectedTax: surcharge.surcharge,
      filedTax: itr.tax.surcharge.value,
      delta: surcharge.surcharge - itr.tax.surcharge.value,
      status: statusFor(surcharge.surcharge, itr.tax.surcharge.value, tolerance),
      jsonSourcePath: itr.tax.surcharge.path,
    },
    {
      id: 'cess',
      head: 'Health & Education Cess',
      section: 'Cess',
      netGainOrIncome: taxAfterRebate + cg.specialTax + surcharge.surcharge,
      exemptionApplied: 0,
      taxableAmount: taxAfterRebate + cg.specialTax + surcharge.surcharge,
      appliedRateLabel: formatPct(rules.cessRate),
      formulaBreakdown: `(Tax ${formatInr(taxAfterRebate + cg.specialTax)} + surcharge ${formatInr(surcharge.surcharge)}) × ${formatPct(rules.cessRate)} = ${formatInr(surcharge.cess)}`,
      expectedTax: surcharge.cess,
      filedTax: itr.tax.cess.value,
      delta: surcharge.cess - itr.tax.cess.value,
      status: statusFor(surcharge.cess, itr.tax.cess.value, tolerance),
      jsonSourcePath: itr.tax.cess.path,
    },
    {
      id: 'dtaa',
      head: 'DTAA / Foreign Tax Credit',
      section: 'Section 90 / 91',
      netGainOrIncome: itr.foreign.fsiIncome.value,
      exemptionApplied: relief,
      taxableAmount: itr.foreign.fsiIncome.value,
      appliedRateLabel: formatInr(relief),
      formulaBreakdown: ftc.explanation,
      expectedTax: -relief,
      filedTax: -(itr.tax.relief90.value + itr.tax.relief91.value),
      delta: itr.tax.relief90.value + itr.tax.relief91.value - relief,
      status: statusFor(relief, itr.tax.relief90.value + itr.tax.relief91.value, tolerance),
      jsonSourcePath: itr.foreign.trPath,
    },
    {
      id: 'net-tax',
      head: 'Net tax liability',
      section: 'Part B-TTI',
      netGainOrIncome: totalIncome,
      exemptionApplied: relief,
      taxableAmount: totalIncome,
      appliedRateLabel: formatInr(netTaxLiability),
      formulaBreakdown: `Tax after rebate ${formatInr(taxAfterRebate)} + special-rate tax ${formatInr(cg.specialTax)} + surcharge ${formatInr(surcharge.surcharge)} + cess ${formatInr(surcharge.cess)} − FTC ${formatInr(relief)} = ${formatInr(netTaxLiability)}`,
      expectedTax: netTaxLiability,
      filedTax: itr.tax.netTaxLiability.value || itr.tax.grossTaxLiability.value,
      delta: netTaxLiability - (itr.tax.netTaxLiability.value || itr.tax.grossTaxLiability.value),
      status: statusFor(netTaxLiability, itr.tax.netTaxLiability.value || itr.tax.grossTaxLiability.value, tolerance),
      jsonSourcePath: itr.tax.netTaxLiability.path,
    },
  ]

  return {
    regime,
    ageBand,
    salaryNet,
    houseProperty,
    otherSources,
    business,
    slabIncome,
    specialIncome,
    totalIncome,
    slabTaxBeforeRebate: slab.tax,
    rebate87A: rebate.rebate,
    taxAfterRebate,
    specialRateTax: cg.specialTax,
    taxBeforeSurcharge: taxAfterRebate + cg.specialTax,
    surcharge: surcharge.surcharge,
    cess: surcharge.cess,
    grossTaxLiability: roundRupee(taxBeforeRelief),
    foreignTaxCredit: relief,
    netTaxLiability,
    steps,
  }
}
