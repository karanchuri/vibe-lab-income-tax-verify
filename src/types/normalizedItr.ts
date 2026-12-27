import type { TaxRegimeId } from './taxRules'

export type ItrFormType = 'ITR-1' | 'ITR-2' | 'ITR-3'
export type ResidentialStatus = 'RES' | 'NRI' | 'NOR' | 'UNKNOWN'

export interface TracedNumber {
  value: number
  path: string
}

export interface QuarterlyBreakup {
  upto15Jun: number
  upto15Sep: number
  upto15Dec: number
  upto15Mar: number
  upto31Mar: number
  path: string
  present: boolean
}

export interface SpecialRateFiling {
  sectionCode: string
  income: number
  tax: number
  ratePercent?: number
  path: string
}

export interface NormalizedITR {
  formType: ItrFormType
  assessmentYear: string
  financialYear: string
  taxpayer: {
    name: string
    pan: string
    dob?: string
    residentialStatus: ResidentialStatus
    ageBandHint?: 'below60' | 'senior' | 'superSenior'
  }
  filing: {
    regime: TaxRegimeId
    optOutNewTaxRegime: string
    returnFileSec?: number
    filingDate?: string
    dueDate?: string
    isBelated: boolean
  }
  income: {
    salaryGross: TracedNumber
    salaryExemptions: TracedNumber
    salaryStandardDeduction: TracedNumber
    salaryNet: TracedNumber
    houseProperty: TracedNumber
    housePropertyCount: number
    otherSources: TracedNumber
    savingsInterest: TracedNumber
    termDepositInterest: TracedNumber
    indianDividend: TracedNumber
    foreignDividend: TracedNumber
    business: TracedNumber
    speculativeBusiness: TracedNumber
    nonSpeculativeBusiness: TracedNumber
  }
  capitalGains: {
    indianListedStcg: TracedNumber
    indianListedLtcg: TracedNumber
    foreignStcg: TracedNumber
    foreignLtcg: TracedNumber
    otherStcgAppRate: TracedNumber
    otherLtcg112: TracedNumber
    debtMf50AA: TracedNumber
    propertyLtcg: TracedNumber
    vdaIncome: TracedNumber
    vdaLosses: TracedNumber
    totalStcg: TracedNumber
    totalLtcg: TracedNumber
    totalCg: TracedNumber
    quarterly: QuarterlyBreakup
    schedule112AExemptionClaimed: TracedNumber
  }
  deductions: {
    chapterVia: TracedNumber
    section80C: TracedNumber
  }
  totals: {
    grossTotalIncome: TracedNumber
    totalIncome: TracedNumber
  }
  tax: {
    taxAtNormalRates: TracedNumber
    taxAtSpecialRates: TracedNumber
    rebate87A: TracedNumber
    surcharge: TracedNumber
    cess: TracedNumber
    grossTaxLiability: TracedNumber
    relief90: TracedNumber
    relief91: TracedNumber
    netTaxLiability: TracedNumber
    interest234A: TracedNumber
    interest234B: TracedNumber
    interest234C: TracedNumber
    fee234F: TracedNumber
    totalTaxPlusInterest: TracedNumber
  }
  taxesPaid: {
    tds: TracedNumber
    tcs: TracedNumber
    advanceTax: TracedNumber
    selfAssessmentTax: TracedNumber
    total: TracedNumber
  }
  specialRates: SpecialRateFiling[]
  foreign: {
    fsiIncome: TracedNumber
    fsiTaxPaid: TracedNumber
    trRelief: TracedNumber
    trTaxPaid: TracedNumber
    faHasEntries: boolean
    faPath: string
    fsiPath: string
    trPath: string
  }
  disclosures: {
    scheduleAlPresent: boolean
    scheduleAlPath: string
    currentYearLossCarryForward: TracedNumber
    unlistedSharesFlag: boolean
  }
  raw: unknown
}
