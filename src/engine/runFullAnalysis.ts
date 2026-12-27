import { resolveTaxRulesId, getTaxRules } from '../config/taxRules'
import { runAuditChecks } from '../auditor/runAuditChecks'
import { parseItrJson } from '../parsers/parseItrJson'
import type { AuditReport, Verdict } from '../types/auditReport'
import type { TaxRules, TaxRulesId } from '../types/taxRules'
import { maskPan } from '../utils/mask'
import { compareRegimes } from './regimeComparator'
import { computeTax } from './computeTax'

function verdictFrom(flags: AuditReport['flags'], taxMismatch: boolean): Verdict {
  if (flags.some((flag) => flag.severity === 'CRITICAL') || taxMismatch) return 'CRITICAL_ISSUES'
  if (flags.some((flag) => flag.severity === 'WARNING')) return 'NEEDS_REVIEW'
  return 'VERIFIED'
}

export function analyzeNormalizedItr(
  itr: ReturnType<typeof parseItrJson>,
  rules: TaxRules,
  rulesId: TaxRulesId,
): AuditReport {
  const ltcg = Math.max(0, itr.capitalGains.indianListedLtcg.value)
  itr.capitalGains.schedule112AExemptionClaimed = {
    ...itr.capitalGains.schedule112AExemptionClaimed,
    value: Math.min(ltcg, rules.capitalGains.indianListedEquityLTCG.exemption),
  }
  const computation = computeTax(itr, rules, itr.filing.regime)
  const comparison = compareRegimes(itr, rules)
  const flags = runAuditChecks(itr, rules, computation, comparison)
  const filedTax = itr.tax.netTaxLiability.value || itr.tax.grossTaxLiability.value
  const taxMismatch = Math.abs(computation.netTaxLiability - filedTax) > rules.metadata.roundingTolerance
  const taxesPaid = itr.taxesPaid.total.value
  return {
    verdict: verdictFrom(flags, taxMismatch),
    formType: itr.formType,
    assessmentYear: itr.assessmentYear,
    rulesId,
    rulesLabel: rules.metadata.label,
    regime: itr.filing.regime,
    taxpayerName: itr.taxpayer.name,
    panMasked: maskPan(itr.taxpayer.pan || 'UNKNOWN'),
    totalIncome: itr.totals.totalIncome.value || computation.totalIncome,
    expectedTax: computation.netTaxLiability,
    filedTax,
    taxesPaid,
    refundOrPayable: taxesPaid - filedTax,
    computation,
    comparison,
    steps: computation.steps,
    flags,
    parsedAt: new Date().toISOString(),
  }
}

export function runFullAnalysis(payload: unknown, rulesOverride?: TaxRules, rulesId?: TaxRulesId): AuditReport {
  const itr = parseItrJson(payload)
  const resolvedId = rulesId ?? resolveTaxRulesId(itr.assessmentYear)
  const rules = rulesOverride ?? getTaxRules(resolvedId)
  return analyzeNormalizedItr(itr, rules, resolvedId)
}
