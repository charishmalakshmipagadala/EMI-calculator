import { describe, it, expect } from 'vitest'
import { calculateEmi, validate, toMonths, isAllowedInput } from './emi.js'

describe('calculateEmi', () => {
  it('matches a known bank example (10L @ 10% for 20 years)', () => {
    const { emi, totalInterest } = calculateEmi(1_000_000, 10, 240)
    expect(emi).toBeCloseTo(9650.22, 2)
    expect(totalInterest).toBeCloseTo(1_316_051.95, 1)
  })

  it('handles a 0% interest rate', () => {
    const { emi, totalInterest } = calculateEmi(120_000, 0, 12)
    expect(emi).toBe(10_000)
    expect(totalInterest).toBe(0)
  })

  it('total payment = emi * months', () => {
    const r = calculateEmi(500_000, 8.5, 60)
    expect(r.totalPayment).toBeCloseTo(r.emi * 60, 6)
  })
})

describe('validate', () => {
  const ok = { amount: '500000', rate: '8.5', tenure: '5', tenureUnit: 'years' }

  it('accepts valid input', () => {
    const { errors, values } = validate(ok)
    expect(errors).toEqual({})
    expect(values).toEqual({ amount: 500000, rate: 8.5, tenure: 5 })
  })

  it('requires every field', () => {
    const { errors } = validate({ amount: '', rate: ' ', tenure: '', tenureUnit: 'months' })
    expect(Object.keys(errors).sort()).toEqual(['amount', 'rate', 'tenure'])
  })

  it.each(['-5', 'abc', '1e5', '0x10', '12,000'])('rejects non-numeric amount %s', (amount) => {
    expect(validate({ ...ok, amount }).errors.amount).toMatch(/positive number/)
  })

  it('enforces ranges', () => {
    expect(validate({ ...ok, amount: '10' }).errors.amount).toMatch(/between/)
    expect(validate({ ...ok, rate: '60' }).errors.rate).toMatch(/between/)
    expect(validate({ ...ok, tenure: '31' }).errors.tenure).toMatch(/between/)
  })

  it('requires whole months', () => {
    expect(validate({ ...ok, tenure: '12.5', tenureUnit: 'months' }).errors.tenure).toMatch(/whole/)
    expect(validate({ ...ok, tenure: '1.3', tenureUnit: 'years' }).errors.tenure).toMatch(/whole number of months/)
    expect(validate({ ...ok, tenure: '1.5', tenureUnit: 'years' }).errors).toEqual({})
  })
})

describe('toMonths', () => {
  it('converts years', () => {
    expect(toMonths(2, 'years')).toBe(24)
    expect(toMonths(7, 'months')).toBe(7)
  })
})

describe('decimal places', () => {
  const ok = { amount: '500000', rate: '8.5', tenure: '5', tenureUnit: 'years' }
  it('allows up to 2 decimals', () => {
    expect(validate({ ...ok, rate: '8.25', amount: '500000.50' }).errors).toEqual({})
  })
  it('accepts a leading or trailing decimal point', () => {
    expect(validate({ ...ok, rate: '.5' }).values.rate).toBe(0.5)
    expect(validate({ ...ok, amount: '5000.' }).values.amount).toBe(5000)
  })
  it('rejects more than 2 decimals', () => {
    expect(validate({ ...ok, rate: '8.125' }).errors.rate).toMatch(/2 decimal places/)
    expect(validate({ ...ok, amount: '1000.001' }).errors.amount).toMatch(/2 decimal places/)
  })
})

describe('isAllowedInput', () => {
  it.each(['', '12', '12.', '12.5', '.5'])('allows %s while typing', (v) => {
    expect(isAllowedInput(v)).toBe(true)
  })
  it.each(['-1', 'abc', '1e5', '1.2.3', '1,000', ' 1'])('blocks %s', (v) => {
    expect(isAllowedInput(v)).toBe(false)
  })
  it('blocks decimals for integer fields', () => {
    expect(isAllowedInput('12', { integer: true })).toBe(true)
    expect(isAllowedInput('12.', { integer: true })).toBe(false)
  })
  it('blocks values that are too long', () => {
    expect(isAllowedInput('1234567890123')).toBe(false)
  })
})
