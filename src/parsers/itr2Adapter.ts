import type { DetectedForm } from './detectItrForm'
import { regimeFromFilingStatus } from './regimeFromFilingStatus'
import {
  asArray,
  firstNumber,
  firstString,
  getAtPath,
  isNonEmptyObject,
} from './safeGet'
import type {
  NormalizedITR,
  QuarterlyBreakup,
  ResidentialStatus,
  SpecialRateFiling,
} from '../types/normalizedItr'
import { asNumber } from '../utils/money'

function fyFromAy(ay: string): string {
  const start = Number(ay.slice(0, 4))
  if (!Number.isFinite(start)) return ay
  return `${start - 1}-${String(start).slice(-2)}`
}

function traced(prefix: string, hit: { value: number; path: string }) {
  return { value: hit.value, path: `${prefix}.${hit.path}` }
}

function residential(value: string): ResidentialStatus {
  if (value === 'RES' || value === 'NRI' || value === 'NOR') return value
  return 'UNKNOWN'
}

function readQuarterly(root: unknown, prefix: string): QuarterlyBreakup {
  const base = 'ScheduleCGFor23.AccruOrRecOfCG'
  const buckets = [
    'ShortTermUnder20Per.DateRange',
    'ShortTermUnder15Per.DateRange',
    'ShortTermUnderAppRate.DateRange',
    'LongTermUnder12_5Per.DateRange',
    'LongTermUnder10Per.DateRange',
    'LongTermUnder20Per.DateRange',
    'VDATrnsfGainsUnder30Per.DateRange',
  ]
  const totals = {
    upto15Jun: 0,
    upto15Sep: 0,
    upto15Dec: 0,
    upto15Mar: 0,
    upto31Mar: 0,
  }
  let present = false
  for (const bucket of buckets) {
    const node = getAtPath(root, `${base}.${bucket}`)
    if (node && typeof node === 'object') {
      present = true
      const row = node as Record<string, unknown>
      totals.upto15Jun += asNumber(row.Upto15Of6)
      totals.upto15Sep += asNumber(row.Upto15Of9)
      totals.upto15Dec += asNumber(row.Up16Of9To15Of12)
      totals.upto15Mar += asNumber(row.Up16Of12To15Of3)
      totals.upto31Mar += asNumber(row.Up16Of3To31Of3)
    }
  }
  return { ...totals, path: `${prefix}.${base}`, present }
}

function readSpecialRates(root: unknown, prefix: string): SpecialRateFiling[] {
  return asArray(getAtPath(root, 'ScheduleSI.SplCodeRateTax')).map((row, index) => {
    const item = (row ?? {}) as Record<string, unknown>
    return {
      sectionCode: String(item.SecCode ?? ''),
      income: asNumber(item.SplRateInc),
      tax: asNumber(item.SplRateIncTax),
      ratePercent: item.SplRatePercent == null ? undefined : asNumber(item.SplRatePercent),
      path: `${prefix}.ScheduleSI.SplCodeRateTax[${index}]`,
    }
  })
}

function sumFsi(root: unknown): { income: number; taxPaid: number } {
  const rows = asArray(getAtPath(root, 'ScheduleFSI.ScheduleFSIDtls'))
  let income = 0
  let taxPaid = 0
  for (const row of rows) {
    const item = (row ?? {}) as Record<string, unknown>
    const total = (item.TotalCountryWise ?? {}) as Record<string, unknown>
    income += asNumber(total.IncFrmOutsideInd)
    taxPaid += asNumber(total.TaxPaidOutsideInd)
    if (!item.TotalCountryWise) {
      for (const head of ['IncFromSal', 'IncFromHP', 'IncCapGain', 'IncOthSrc']) {
        const block = (item[head] ?? {}) as Record<string, unknown>
        income += asNumber(block.IncFrmOutsideInd)
        taxPaid += asNumber(block.TaxPaidOutsideInd)
      }
    }
  }
  return { income, taxPaid }
}

