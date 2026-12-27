import type { ItrFormType } from './normalizedItr'
import type { TaxRegimeId, TaxRulesId } from './taxRules'

export type LineStatus = 'VERIFIED' | 'MISMATCH' | 'WARNING' | 'INFO'
export type FlagSeverity = 'CRITICAL' | 'WARNING' | 'INFO'
export type Verdict = 'VERIFIED' | 'NEEDS_REVIEW' | 'CRITICAL_ISSUES'

export interface CalculationStep {
  id: string
  head: string
  section: string
  grossSaleValue?: number
  costAndExpenses?: number
  netGainOrIncome: number
  exemptionApplied: number
  taxableAmount: number
  appliedRateLabel: string
  formulaBreakdown: string
  expectedTax: number
  filedTax: number
  delta: number
  status: LineStatus
  jsonSourcePath: string
}

export interface RedFlag {
  id: string
  severity: FlagSeverity
  title: string
  whatWentWrong: string
  whyItMatters: string
  howToFix: string
  jsonSourcePath?: string
  checklist?: string[]
}

export interface RegimeComparison {
  filedRegime: TaxRegimeId
  newRegimeTax: number
  oldRegimeTax: number
  recommended: TaxRegimeId
  savingsIfSwitched: number
  filedIsCheaperOrEqual: boolean
}

export interface TaxComputationResult {
  regime: TaxRegimeId
  ageBand: 'below60' | 'senior' | 'superSenior'
  salaryNet: number
  houseProperty: number
  otherSources: number
  business: number
  slabIncome: number
  specialIncome: number
  totalIncome: number
  slabTaxBeforeRebate: number
  rebate87A: number
  taxAfterRebate: number
  specialRateTax: number
  taxBeforeSurcharge: number
  surcharge: number
  cess: number
  grossTaxLiability: number
  foreignTaxCredit: number
  netTaxLiability: number
  steps: CalculationStep[]
}

export interface AuditReport {
  verdict: Verdict
  formType: ItrFormType
  assessmentYear: string
  rulesId: TaxRulesId
  rulesLabel: string
  regime: TaxRegimeId
  taxpayerName: string
  panMasked: string
  totalIncome: number
  expectedTax: number
  filedTax: number
  taxesPaid: number
  refundOrPayable: number
  computation: TaxComputationResult
  comparison: RegimeComparison
  steps: CalculationStep[]
  flags: RedFlag[]
  parsedAt: string
}
