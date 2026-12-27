import type { NormalizedITR } from '../types/normalizedItr'
import { formatInr, roundRupee } from '../utils/money'

export interface FtcResult {
  averageRate: number
  indianTaxOnForeignIncome: number
  allowableCredit: number
  explanation: string
}

export function computeForeignTaxCredit(params: {
  itr: NormalizedITR
  totalIncome: number
  taxBeforeRelief: number
}): FtcResult {
  const foreignIncome = Math.max(0, params.itr.foreign.fsiIncome.value || params.itr.income.foreignDividend.value)
  const foreignTaxPaid = Math.max(0, params.itr.foreign.fsiTaxPaid.value || params.itr.foreign.trTaxPaid.value)
  const averageRate = params.totalIncome > 0 ? params.taxBeforeRelief / params.totalIncome : 0
  const indianTaxOnForeignIncome = roundRupee(foreignIncome * averageRate)
  const allowableCredit = Math.min(foreignTaxPaid, indianTaxOnForeignIncome)

  return {
    averageRate,
    indianTaxOnForeignIncome,
    allowableCredit,
    explanation: `FTC cap = min(foreign tax ${formatInr(foreignTaxPaid)}, Indian tax on foreign income ${formatInr(foreignIncome)} at average rate ${(averageRate * 100).toFixed(2)}% = ${formatInr(indianTaxOnForeignIncome)}) = ${formatInr(allowableCredit)}.`,
  }
}
