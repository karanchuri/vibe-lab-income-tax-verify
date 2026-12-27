import type { RegimeComparison } from '../types/auditReport'
import type { NormalizedITR } from '../types/normalizedItr'
import type { TaxRules } from '../types/taxRules'
import { computeTax } from './computeTax'

export function compareRegimes(itr: NormalizedITR, rules: TaxRules): RegimeComparison {
  const newTax = computeTax(itr, rules, 'new').netTaxLiability
  const oldTax = computeTax(itr, rules, 'old').netTaxLiability
  const filedTax = itr.filing.regime === 'new' ? newTax : oldTax
  const otherTax = itr.filing.regime === 'new' ? oldTax : newTax
  const recommended = newTax <= oldTax ? 'new' : 'old'
  return {
    filedRegime: itr.filing.regime,
    newRegimeTax: newTax,
    oldRegimeTax: oldTax,
    recommended,
    savingsIfSwitched: Math.max(0, filedTax - otherTax),
    filedIsCheaperOrEqual: filedTax <= otherTax,
  }
}
