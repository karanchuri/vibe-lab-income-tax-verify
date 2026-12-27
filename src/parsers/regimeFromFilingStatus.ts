import { firstDefined, firstString } from './safeGet'
import type { TaxRegimeId } from '../types/taxRules'

export interface DetectedRegime {
  regime: TaxRegimeId
  flag: string
  path: string
}

function yearStart(assessmentYear: string): number {
  const start = Number(assessmentYear.slice(0, 4))
  return Number.isFinite(start) ? start : 2026
}

function defaultRegime(assessmentYear: string): TaxRegimeId {
  return yearStart(assessmentYear) >= 2024 ? 'new' : 'old'
}

function prefixed(prefixes: string[], field: string): string[] {
  return prefixes.map((prefix) => (prefix ? `${prefix}.${field}` : field))
}

export function regimeFromFilingStatus(
  root: unknown,
  assessmentYear: string,
  prefixes: string[],
): DetectedRegime {
  const optOut = firstString(root, prefixed(prefixes, 'OptOutNewTaxRegime'))
  if (optOut.found) {
    const flag = optOut.value.toUpperCase()
    return {
      regime: flag === 'Y' ? 'old' : 'new',
      flag: optOut.value,
      path: optOut.path,
    }
  }

  const newTaxRegime = firstString(root, prefixed(prefixes, 'NewTaxRegime'))
  if (newTaxRegime.found) {
    const flag = newTaxRegime.value.toUpperCase()
    return {
      regime: flag === 'Y' ? 'new' : 'old',
      flag: newTaxRegime.value,
      path: newTaxRegime.path,
    }
  }

  const optedOut = firstString(root, prefixed(prefixes, 'OptedOutNewTaxRegime'))
  if (optedOut.found && optedOut.value.toUpperCase() === 'Y') {
    return { regime: 'old', flag: optedOut.value, path: optedOut.path }
  }

  const opting = firstDefined(root, prefixed(prefixes, 'OptingNewTaxRegime'))
  if (opting.found) {
    const code = Number(opting.value)
    if (code === 1 || code === 3) {
      return { regime: 'new', flag: String(opting.value), path: opting.path }
    }
    if (code === 2 || code === 4 || code === 5) {
      return { regime: 'old', flag: String(opting.value), path: opting.path }
    }
  }

  const regime = defaultRegime(assessmentYear)
  return {
    regime,
    flag: 'N',
    path: prefixed(prefixes, yearStart(assessmentYear) >= 2024 ? 'OptOutNewTaxRegime' : 'NewTaxRegime')[0],
  }
}
