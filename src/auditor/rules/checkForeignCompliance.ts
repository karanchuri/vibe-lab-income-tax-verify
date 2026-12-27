import type { RedFlag } from '../../types/auditReport'
import type { NormalizedITR } from '../../types/normalizedItr'
import type { TaxRules } from '../../types/taxRules'
import { formatInr } from '../../utils/money'

function specialCodeLooksLikeIndianEquity(code: string): boolean {
  const normalized = code.replace(/\s/g, '').toUpperCase()
  return ['1A', '111A', '2A', '112A'].includes(normalized)
}

export function checkForeignCompliance(itr: NormalizedITR, rules: TaxRules): RedFlag[] {
  const flags: RedFlag[] = []
  const hasForeignIncome =
    itr.foreign.fsiIncome.value > 0 ||
    itr.income.foreignDividend.value > 0 ||
    itr.capitalGains.foreignStcg.value > 0 ||
    itr.capitalGains.foreignLtcg.value > 0
  const hasForeignHint = hasForeignIncome || itr.foreign.trRelief.value > 0 || itr.foreign.trTaxPaid.value > 0

  if (hasForeignHint && !itr.foreign.faHasEntries && itr.taxpayer.residentialStatus !== 'NRI') {
    flags.push({
      id: 'missing-schedule-fa',
      severity: 'CRITICAL',
      title: 'Foreign income is reported but Schedule FA is empty',
      whatWentWrong: 'Schedule FSI, Schedule TR, or foreign dividend/capital-gain amounts are present, but Schedule FA has no entries.',
      whyItMatters: 'Resident and ordinarily resident taxpayers must disclose foreign accounts and assets for the calendar year. Non-disclosure can attract Black Money Act penalties.',
      howToFix: 'Ask your CA to complete Schedule FA for every foreign brokerage, RSU, ESPP, and bank account held at any time from 1 January to 31 December.',
      jsonSourcePath: itr.foreign.faPath,
      checklist: [
        'List foreign brokerage and bank accounts held during the calendar year',
        'Report US stocks, RSUs, and ESPP even if sold',
        'Use calendar year, not financial year',
      ],
    })
  }

  const claimedIndianEquity =
    itr.capitalGains.indianListedStcg.value > 0 || itr.capitalGains.indianListedLtcg.value > 0
  const fsiCapGain = itr.foreign.fsiIncome.value > 0 && itr.capitalGains.otherStcgAppRate.value === 0 && itr.capitalGains.otherLtcg112.value === 0
  if (claimedIndianEquity && fsiCapGain && itr.specialRates.some((row) => specialCodeLooksLikeIndianEquity(row.sectionCode))) {
    flags.push({
      id: 'foreign-equity-misclassified',
      severity: 'CRITICAL',
      title: 'Foreign shares may have been taxed as Indian listed equity',
      whatWentWrong: 'The return claims section 111A/112A treatment while foreign-source income is also present and no slab/section 112 foreign-equity bucket was found.',
      whyItMatters: 'US and other foreign shares are not eligible for 20% 111A or the ₹1.25 lakh 112A exemption. Short-term foreign gains are slab-rated; long-term gains are generally 12.5% u/s 112.',
      howToFix: 'Ask your CA to move foreign equity gains out of 111A/112A, convert USD using the Rule 115 SBI TT buying rate, and recompute tax.',
      jsonSourcePath: itr.capitalGains.indianListedStcg.path,
    })
  }

  const relief = itr.tax.relief90.value + itr.tax.relief91.value
  if (relief > 0 || itr.foreign.trRelief.value > 0) {
    if (Math.abs(relief - itr.foreign.trRelief.value) > rules.metadata.roundingTolerance && itr.foreign.trRelief.value > 0) {
      flags.push({
        id: 'tr-relief-mismatch',
        severity: 'CRITICAL',
        title: 'DTAA relief in Part B-TTI does not match Schedule TR',
        whatWentWrong: `Part B-TTI relief is ${formatInr(relief)} while Schedule TR reports ${formatInr(itr.foreign.trRelief.value)}.`,
        whyItMatters: 'Foreign tax credit must be consistent across Schedule FSI, Schedule TR, and Part B-TTI.',
        howToFix: 'Ask your CA to reconcile Schedule TR with Part B-TTI and confirm Form 67 was filed before claiming relief.',
        jsonSourcePath: itr.tax.relief90.path,
      })
    }

    flags.push({
      id: 'form-67-checklist',
      severity: 'WARNING',
      title: 'Form 67 filing checklist for foreign tax credit',
      whatWentWrong: 'The return claims relief for taxes paid outside India.',
      whyItMatters: 'Form 67 is mandatory to claim DTAA relief. The credit cannot exceed Indian tax on that foreign income at the average Indian rate.',
      howToFix: 'Confirm Form 67 was filed on the e-filing portal for the same assessment year, with country-wise tax paid and income.',
      jsonSourcePath: itr.foreign.trPath,
      checklist: [
        'Form 67 filed on the income-tax portal for this AY',
        'Gross foreign dividend declared in Schedule OS and Schedule FSI',
        'FTC limited to min(foreign tax paid, Indian tax at average rate)',
        'No FTC claimed on US stock capital gains (US tax is generally zero)',
      ],
    })
  }

  if (hasForeignIncome && itr.taxpayer.residentialStatus !== 'NRI') {
    flags.push({
      id: 'schedule-fa-calendar-year',
      severity: 'INFO',
      title: 'Schedule FA uses the calendar year',
      whatWentWrong: 'Foreign income or assets were detected.',
      whyItMatters: `Schedule FA covers ${rules.foreignAndDtaa.scheduleFaPeriod.replace('_', ' ').toLowerCase()} holdings, which is a different window from the financial year.`,
      howToFix: 'Ask your CA to confirm every foreign account held between 1 January and 31 December is listed, including accounts closed during the year.',
      jsonSourcePath: itr.foreign.faPath,
    })
  }

  return flags
}
