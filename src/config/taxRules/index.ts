import type { TaxRules, TaxRulesId } from '../../types/taxRules'

const modules = import.meta.glob<TaxRules>('./*.json', {
  eager: true,
  import: 'default',
})

function isTaxRules(value: unknown): value is TaxRules {
  if (!value || typeof value !== 'object') return false
  const metadata = (value as TaxRules).metadata
  return Boolean(metadata?.id && metadata.label && metadata.assessmentYear)
}

function loadCatalog(): Record<TaxRulesId, TaxRules> {
  const catalog: Record<TaxRulesId, TaxRules> = {}
  for (const [path, rules] of Object.entries(modules)) {
    if (!isTaxRules(rules)) {
      throw new Error(`Tax rules file ${path} is missing metadata.id, metadata.label, or metadata.assessmentYear.`)
    }
    if (catalog[rules.metadata.id]) {
      throw new Error(`Duplicate tax rules id "${rules.metadata.id}" in ${path}.`)
    }
    catalog[rules.metadata.id] = rules
  }
  if (Object.keys(catalog).length === 0) {
    throw new Error('No tax rules JSON files were found in src/config/taxRules/.')
  }
  return catalog
}

function sortKey(rules: TaxRules): string {
  const year = rules.metadata.assessmentYear || rules.metadata.taxYear || rules.metadata.id
  const kind = rules.metadata.id.startsWith('ty_') ? '1' : '0'
  return `${year}-${kind}-${rules.metadata.id}`
}

function pickDefaultId(catalog: Record<TaxRulesId, TaxRules>): TaxRulesId {
  if (catalog.ay_2026_27) return 'ay_2026_27'
  const assessmentYears = Object.values(catalog)
    .filter((rules) => rules.metadata.id.startsWith('ay_'))
    .sort((left, right) => sortKey(left).localeCompare(sortKey(right)))
  return assessmentYears.at(-1)?.metadata.id ?? Object.keys(catalog)[0]
}

function preferAssessmentYear(matches: TaxRules[]): TaxRules {
  return matches.find((rules) => rules.metadata.id.startsWith('ay_')) ?? matches[0]
}

export const TAX_RULES_CATALOG: Record<TaxRulesId, TaxRules> = loadCatalog()

export const DEFAULT_TAX_RULES_ID: TaxRulesId = pickDefaultId(TAX_RULES_CATALOG)

export function listTaxRules(): TaxRules[] {
  return Object.values(TAX_RULES_CATALOG).sort((left, right) => sortKey(left).localeCompare(sortKey(right)))
}

export function getTaxRules(id: TaxRulesId = DEFAULT_TAX_RULES_ID): TaxRules {
  return TAX_RULES_CATALOG[id] ?? TAX_RULES_CATALOG[DEFAULT_TAX_RULES_ID]
}

function compactYear(assessmentYear: string | undefined): string {
  return (assessmentYear ?? '').replace(/\s/g, '').replace(/^AY/i, '')
}

export function resolveTaxRulesId(assessmentYear: string | undefined): TaxRulesId {
  const compact = compactYear(assessmentYear)
  const lower = compact.toLowerCase()
  const rules = listTaxRules()

  const byId = rules.find((item) => item.metadata.id === compact || item.metadata.id === lower)
  if (byId) return byId.metadata.id

  const wantsTaxYear = lower.includes('taxyear') || lower.includes('ty') || compact.toUpperCase().endsWith('-TY')
  if (wantsTaxYear) {
    const taxYearMatch = rules.find((item) => {
      const taxYear = item.metadata.taxYear
      return Boolean(taxYear && (compact.includes(taxYear) || compactYear(taxYear) === compact.replace(/-TY$/i, '')))
    })
    if (taxYearMatch) return taxYearMatch.metadata.id
  }

  const dashed = rules.filter((item) => item.metadata.assessmentYear === compact)
  if (dashed.length) return preferAssessmentYear(dashed).metadata.id

  const fourDigit = compact.match(/^(\d{4})$/)?.[1]
  if (fourDigit) {
    const yearMatches = rules.filter((item) => item.metadata.assessmentYear.startsWith(`${fourDigit}-`))
    if (yearMatches.length) return preferAssessmentYear(yearMatches).metadata.id
  }

  return DEFAULT_TAX_RULES_ID
}

export function cloneTaxRules(rules: TaxRules): TaxRules {
  return structuredClone(rules)
}
