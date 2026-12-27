export type TaxRegimeId = 'new' | 'old'

export type AgeBand = 'below60' | 'senior' | 'superSenior'

export interface TaxSlab {
  upTo: number | null
  rate: number
}

export interface Rebate87ARules {
  maxAmount: number
  incomeThreshold: number
  appliesTo: 'NORMAL_INCOME_TAX' | 'TOTAL_INCOME_TAX'
  residentOnly: boolean
  marginalRelief: boolean
  section?: string
  legacySection?: string
}

export interface NewRegimeRules {
  label: string
  section: string
  standardDeductionSalary: number
  rebate87A: Rebate87ARules
  slabs: TaxSlab[]
  maxSurchargeRate: number
  allowChapterVia: boolean
  allowSelfOccupiedHpLoss: boolean
  selfOccupiedInterestCap: number
}

export interface OldRegimeRules {
  label: string
  section: string
  standardDeductionSalary: number
  rebate87A: Rebate87ARules
  slabsByAge: Record<AgeBand, TaxSlab[]>
  maxSurchargeRate: number
  allowChapterVia: boolean
  allowSelfOccupiedHpLoss: boolean
  selfOccupiedInterestCap: number
}

export interface CapitalGainRule {
  section: string
  legacySection?: string
  holdingPeriodMonthsMax?: number
  holdingPeriodMonthsMin?: number
  rate: number | 'SLAB'
  rateBefore23Jul2024?: number
  exemption: number
  exemptionBefore23Jul2024?: number
  surchargeCap?: number
  indexationAllowed?: boolean
  alwaysShortTerm?: boolean
  splitDate?: string
  description?: string
}

export interface PropertyLtcgRule {
  section: string
  legacySection?: string
  holdingPeriodMonthsMin: number
  rateWithoutIndexation: number
  rateWithIndexationPre23Jul2024: number
  surchargeCap: number
}

export interface SurchargeSlab {
  min: number
  max: number | null
  rate: number
}

export interface TaxRules {
  metadata: {
    id: string
    label: string
    assessmentYear: string
    financialYear: string
    taxYear?: string
    governingAct: string
    version: string
    currency: string
    roundingTolerance: number
    fyEndDate: string
    notes: string
  }
  thresholds: {
    itr1MaxTotalIncome: number
    itr1MaxLtcg112A: number
    itr1MaxHouseProperties: number
    scheduleAlThreshold: number
    advanceTaxMinLiability: number
    advanceTaxPaidRatio: number
  }
  dueDates: {
    itr1: string
    itr2: string
    itr3NonAudit: string
    itr3Audit: string
  }
  regimes: {
    new: NewRegimeRules
    old: OldRegimeRules
  }
  capitalGains: {
    indianListedEquitySTCG: CapitalGainRule
    indianListedEquityLTCG: CapitalGainRule
    foreignEquitySTCG: CapitalGainRule
    foreignEquityLTCG: CapitalGainRule
    debtMfPostApril2023: CapitalGainRule
    immovablePropertyLTCG: PropertyLtcgRule
    otherAssetsLTCG: CapitalGainRule
  }
  specialIncomes: {
    vdaCrypto: {
      section: string
      rate: number
      allowLossSetOff: boolean
    }
    dividendSurchargeCap: number
  }
  surchargeSlabs: SurchargeSlab[]
  cessRate: number
  foreignAndDtaa: {
    usDividendWithholdingDtaaRate: number
    usDividendWithholdingNonDtaaRate: number
    form67RequiredForRelief: boolean
    scheduleFaPeriod: string
    fxRateRule: string
  }
  interest: {
    section234AMonthlyRate: number
    section234BMonthlyRate: number
    section234CMonthlyRate: number
    lateFilingFee234F: {
      incomeAboveThreshold: number
      incomeAtOrBelowThreshold: number
      incomeThreshold: number
    }
  }
}

export type TaxRulesId = string
