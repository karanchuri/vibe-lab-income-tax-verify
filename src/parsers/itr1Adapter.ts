import type { DetectedForm } from './detectItrForm'
import { regimeFromFilingStatus } from './regimeFromFilingStatus'
import { firstNumber, firstString, getAtPath } from './safeGet'
import type { NormalizedITR } from '../types/normalizedItr'

function fyFromAy(ay: string): string {
  const start = Number(ay.slice(0, 4))
  if (!Number.isFinite(start)) return ay
  return `${start - 1}-${String(start).slice(-2)}`
}

function traced(prefix: string, hit: { value: number; path: string }) {
  return { value: hit.value, path: `${prefix}.${hit.path}` }
}

export function adaptItr1(detected: DetectedForm, raw: unknown): NormalizedITR {
  const root = detected.root
  const prefix = detected.rootPath
  const regime = regimeFromFilingStatus(root, detected.assessmentYear, ['FilingStatus'])
  const salaryGross = firstNumber(root, ['ITR1_IncomeDeductions.GrossSalary', 'ITR1_IncomeDeductions.Salary'])
  const salaryNet = firstNumber(root, ['ITR1_IncomeDeductions.IncomeFromSal'])
  const hp = firstNumber(root, ['ITR1_IncomeDeductions.TotalIncomeChargeableUnHP', 'ITR1_IncomeDeductions.TotalIncomeOfHP'])
  const os = firstNumber(root, ['ITR1_IncomeDeductions.IncomeOthSrc'])
  const ltcg = firstNumber(root, ['LTCG112A.LongCap112A', 'ITR1_IncomeDeductions.LTCG112A.LongCap112A'])
  const totalIncome = firstNumber(root, ['ITR1_IncomeDeductions.TotalIncome'])
  const gti = firstNumber(root, ['ITR1_IncomeDeductions.GrossTotIncomeIncLTCG112A', 'ITR1_IncomeDeductions.GrossTotIncome'])
  const via = firstNumber(root, [
    'ITR1_IncomeDeductions.DeductUndChapVIA.TotalChapVIADeductions',
    'ITR1_IncomeDeductions.UsrDeductUndChapVIA.TotalChapVIADeductions',
  ])
  const name = firstString(root, ['PersonalInfo.AssesseeName.SurNameOrOrgName'])
  const firstName = firstString(root, ['PersonalInfo.AssesseeName.FirstName'])
  const properties = getAtPath(root, 'ITR1_IncomeDeductions.PropertyDetails')
  const hpCount = Array.isArray(properties) ? properties.length : hp.value !== 0 ? 1 : 0
  const returnSec = firstNumber(root, ['FilingStatus.ReturnFileSec'])

  return {
    formType: 'ITR-1',
    assessmentYear: detected.assessmentYear,
    financialYear: fyFromAy(detected.assessmentYear),
    taxpayer: {
      name: [firstName.value, name.value].filter(Boolean).join(' ') || 'Taxpayer',
      pan: firstString(root, ['PersonalInfo.PAN']).value,
      dob: firstString(root, ['PersonalInfo.DOB']).value || undefined,
      residentialStatus: 'RES',
    },
    filing: {
      regime: regime.regime,
      optOutNewTaxRegime: regime.flag,
      returnFileSec: returnSec.value || undefined,
      filingDate: firstString(root, ['CreationInfo.JSONCreationDate', 'Verification.Date']).value || undefined,
      isBelated: returnSec.value === 12,
    },
    income: {
      salaryGross: traced(prefix, salaryGross),
      salaryExemptions: traced(prefix, firstNumber(root, ['ITR1_IncomeDeductions.AllwncExemptUs10.TotalAllwncExemptUs10'])),
      salaryStandardDeduction: traced(prefix, firstNumber(root, ['ITR1_IncomeDeductions.DeductionUs16ia'])),
      salaryNet: traced(prefix, salaryNet),
      houseProperty: traced(prefix, hp),
      housePropertyCount: hpCount,
      otherSources: traced(prefix, os),
      savingsInterest: traced(prefix, { value: 0, path: os.path }),
      termDepositInterest: traced(prefix, { value: 0, path: os.path }),
      indianDividend: traced(prefix, { value: 0, path: os.path }),
      foreignDividend: traced(prefix, { value: 0, path: os.path }),
      business: traced(prefix, { value: 0, path: 'ITR1_IncomeDeductions' }),
      speculativeBusiness: traced(prefix, { value: 0, path: 'ITR1_IncomeDeductions' }),
      nonSpeculativeBusiness: traced(prefix, { value: 0, path: 'ITR1_IncomeDeductions' }),
    },
    capitalGains: {
      indianListedStcg: traced(prefix, { value: 0, path: 'LTCG112A' }),
      indianListedLtcg: traced(prefix, ltcg),
      foreignStcg: traced(prefix, { value: 0, path: 'LTCG112A' }),
      foreignLtcg: traced(prefix, { value: 0, path: 'LTCG112A' }),
      otherStcgAppRate: traced(prefix, { value: 0, path: 'LTCG112A' }),
      otherLtcg112: traced(prefix, { value: 0, path: 'LTCG112A' }),
      debtMf50AA: traced(prefix, { value: 0, path: 'LTCG112A' }),
      propertyLtcg: traced(prefix, { value: 0, path: 'LTCG112A' }),
      vdaIncome: traced(prefix, { value: 0, path: 'LTCG112A' }),
      vdaLosses: traced(prefix, { value: 0, path: 'LTCG112A' }),
      totalStcg: traced(prefix, { value: 0, path: 'LTCG112A' }),
      totalLtcg: traced(prefix, ltcg),
      totalCg: traced(prefix, ltcg),
      quarterly: {
        upto15Jun: 0,
        upto15Sep: 0,
        upto15Dec: 0,
        upto15Mar: 0,
        upto31Mar: 0,
        path: `${prefix}.LTCG112A`,
        present: false,
      },
      schedule112AExemptionClaimed: traced(prefix, { value: Math.max(ltcg.value, 0), path: ltcg.path }),
    },
    deductions: {
      chapterVia: traced(prefix, via),
      section80C: traced(prefix, firstNumber(root, ['ITR1_IncomeDeductions.DeductUndChapVIA.Section80C'])),
    },
    totals: {
      grossTotalIncome: traced(prefix, gti),
      totalIncome: traced(prefix, totalIncome),
    },
    tax: {
      taxAtNormalRates: traced(prefix, firstNumber(root, ['ITR1_TaxComputation.TotalTaxPayable'])),
      taxAtSpecialRates: traced(prefix, { value: 0, path: 'ITR1_TaxComputation.TotalTaxPayable' }),
      rebate87A: traced(prefix, firstNumber(root, ['ITR1_TaxComputation.Rebate87A'])),
      surcharge: traced(prefix, { value: 0, path: 'ITR1_TaxComputation' }),
      cess: traced(prefix, firstNumber(root, ['ITR1_TaxComputation.EducationCess'])),
      grossTaxLiability: traced(prefix, firstNumber(root, ['ITR1_TaxComputation.GrossTaxLiability'])),
      relief90: traced(prefix, { value: 0, path: 'ITR1_TaxComputation' }),
      relief91: traced(prefix, { value: 0, path: 'ITR1_TaxComputation' }),
      netTaxLiability: traced(prefix, firstNumber(root, ['ITR1_TaxComputation.NetTaxLiability'])),
      interest234A: traced(prefix, firstNumber(root, ['ITR1_TaxComputation.IntrstPay.IntrstPayUs234A'])),
      interest234B: traced(prefix, firstNumber(root, ['ITR1_TaxComputation.IntrstPay.IntrstPayUs234B'])),
      interest234C: traced(prefix, firstNumber(root, ['ITR1_TaxComputation.IntrstPay.IntrstPayUs234C'])),
      fee234F: traced(prefix, firstNumber(root, ['ITR1_TaxComputation.IntrstPay.LateFilingFee234F'])),
      totalTaxPlusInterest: traced(prefix, firstNumber(root, ['ITR1_TaxComputation.TotTaxPlusIntrstPay'])),
    },
    taxesPaid: {
      tds: traced(prefix, firstNumber(root, ['TaxPaid.TaxesPaid.TDS'])),
      tcs: traced(prefix, firstNumber(root, ['TaxPaid.TaxesPaid.TCS'])),
      advanceTax: traced(prefix, firstNumber(root, ['TaxPaid.TaxesPaid.AdvanceTax'])),
      selfAssessmentTax: traced(prefix, firstNumber(root, ['TaxPaid.TaxesPaid.SelfAssessmentTax'])),
      total: traced(prefix, firstNumber(root, ['TaxPaid.TaxesPaid.TotalTaxesPaid'])),
    },
    specialRates: [],
    foreign: {
      fsiIncome: traced(prefix, { value: 0, path: 'ITR1' }),
      fsiTaxPaid: traced(prefix, { value: 0, path: 'ITR1' }),
      trRelief: traced(prefix, { value: 0, path: 'ITR1' }),
      trTaxPaid: traced(prefix, { value: 0, path: 'ITR1' }),
      faHasEntries: false,
      faPath: `${prefix}`,
      fsiPath: `${prefix}`,
      trPath: `${prefix}`,
    },
    disclosures: {
      scheduleAlPresent: false,
      scheduleAlPath: `${prefix}`,
      currentYearLossCarryForward: traced(prefix, { value: 0, path: 'ITR1' }),
      unlistedSharesFlag: false,
    },
    raw,
  }
}
