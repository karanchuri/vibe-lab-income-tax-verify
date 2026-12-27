import type { RedFlag } from '../../types/auditReport'
import type { NormalizedITR } from '../../types/normalizedItr'
import type { TaxRules } from '../../types/taxRules'
import { formatInr } from '../../utils/money'

export function checkFormAndDisclosures(itr: NormalizedITR, rules: TaxRules): RedFlag[] {
  const flags: RedFlag[] = []
  const totalIncome = itr.totals.totalIncome.value
  const hasStcg = itr.capitalGains.indianListedStcg.value !== 0 || itr.capitalGains.otherStcgAppRate.value !== 0
  const hasBusiness = itr.income.business.value !== 0 || itr.income.speculativeBusiness.value !== 0 || itr.income.nonSpeculativeBusiness.value !== 0
  const hasForeign = itr.foreign.faHasEntries || itr.foreign.fsiIncome.value > 0
  const hasVda = itr.capitalGains.vdaIncome.value !== 0 || itr.capitalGains.vdaLosses.value !== 0

  if (itr.formType === 'ITR-1') {
    if (totalIncome > rules.thresholds.itr1MaxTotalIncome) {
      flags.push({
        id: 'itr1-income-limit',
        severity: 'CRITICAL',
        title: 'ITR-1 used even though total income exceeds the limit',
        whatWentWrong: `Total income is ${formatInr(totalIncome)}, above ${formatInr(rules.thresholds.itr1MaxTotalIncome)}.`,
        whyItMatters: 'ITR-1 is not valid above the prescribed income ceiling.',
        howToFix: 'Ask your CA to file ITR-2 (or ITR-3 if there is business income) instead of ITR-1.',
        jsonSourcePath: itr.totals.totalIncome.path,
      })
    }
    if (hasStcg || hasForeign || hasVda || itr.capitalGains.indianListedLtcg.value > rules.thresholds.itr1MaxLtcg112A) {
      flags.push({
        id: 'itr1-ineligible-income',
        severity: 'CRITICAL',
        title: 'ITR-1 used with income that belongs in ITR-2',
        whatWentWrong: 'The JSON is ITR-1 but includes STCG, foreign assets/income, VDA, or LTCG u/s 112A above the allowed limit.',
        whyItMatters: 'The wrong form can make the return defective.',
        howToFix: 'Ask your CA to migrate the return to ITR-2 and complete the missing schedules.',
        jsonSourcePath: 'ITR.ITR1',
      })
    }
    if (itr.income.housePropertyCount > rules.thresholds.itr1MaxHouseProperties) {
      flags.push({
        id: 'itr1-hp-count',
        severity: 'WARNING',
        title: 'ITR-1 house-property count exceeds the allowed number',
        whatWentWrong: `${itr.income.housePropertyCount} house properties were found.`,
        whyItMatters: `This year's ITR-1 allows up to ${rules.thresholds.itr1MaxHouseProperties} house properties.`,
        howToFix: 'Ask your CA to confirm the house-property count or move to ITR-2.',
        jsonSourcePath: itr.income.houseProperty.path,
      })
    }
  }

  if (itr.formType === 'ITR-2' && hasBusiness) {
    flags.push({
      id: 'itr2-with-business',
      severity: 'CRITICAL',
      title: 'ITR-2 used despite business, speculative, or F&O income',
      whatWentWrong: `Business income of ${formatInr(itr.income.business.value)} was detected on an ITR-2.`,
      whyItMatters: 'Intraday equity is speculative business income and F&O is non-speculative business income. Both require ITR-3.',
      howToFix: 'Ask your CA to file ITR-3 with Schedule BP, and the P&L / balance sheet if books are maintained.',
      jsonSourcePath: itr.income.business.path,
    })
  }

  if ((itr.formType === 'ITR-2' || itr.formType === 'ITR-3') && totalIncome > rules.thresholds.scheduleAlThreshold && !itr.disclosures.scheduleAlPresent) {
    flags.push({
      id: 'missing-schedule-al',
      severity: 'CRITICAL',
      title: `Schedule AL is missing even though income exceeds ${formatInr(rules.thresholds.scheduleAlThreshold)}`,
      whatWentWrong: `Total income is ${formatInr(totalIncome)} and Schedule AL is empty.`,
      whyItMatters: `ITR-2 and ITR-3 require assets and liabilities at historical cost as of 31 March when income exceeds ${formatInr(rules.thresholds.scheduleAlThreshold)}.`,
      howToFix: 'Ask your CA to complete Schedule AL with immovable property, movable assets, and related liabilities.',
      jsonSourcePath: itr.disclosures.scheduleAlPath,
    })
  }

  if (itr.filing.regime === 'new' && itr.deductions.chapterVia.value > 0 && !rules.regimes.new.allowChapterVia) {
    flags.push({
      id: 'via-in-new-regime',
      severity: 'WARNING',
      title: 'Chapter VI-A deductions claimed under the new regime',
      whatWentWrong: `Deductions of ${formatInr(itr.deductions.chapterVia.value)} were claimed while the new regime is selected.`,
      whyItMatters: 'Most Chapter VI-A deductions such as 80C and 80D are not available under the new regime.',
      howToFix: 'Ask your CA to confirm whether any claimed deduction is actually allowed in the new regime, or whether the old regime is intended.',
      jsonSourcePath: itr.deductions.chapterVia.path,
    })
  }

  return flags
}
