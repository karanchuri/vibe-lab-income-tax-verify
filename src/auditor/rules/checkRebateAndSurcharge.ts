import type { RegimeComparison, RedFlag, TaxComputationResult } from '../../types/auditReport'
import type { NormalizedITR } from '../../types/normalizedItr'
import type { TaxRules } from '../../types/taxRules'
import { formatInr } from '../../utils/money'

export function checkRebateAndSurcharge(
  itr: NormalizedITR,
  rules: TaxRules,
  computation: TaxComputationResult,
  comparison: RegimeComparison,
): RedFlag[] {
  const flags: RedFlag[] = []
  const tolerance = rules.metadata.roundingTolerance
  const specialTaxFiled = itr.tax.taxAtSpecialRates.value
  const rebateFiled = itr.tax.rebate87A.value

  if (rebateFiled > 0 && specialTaxFiled > 0 && itr.filing.regime === 'new') {
    const maxNormalRebate = rules.regimes.new.rebate87A.maxAmount
    if (rebateFiled > computation.slabTaxBeforeRebate + tolerance && rebateFiled <= maxNormalRebate + specialTaxFiled) {
      flags.push({
        id: 'rebate-on-special-income',
        severity: 'CRITICAL',
        title: 'Section 87A rebate may have been applied to special-rate income',
        whatWentWrong: `Filed rebate is ${formatInr(rebateFiled)} while tax on normal income is only ${formatInr(computation.slabTaxBeforeRebate)}.`,
        whyItMatters: 'Under the new regime, rebate is not allowed against tax on income chargeable at special rates such as 111A, 112A, 112, or VDA.',
        howToFix: 'Ask your CA to recompute 87A only on slab-rate tax and file a correction if rebate was given on capital gains or crypto.',
        jsonSourcePath: itr.tax.rebate87A.path,
      })
    }
  }

  if (Math.abs(computation.rebate87A - rebateFiled) > tolerance) {
    flags.push({
      id: 'rebate-mismatch',
      severity: computation.rebate87A > rebateFiled ? 'WARNING' : 'CRITICAL',
      title: computation.rebate87A > rebateFiled ? 'Section 87A rebate may have been missed' : 'Section 87A rebate looks higher than allowed',
      whatWentWrong: `Expected rebate ${formatInr(computation.rebate87A)} versus filed ${formatInr(rebateFiled)}.`,
      whyItMatters: 'A missed rebate overstates tax. An excess rebate understates tax and can trigger a demand.',
      howToFix: 'Ask your CA to recompute rebate using total income, residency, and the special-rate exclusion.',
      jsonSourcePath: itr.tax.rebate87A.path,
    })
  }

  if (computation.totalIncome > 20000000 && itr.tax.surcharge.value > 0) {
    const specialIncome = computation.specialIncome + itr.income.indianDividend.value
    if (specialIncome > 0 && computation.surcharge + tolerance < itr.tax.surcharge.value) {
      flags.push({
        id: 'surcharge-cap',
        severity: 'CRITICAL',
        title: 'Surcharge on special-rate income may exceed the 15% cap',
        whatWentWrong: `Filed surcharge ${formatInr(itr.tax.surcharge.value)} is higher than the engine surcharge ${formatInr(computation.surcharge)}.`,
        whyItMatters: 'Surcharge on sections 111A, 112A, 112 and dividend income is capped at 15% even when total income is above ₹2 crore.',
        howToFix: 'Ask your CA to split surcharge between normal income and special-rate income and apply the 15% cap.',
        jsonSourcePath: itr.tax.surcharge.path,
      })
    }
  }

  if (!comparison.filedIsCheaperOrEqual && comparison.savingsIfSwitched > rules.metadata.roundingTolerance) {
    flags.push({
      id: 'suboptimal-regime',
      severity: 'WARNING',
      title: 'The other tax regime appears cheaper',
      whatWentWrong: `Filed ${comparison.filedRegime} regime tax is higher by about ${formatInr(comparison.savingsIfSwitched)}.`,
      whyItMatters: 'The old and new regimes can produce materially different tax, especially when Chapter VI-A deductions or HRA are available.',
      howToFix: 'Ask your CA to compare both regimes with your actual deductions before the return is treated as final. Regime choice has filing-deadline constraints.',
      jsonSourcePath: 'FilingStatus.OptOutNewTaxRegime / FilingStatus.NewTaxRegime',
    })
  }

  return flags
}
