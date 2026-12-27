import type { AgeBand } from '../types/taxRules'

export function ageOnDate(dob: string | undefined, onDate: string): number | undefined {
  if (!dob) return undefined
  const birth = new Date(dob)
  const asOf = new Date(onDate)
  if (Number.isNaN(birth.getTime()) || Number.isNaN(asOf.getTime())) return undefined
  let age = asOf.getFullYear() - birth.getFullYear()
  const monthDelta = asOf.getMonth() - birth.getMonth()
  if (monthDelta < 0 || (monthDelta === 0 && asOf.getDate() < birth.getDate())) age -= 1
  return age
}

export function resolveAgeBand(dob: string | undefined, fyEndDate: string): AgeBand {
  const age = ageOnDate(dob, fyEndDate)
  if (age == null) return 'below60'
  if (age >= 80) return 'superSenior'
  if (age >= 60) return 'senior'
  return 'below60'
}
