import type { RegimeComparison, RedFlag, TaxComputationResult } from '../types/auditReport'
import type { NormalizedITR } from '../types/normalizedItr'
import type { TaxRules } from '../types/taxRules'
import { checkCapitalGainsTraps } from './rules/checkCapitalGainsTraps'
import { checkForeignCompliance } from './rules/checkForeignCompliance'
import { checkFormAndDisclosures } from './rules/checkFormAndDisclosures'
import { checkRebateAndSurcharge } from './rules/checkRebateAndSurcharge'
import { checkTaxMathMismatch } from './rules/checkTaxMathMismatch'

const SEVERITY_ORDER = { CRITICAL: 0, WARNING: 1, INFO: 2 }

export function runAuditChecks(
  itr: NormalizedITR,
  rules: TaxRules,
  computation: TaxComputationResult,
  comparison: RegimeComparison,
): RedFlag[] {
  const flags = [
    ...checkTaxMathMismatch(itr, rules, computation),
    ...checkForeignCompliance(itr, rules),
    ...checkRebateAndSurcharge(itr, rules, computation, comparison),
    ...checkCapitalGainsTraps(itr, rules),
    ...checkFormAndDisclosures(itr, rules),
  ]
  return flags.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
}
