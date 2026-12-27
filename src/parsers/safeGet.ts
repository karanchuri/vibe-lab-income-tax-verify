import { asNumber } from '../utils/money'

export interface PathHit<T> {
  value: T
  path: string
  found: boolean
}

function readSegment(current: unknown, segment: string): unknown {
  if (current == null) return undefined
  if (segment.endsWith(']')) {
    const match = segment.match(/^(.*)\[(\d+)\]$/)
    if (!match) return undefined
    const [, key, indexText] = match
    const collection = key ? (current as Record<string, unknown>)[key] : current
    if (!Array.isArray(collection)) return undefined
    return collection[Number(indexText)]
  }
  if (typeof current !== 'object') return undefined
  return (current as Record<string, unknown>)[segment]
}

export function getAtPath(source: unknown, path: string): unknown {
  if (!path) return source
  return path.split('.').reduce<unknown>((current, segment) => readSegment(current, segment), source)
}

export function firstDefined(source: unknown, paths: string[]): PathHit<unknown> {
  for (const path of paths) {
    const value = getAtPath(source, path)
    if (value !== undefined && value !== null && value !== '') {
      return { value, path, found: true }
    }
  }
  return { value: undefined, path: paths[0] ?? '', found: false }
}

export function firstNumber(source: unknown, paths: string[]): PathHit<number> {
  const hit = firstDefined(source, paths)
  return {
    value: hit.found ? asNumber(hit.value) : 0,
    path: hit.path,
    found: hit.found,
  }
}

export function firstString(source: unknown, paths: string[]): PathHit<string> {
  const hit = firstDefined(source, paths)
  return {
    value: hit.found ? String(hit.value) : '',
    path: hit.path,
    found: hit.found,
  }
}

export function asArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value
  if (value == null) return []
  return [value]
}

export function sumAtPaths(source: unknown, paths: string[]): PathHit<number> {
  let total = 0
  let foundPath = paths[0] ?? ''
  let found = false
  for (const path of paths) {
    const value = getAtPath(source, path)
    if (value !== undefined && value !== null && value !== '') {
      total += asNumber(value)
      foundPath = path
      found = true
    }
  }
  return { value: total, path: foundPath, found }
}

export function isNonEmptyObject(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  if (Array.isArray(value)) return value.length > 0
  return Object.values(value as Record<string, unknown>).some((entry) => {
    if (entry == null || entry === '' || entry === 0) return false
    if (Array.isArray(entry)) return entry.length > 0
    if (typeof entry === 'object') return isNonEmptyObject(entry)
    return true
  })
}
