import type { RedFlag } from '../../types/auditReport'
import type { NormalizedITR } from '../../types/normalizedItr'
import type { TaxRules } from '../../types/taxRules'
import { formatInr, sum } from '../../utils/money'

export function checkCapitalGainsTraps(itr: NormalizedITR, rules: TaxRules): RedFlag[] {
  const flags: RedFlag[] = []
  const cgTotal = Math.abs(itr.capitalGains.totalCg.value) || Math.abs(itr.capitalGains.totalStcg.value) + Math.abs(itr.capitalGains.totalLtcg.value)
  const quarterly = itr.capitalGains.quarterly
  const quarterlySum = sum([
    quarterly.upto15Jun,
    quarterly.upto15Sep,
    quarterly.upto15Dec,
    quarterly.upto15Mar,
    quarterly.upto31Mar,
  ])

  if (itr.formType !== 'ITR-1' && cgTotal > 0) {
    if (!quarterly.present || quarterlySum === 0) {
      flags.push({
        id: 'missing-quarterly-cg',
        severity: 'WARNING',
        title: 'Quarterly capital-gains breakup is missing',
        whatWentWrong: 'Capital gains are reported, but the AccruOrRecOfCG quarterly buckets are blank or zero.',
        whyItMatters: 'Section 234C interest uses the quarter in which capital gains arose. A blank breakup can inflate advance-tax interest.',
        howToFix: 'Ask your CA to fill Upto15Of6, Upto15Of9, Up16Of9To15Of12, Up16Of12To15Of3 and Up16Of3To31Of3 so they add up to the capital gains.',
        jsonSourcePath: quarterly.path,
      })
    } else if (Math.abs(quarterlySum - cgTotal) > rules.metadata.roundingTolerance && Math.abs(quarterlySum - (itr.capitalGains.totalStcg.value + itr.capitalGains.totalLtcg.value + itr.capitalGains.vdaIncome.value)) > rules.metadata.roundingTolerance) {
      flags.push({
        id: 'quarterly-cg-sum',
        severity: 'WARNING',
        title: 'Quarterly capital-gains breakup does not add up',
        whatWentWrong: `Quarterly amounts sum to ${formatInr(quarterlySum)} while capital gains are about ${formatInr(cgTotal)}.`,
        whyItMatters: 'An inconsistent quarterly table can distort section 234C interest.',
        howToFix: 'Ask your CA to reconcile the quarterly CG table with Schedule CG totals.',
        jsonSourcePath: quarterly.path,
      })
    }
  }

  if (!rules.specialIncomes.vdaCrypto.allowLossSetOff && itr.capitalGains.vdaLosses.value > 0) {
    const reported = itr.capitalGains.vdaIncome.value
    if (reported < itr.capitalGains.vdaLosses.value && reported >= 0) {
      flags.push({
        id: 'vda-loss-setoff',
        severity: 'CRITICAL',
        title: 'VDA losses appear to have been netted',
        whatWentWrong: `Schedule VDA shows losses of ${formatInr(itr.capitalGains.vdaLosses.value)} while net VDA income is ${formatInr(reported)}.`,
        whyItMatters: 'Section 115BBH does not allow VDA losses to be set off against other VDA gains or any other income.',
        howToFix: 'Ask your CA to tax each profitable VDA transfer at 30% and ignore VDA losses for set-off and carry-forward.',
        jsonSourcePath: itr.capitalGains.vdaIncome.path,
      })
    } else {
      flags.push({
        id: 'vda-loss-present',
        severity: 'INFO',
        title: 'VDA losses cannot be set off',
        whatWentWrong: `Schedule VDA contains loss rows totalling ${formatInr(itr.capitalGains.vdaLosses.value)}.`,
        whyItMatters: 'Crypto losses cannot reduce other VDA gains or salary, business, or capital-gain income.',
        howToFix: 'Confirm with your CA that only positive VDA income was taxed at 30% and that losses were not used elsewhere.',
        jsonSourcePath: itr.capitalGains.vdaLosses.path,
      })
    }
  }

  if (itr.filing.isBelated && itr.disclosures.currentYearLossCarryForward.value > 0) {
    flags.push({
      id: 'belated-loss-carry-forward',
      severity: 'CRITICAL',
      title: 'Belated return is carrying forward current-year losses',
      whatWentWrong: 'The return looks belated, but Schedule CFL still carries forward current-year losses.',
      whyItMatters: 'Capital and business losses generally cannot be carried forward unless the return is filed on or before the due date.',
      howToFix: 'Ask your CA to drop the current-year loss carry-forward if the original return missed the section 139(1) due date.',
      jsonSourcePath: itr.disclosures.currentYearLossCarryForward.path,
    })
  }

  return flags
}
