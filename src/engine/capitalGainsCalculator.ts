import type { NormalizedITR } from '../types/normalizedItr'
import type { TaxRules } from '../types/taxRules'
import { formatInr, formatPct, roundRupee } from '../utils/money'

export interface CapitalGainsTaxResult {
  slabAddOn: number
  specialIncome: number
  specialTax: number
  indianStcgTax: number
  indianLtcgTax: number
  foreignLtcgTax: number
  otherLtcgTax: number
  vdaTax: number
  ltcg112AExemption: number
  lines: Array<{
    id: string
    head: string
    section: string
    income: number
    exemption: number
    taxable: number
    rateLabel: string
    tax: number
    formula: string
    path: string
  }>
}

export function computeCapitalGainsTax(itr: NormalizedITR, rules: TaxRules): CapitalGainsTaxResult {
  const cg = rules.capitalGains
  const vdaRule = rules.specialIncomes.vdaCrypto
  const lines: CapitalGainsTaxResult['lines'] = []

  const indianStcg = Math.max(0, itr.capitalGains.indianListedStcg.value)
  const indianStcgRate = typeof cg.indianListedEquitySTCG.rate === 'number' ? cg.indianListedEquitySTCG.rate : 0
  const indianStcgTax = roundRupee(indianStcg * indianStcgRate)
  lines.push({
    id: 'cg-111a',
    head: 'STCG - Indian Listed Equity',
    section: `Section ${cg.indianListedEquitySTCG.section}`,
    income: indianStcg,
    exemption: 0,
    taxable: indianStcg,
    rateLabel: formatPct(indianStcgRate),
    tax: indianStcgTax,
    formula: `${formatInr(indianStcg)} × ${formatPct(indianStcgRate)} = ${formatInr(indianStcgTax)}`,
    path: itr.capitalGains.indianListedStcg.path,
  })

  const indianLtcg = Math.max(0, itr.capitalGains.indianListedLtcg.value)
  const exemption = Math.min(indianLtcg, cg.indianListedEquityLTCG.exemption)
  const ltcgTaxable = Math.max(0, indianLtcg - exemption)
  const ltcgRate = typeof cg.indianListedEquityLTCG.rate === 'number' ? cg.indianListedEquityLTCG.rate : 0
  const indianLtcgTax = roundRupee(ltcgTaxable * ltcgRate)
  lines.push({
    id: 'cg-112a',
    head: 'LTCG - Indian Listed Equity',
    section: `Section ${cg.indianListedEquityLTCG.section}`,
    income: indianLtcg,
    exemption,
    taxable: ltcgTaxable,
    rateLabel: formatPct(ltcgRate),
    tax: indianLtcgTax,
    formula: `Gain ${formatInr(indianLtcg)} − exemption ${formatInr(exemption)} = ${formatInr(ltcgTaxable)}; tax ${formatPct(ltcgRate)} = ${formatInr(indianLtcgTax)}`,
    path: itr.capitalGains.indianListedLtcg.path,
  })

  const foreignStcg = Math.max(0, itr.capitalGains.foreignStcg.value + Math.max(0, itr.capitalGains.otherStcgAppRate.value))
  lines.push({
    id: 'cg-foreign-stcg',
    head: 'STCG - Foreign / Other assets at slab',
    section: 'Slab rate',
    income: foreignStcg,
    exemption: 0,
    taxable: foreignStcg,
    rateLabel: 'Slab Rate',
    tax: 0,
    formula: `${formatInr(foreignStcg)} is added to slab income. Foreign equity STCG is not taxed at 20% u/s 111A.`,
    path: itr.capitalGains.otherStcgAppRate.path,
  })

  const foreignLtcg = Math.max(0, itr.capitalGains.foreignLtcg.value)
  const otherLtcg = Math.max(0, itr.capitalGains.otherLtcg112.value + itr.capitalGains.propertyLtcg.value)
  const sec112Income = foreignLtcg + otherLtcg
  const sec112Rate =
    typeof cg.foreignEquityLTCG.rate === 'number' ? cg.foreignEquityLTCG.rate : cg.immovablePropertyLTCG.rateWithoutIndexation
  const otherLtcgTax = roundRupee(sec112Income * sec112Rate)
  lines.push({
    id: 'cg-112',
    head: 'LTCG - Section 112 assets',
    section: `Section ${cg.foreignEquityLTCG.section}`,
    income: sec112Income,
    exemption: 0,
    taxable: sec112Income,
    rateLabel: formatPct(sec112Rate),
    tax: otherLtcgTax,
    formula: `${formatInr(sec112Income)} × ${formatPct(sec112Rate)} = ${formatInr(otherLtcgTax)}. The section 112A exemption does not apply.`,
    path: itr.capitalGains.otherLtcg112.path,
  })

  const vdaIncome = Math.max(0, itr.capitalGains.vdaIncome.value)
  const vdaAtSpecialRate = vdaRule.rate > 0
  const vdaTax = vdaAtSpecialRate ? roundRupee(vdaIncome * vdaRule.rate) : 0
  lines.push({
    id: 'cg-vda',
    head: 'Crypto / VDA',
    section: vdaAtSpecialRate ? `Section ${vdaRule.section}` : 'Slab rate',
    income: itr.capitalGains.vdaIncome.value,
    exemption: 0,
    taxable: vdaIncome,
    rateLabel: vdaAtSpecialRate ? formatPct(vdaRule.rate) : 'Slab Rate',
    tax: vdaTax,
    formula: vdaAtSpecialRate
      ? `Positive VDA income ${formatInr(vdaIncome)} × ${formatPct(vdaRule.rate)} = ${formatInr(vdaTax)}. Losses are ignored for set-off.`
      : `Positive VDA income ${formatInr(vdaIncome)} is added to slab income because section 115BBH does not apply for this year.`,
    path: itr.capitalGains.vdaIncome.path,
  })

  const debtMf = Math.max(0, itr.capitalGains.debtMf50AA.value)
  if (debtMf > 0) {
    lines.push({
      id: 'cg-50aa',
      head: 'Specified debt mutual funds',
      section: 'Section 50AA',
      income: debtMf,
      exemption: 0,
      taxable: debtMf,
      rateLabel: 'Slab Rate',
      tax: 0,
      formula: `${formatInr(debtMf)} is taxed at slab rates u/s 50AA.`,
      path: itr.capitalGains.debtMf50AA.path,
    })
  }

  return {
    slabAddOn: foreignStcg + debtMf + (vdaAtSpecialRate ? 0 : vdaIncome),
    specialIncome: indianStcg + indianLtcg + sec112Income + (vdaAtSpecialRate ? vdaIncome : 0),
    specialTax: indianStcgTax + indianLtcgTax + otherLtcgTax + vdaTax,
    indianStcgTax,
    indianLtcgTax,
    foreignLtcgTax: roundRupee(foreignLtcg * sec112Rate),
    otherLtcgTax,
    vdaTax,
    ltcg112AExemption: exemption,
    lines,
  }
}
