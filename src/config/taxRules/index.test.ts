import { describe, expect, it } from 'vitest'
import { listTaxRules, resolveTaxRulesId } from './index'

describe('tax rule catalog', () => {
  it('lists assessment years from 2022 onward', () => {
    expect(listTaxRules().map((rules) => rules.metadata.id)).toEqual([
      'ay_2022_23',
      'ay_2023_24',
      'ay_2024_25',
      'ay_2025_26',
      'ay_2026_27',
      'ty_2026_27',
    ])
  })

  it('resolves CBDT four-digit and dashed assessment years', () => {
    expect(resolveTaxRulesId('2022')).toBe('ay_2022_23')
    expect(resolveTaxRulesId('2022-23')).toBe('ay_2022_23')
    expect(resolveTaxRulesId('2023')).toBe('ay_2023_24')
    expect(resolveTaxRulesId('2024-25')).toBe('ay_2024_25')
    expect(resolveTaxRulesId('2025')).toBe('ay_2025_26')
    expect(resolveTaxRulesId('2026-27')).toBe('ay_2026_27')
    expect(resolveTaxRulesId('2027')).toBe('ty_2026_27')
    expect(resolveTaxRulesId('AY 2024-25')).toBe('ay_2024_25')
    expect(resolveTaxRulesId('2026-27-TY')).toBe('ty_2026_27')
  })
})
