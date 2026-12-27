import type { TaxComputationResult } from '../../types/auditReport'
import type { RedFlag } from '../../types/auditReport'
import type { NormalizedITR } from '../../types/normalizedItr'
import type { TaxRules } from '../../types/taxRules'
import { formatInr } from '../../utils/money'

export function checkTaxMathMismatch(
  itr: NormalizedITR,
  rules: TaxRules,
  computation: TaxComputationResult,
): RedFlag[] {
  const flags: RedFlag[] = []
  const tolerance = rules.metadata.roundingTolerance
  const filed = itr.tax.netTaxLiability.value || itr.tax.grossTaxLiability.value
  const delta = computation.netTaxLiability - filed
  if (Math.abs(delta) > tolerance) {
    flags.push({
      id: 'tax-math-mismatch',
      severity: 'CRITICAL',
      title: 'Recomputed tax does not match the filed return',
      whatWentWrong: `The engine expected ${formatInr(computation.netTaxLiability)} but the JSON reports ${formatInr(filed)} (difference ${formatInr(delta)}).`,
      whyItMatters: 'A mismatch can mean the wrong slab, missed special-rate tax, an incorrect rebate, or a data-entry error in Part B-TTI.',
      howToFix: 'Ask your CA to recompute tax from Schedule SI and Part B-TTI, then file a revised return if the original figures are wrong.',
      jsonSourcePath: itr.tax.netTaxLiability.path,
    })
  }

  if (Math.abs(computation.cess - itr.tax.cess.value) > tolerance && itr.tax.cess.value !== 0) {
    flags.push({
      id: 'cess-mismatch',
      severity: 'WARNING',
      title: 'Cess does not match 4% of tax plus surcharge',
      whatWentWrong: `Expected cess ${formatInr(computation.cess)} versus filed ${formatInr(itr.tax.cess.value)}.`,
      whyItMatters: 'Health and Education Cess is a fixed percentage of income tax plus surcharge.',
      howToFix: 'Ask your CA to recompute cess on (income tax + surcharge) and correct Part B-TTI.',
      jsonSourcePath: itr.tax.cess.path,
    })
  }

  return flags
}