export function adaptItr2or3(
  detected: DetectedForm,
  raw: unknown,
  extras?: Partial<NormalizedITR['income']> & { businessPath?: string },
): NormalizedITR {
  const root = detected.root
  const prefix = detected.rootPath
  const formType = detected.formType
  const regime = regimeFromFilingStatus(root, detected.assessmentYear, ['PartA_GEN1.FilingStatus', 'FilingStatus'])
  const res = firstString(root, ['PartA_GEN1.FilingStatus.ResidentialStatus'])
  const salaryNet = firstNumber(root, ['ScheduleS.TotIncUnderHeadSalaries', 'PartB-TI.Salaries'])
  const hp = firstNumber(root, ['ScheduleHP.TotalIncomeChargeableUnHP', 'PartB-TI.IncomeFromHP'])
  const os = firstNumber(root, ['ScheduleOS.IncChargeable', 'PartB-TI.IncFromOS.TotIncFromOS', 'ScheduleOS.TotOthSrcNoRaceHorse'])
  const indianStcg = firstNumber(root, [
    'PartB-TI.CapGain.ShortTerm.ShortTerm20Per',
    'PartB-TI.CapGain.ShortTerm.ShortTerm15Per',
    'ScheduleCGFor23.ShortTermCapGainFor23.EquityMFonSTT[0].EquityMFonSTTDtls.CapgainonAssets',
  ])
  const appRateStcg = firstNumber(root, [
    'PartB-TI.CapGain.ShortTerm.ShortTermAppRate',
    'ScheduleCGFor23.ShortTermCapGainFor23.SaleOnOtherAssets.CapgainonAssets',
  ])
  const ltcg112A = firstNumber(root, [
    'Schedule112A.TotalBalance112A',
    'ScheduleCGFor23.LongTermCapGain23.SaleOfEquityShareUs112A.CapgainonAssets',
    'ScheduleCGFor23.LongTermCapGain23.SaleOfEquityShareUs112A.BalanceCG',
    'PartB-TI.CapGain.LongTerm.LongTerm10Per',
  ])
  const ltcg112 = firstNumber(root, [
    'PartB-TI.CapGain.LongTerm.LongTerm12_5Per',
    'PartB-TI.CapGain.LongTerm.LongTerm20Per',
    'ScheduleCGFor23.LongTermCapGain23.SaleofAssetNADtls.SaleofAssetNA.CapgainonAssets',
  ])
  const vda = firstNumber(root, ['ScheduleVDA.TotIncCapGain', 'ScheduleCGFor23.IncmFromVDATrnsf', 'PartB-TI.CapGain.CapGains30Per115BBH'])
  const totalIncome = firstNumber(root, ['PartB-TI.TotalIncome'])
  const gti = firstNumber(root, ['PartB-TI.GrossTotalIncome'])
  const via = firstNumber(root, ['ScheduleVIA.DeductUndChapVIA.TotalChapVIADeductions', 'PartB-TI.DeductionsUnderScheduleVIA'])
  const fsi = sumFsi(root)
  const trRelief = firstNumber(root, ['ScheduleTR1.TotalTaxReliefOutsideIndia', 'PartB_TTI.ComputationOfTaxLiability.TaxRelief.Section90'])
  const trTaxPaid = firstNumber(root, ['ScheduleTR1.TotalTaxPaidOutsideIndia'])
  const faNode = getAtPath(root, 'ScheduleFA')
  const alNode = getAtPath(root, 'ScheduleAL')
  const properties = asArray(getAtPath(root, 'ScheduleHP.PropertyDetails'))
  const name = firstString(root, ['PartA_GEN1.PersonalInfo.AssesseeName.SurNameOrOrgName'])
  const firstName = firstString(root, ['PartA_GEN1.PersonalInfo.AssesseeName.FirstName'])
  const pan = firstString(root, ['PartA_GEN1.PersonalInfo.PAN'])
  const dob = firstString(root, ['PartA_GEN1.PersonalInfo.DOB'])
  const filingDate = firstString(root, ['CreationInfo.JSONCreationDate', 'Verification.Date'])
  const returnSec = firstNumber(root, ['PartA_GEN1.FilingStatus.ReturnFileSec'])
  const vdaRows = asArray(getAtPath(root, 'ScheduleVDA.ScheduleVDADtls'))
  const vdaLosses = vdaRows.reduce((total: number, row) => {
    const income = asNumber((row as Record<string, unknown>).IncomeFromVDA)
    return income < 0 ? total + Math.abs(income) : total
  }, 0)
  const foreignDividend = firstNumber(root, [
    'ScheduleFSI.ScheduleFSIDtls[0].IncOthSrc.IncFrmOutsideInd',
    'ScheduleOS.IncOthThanOwnRaceHorse.DividendGross',
  ])
  const business = extras?.business ?? traced(prefix, firstNumber(root, ['PartB-TI.ProfBusGain', 'PartB-TI.IncFromBus']))

  return {
    formType,
    assessmentYear: detected.assessmentYear,
    financialYear: fyFromAy(detected.assessmentYear),
    taxpayer: {
      name: [firstName.value, name.value].filter(Boolean).join(' ') || 'Taxpayer',
      pan: pan.value,
      dob: dob.value || undefined,
      residentialStatus: residential(res.value),
    },
    filing: {
      regime: regime.regime,
      optOutNewTaxRegime: regime.flag,
      returnFileSec: returnSec.value || undefined,
      filingDate: filingDate.value || undefined,
      isBelated: returnSec.value === 12,
    },
    income: {
      salaryGross: traced(prefix, firstNumber(root, ['ScheduleS.TotalGrossSalary'])),
      salaryExemptions: traced(prefix, firstNumber(root, ['ScheduleS.AllwncExtentExemptUs10'])),
      salaryStandardDeduction: traced(prefix, firstNumber(root, ['ScheduleS.DeductionUnderSection16ia'])),
      salaryNet: traced(prefix, salaryNet),
      houseProperty: traced(prefix, hp),
      housePropertyCount: properties.length,
      otherSources: traced(prefix, os),
      savingsInterest: traced(prefix, firstNumber(root, ['ScheduleOS.IncOthThanOwnRaceHorse.IntrstFrmSavingBank'])),
      termDepositInterest: traced(prefix, firstNumber(root, ['ScheduleOS.IncOthThanOwnRaceHorse.IntrstFrmTermDeposit'])),
      indianDividend: traced(prefix, firstNumber(root, ['ScheduleOS.IncOthThanOwnRaceHorse.DividendGross'])),
      foreignDividend: traced(prefix, foreignDividend),
      business,
      speculativeBusiness: extras?.speculativeBusiness ?? traced(prefix, { value: 0, path: 'PartB-TI' }),
      nonSpeculativeBusiness: extras?.nonSpeculativeBusiness ?? traced(prefix, { value: 0, path: 'PartB-TI' }),
    },
    capitalGains: {
      indianListedStcg: traced(prefix, indianStcg),
      indianListedLtcg: traced(prefix, ltcg112A),
      foreignStcg: traced(prefix, { value: 0, path: 'ScheduleCGFor23.ShortTermCapGainFor23.SaleOnOtherAssets' }),
      foreignLtcg: traced(prefix, { value: 0, path: 'ScheduleCGFor23.LongTermCapGain23.SaleofAssetNADtls' }),
      otherStcgAppRate: traced(prefix, appRateStcg),
      otherLtcg112: traced(prefix, ltcg112),
      debtMf50AA: traced(prefix, { value: 0, path: 'ScheduleCGFor23' }),
      propertyLtcg: traced(prefix, firstNumber(root, ['ScheduleCGFor23.LongTermCapGain23.SaleofLandBuild'])),
      vdaIncome: traced(prefix, vda),
      vdaLosses: traced(prefix, { value: vdaLosses, path: 'ScheduleVDA.ScheduleVDADtls' }),
      totalStcg: traced(prefix, firstNumber(root, ['ScheduleCGFor23.ShortTermCapGainFor23.TotalSTCG', 'PartB-TI.CapGain.ShortTerm.TotalShortTerm'])),
      totalLtcg: traced(prefix, firstNumber(root, ['ScheduleCGFor23.LongTermCapGain23.TotalLTCG', 'PartB-TI.CapGain.LongTerm.TotalLongTerm'])),
      totalCg: traced(prefix, firstNumber(root, ['ScheduleCGFor23.TotScheduleCGFor23', 'PartB-TI.CapGain.TotalCapGains'])),
      quarterly: readQuarterly(root, prefix),
      schedule112AExemptionClaimed: traced(prefix, { value: Math.max(ltcg112A.value, 0), path: ltcg112A.path }),
    },
    deductions: {
      chapterVia: traced(prefix, via),
      section80C: traced(prefix, firstNumber(root, ['ScheduleVIA.DeductUndChapVIA.Section80C', 'Schedule80C.TotalAmt'])),
    },
    totals: {
      grossTotalIncome: traced(prefix, gti),
      totalIncome: traced(prefix, totalIncome),
    },
    tax: {
      taxAtNormalRates: traced(prefix, firstNumber(root, ['PartB_TTI.ComputationOfTaxLiability.TaxPayableOnTI.TaxAtNormalRatesOnAggrInc'])),
      taxAtSpecialRates: traced(prefix, firstNumber(root, ['PartB_TTI.ComputationOfTaxLiability.TaxPayableOnTI.TaxAtSpecialRates', 'ScheduleSI.TotSplRateIncTax'])),
      rebate87A: traced(prefix, firstNumber(root, ['PartB_TTI.ComputationOfTaxLiability.Rebate87A'])),
      surcharge: traced(prefix, firstNumber(root, ['PartB_TTI.ComputationOfTaxLiability.TotalSurcharge'])),
      cess: traced(prefix, firstNumber(root, ['PartB_TTI.ComputationOfTaxLiability.EducationCess'])),
      grossTaxLiability: traced(prefix, firstNumber(root, ['PartB_TTI.ComputationOfTaxLiability.GrossTaxLiability'])),
      relief90: traced(prefix, firstNumber(root, ['PartB_TTI.ComputationOfTaxLiability.TaxRelief.Section90'])),
      relief91: traced(prefix, firstNumber(root, ['PartB_TTI.ComputationOfTaxLiability.TaxRelief.Section91'])),
      netTaxLiability: traced(prefix, firstNumber(root, ['PartB_TTI.ComputationOfTaxLiability.NetTaxLiability'])),
      interest234A: traced(prefix, firstNumber(root, ['PartB_TTI.ComputationOfTaxLiability.IntrstPay.IntrstPayUs234A'])),
      interest234B: traced(prefix, firstNumber(root, ['PartB_TTI.ComputationOfTaxLiability.IntrstPay.IntrstPayUs234B'])),
      interest234C: traced(prefix, firstNumber(root, ['PartB_TTI.ComputationOfTaxLiability.IntrstPay.IntrstPayUs234C'])),
      fee234F: traced(prefix, firstNumber(root, ['PartB_TTI.ComputationOfTaxLiability.IntrstPay.LateFilingFee234F'])),
      totalTaxPlusInterest: traced(prefix, firstNumber(root, ['PartB_TTI.ComputationOfTaxLiability.AggregateTaxInterestLiability'])),
    },
    taxesPaid: {
      tds: traced(prefix, firstNumber(root, ['PartB_TTI.TaxPaid.TaxesPaid.TDS'])),
      tcs: traced(prefix, firstNumber(root, ['PartB_TTI.TaxPaid.TaxesPaid.TCS'])),
      advanceTax: traced(prefix, firstNumber(root, ['PartB_TTI.TaxPaid.TaxesPaid.AdvanceTax'])),
      selfAssessmentTax: traced(prefix, firstNumber(root, ['PartB_TTI.TaxPaid.TaxesPaid.SelfAssessmentTax'])),
      total: traced(prefix, firstNumber(root, ['PartB_TTI.TaxPaid.TaxesPaid.TotalTaxesPaid'])),
    },
    specialRates: readSpecialRates(root, prefix),
    foreign: {
      fsiIncome: traced(prefix, { value: fsi.income, path: 'ScheduleFSI.ScheduleFSIDtls' }),
      fsiTaxPaid: traced(prefix, { value: fsi.taxPaid, path: 'ScheduleFSI.ScheduleFSIDtls' }),
      trRelief: traced(prefix, trRelief),
      trTaxPaid: traced(prefix, trTaxPaid),
      faHasEntries: isNonEmptyObject(faNode),
      faPath: `${prefix}.ScheduleFA`,
      fsiPath: `${prefix}.ScheduleFSI`,
      trPath: `${prefix}.ScheduleTR1`,
    },
    disclosures: {
      scheduleAlPresent: isNonEmptyObject(alNode),
      scheduleAlPath: `${prefix}.ScheduleAL`,
      currentYearLossCarryForward: traced(
        prefix,
        firstNumber(root, [
          'ScheduleCFL.CurrentAYloss.LossSummaryDetail.TotalSTCGPTILossCF',
          'PartB-TI.LossesOfCurrentYearCarriedFwd',
        ]),
      ),
      unlistedSharesFlag: firstString(root, ['PartA_GEN1.FilingStatus.HeldUnlistedEqShrPrYrFlg']).value === 'Y',
    },
    raw,
  }
}

export function adaptItr2(detected: DetectedForm, raw: unknown): NormalizedITR {
  return adaptItr2or3(detected, raw)
}
