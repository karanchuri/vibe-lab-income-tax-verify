const SENSITIVE_KEY = /(pan|aadhaar|aadhar|account|acct|iban|ifsc|mobile|email|phone)/i

export function maskPan(pan: string): string {
  const value = pan.trim().toUpperCase()
  if (value.length < 6) return '**********'
  return `${value.slice(0, 2)}******${value.slice(-2)}`
}

export function maskSensitiveValue(key: string, value: unknown): unknown {
  if (typeof value !== 'string' && typeof value !== 'number') return value
  const text = String(value)
  if (!SENSITIVE_KEY.test(key)) return value
  if (/pan/i.test(key)) return maskPan(text)
  if (text.length <= 4) return '****'
  return `${'*'.repeat(Math.max(4, text.length - 4))}${text.slice(-4)}`
}

export function maskJson(value: unknown, key = ''): unknown {
  if (Array.isArray(value)) return value.map((item) => maskJson(item, key))
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([childKey, child]) => [
        childKey,
        maskJson(child, childKey),
      ]),
    )
  }
  return maskSensitiveValue(key, value)
}
