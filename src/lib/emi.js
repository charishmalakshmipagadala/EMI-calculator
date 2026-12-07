// Pure EMI logic — no React, so it is easy to unit test.

export const LIMITS = {
  amount: { min: 1000, max: 100_000_000 },
  rate: { min: 0, max: 50 }, // annual %, 0 allowed (interest-free loan)
  tenure: { min: 1, max: 360 }, // months (30 years)
}

/**
 * Monthly EMI using the standard reducing-balance formula:
 *   EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
 * where r = annual rate / 12 / 100 and n = tenure in months.
 * For a 0% rate this reduces to P / n.
 */
export function calculateEmi(principal, annualRate, months) {
  const r = annualRate / 12 / 100
  const emi =
    r === 0
      ? principal / months
      : (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1)

  const totalPayment = emi * months
  return {
    emi,
    totalPayment,
    totalInterest: totalPayment - principal,
  }
}

/** Converts tenure to months; unit is 'months' or 'years'. */
export function toMonths(tenure, unit) {
  return unit === 'years' ? tenure * 12 : tenure
}

/**
 * Whether a partially typed value is allowed in the input at all.
 * Used to block keystrokes like letters, signs or a second decimal point.
 */
export function isAllowedInput(raw, { integer = false, maxLength = 12 } = {}) {
  if (raw.length > maxLength) return false
  return integer ? /^\d*$/.test(raw) : /^\d*\.?\d*$/.test(raw)
}

/** Human-readable allowed range for each field, shown as a hint under the input. */
export function rangeHint(field, tenureUnit) {
  const fmt = (n) => n.toLocaleString('en-IN')
  if (field === 'amount') return `₹${fmt(LIMITS.amount.min)} – ₹${fmt(LIMITS.amount.max)}`
  if (field === 'rate') return `${LIMITS.rate.min}% – ${LIMITS.rate.max}%, up to 2 decimals`
  return tenureUnit === 'years'
    ? `0.5 – ${LIMITS.tenure.max / 12} years`
    : `${LIMITS.tenure.min} – ${LIMITS.tenure.max} months`
}

/**
 * Validates raw string inputs from the form.
 * Returns { errors, values } — errors is keyed by field, values holds parsed numbers
 * (only meaningful when errors is empty).
 */
export function validate({ amount, rate, tenure, tenureUnit }) {
  const errors = {}
  const values = {}

  const check = (field, raw, label, { min, max }, { integer = false, maxDecimals = 2 } = {}) => {
    const trimmed = String(raw).trim()
    if (trimmed === '') {
      errors[field] = `${label} is required`
      return
    }
    // Accepts "12", "12.5", "12." and ".5"; rejects things Number() would happily
    // accept, like "1e5" or "0x10", as well as signs and commas.
    if (!/^(\d+\.?\d*|\.\d+)$/.test(trimmed)) {
      errors[field] = `${label} must be a positive number`
      return
    }
    const n = Number(trimmed)
    const decimals = (trimmed.split('.')[1] ?? '').length
    if (integer && !Number.isInteger(n)) {
      errors[field] = `${label} must be a whole number`
    } else if (decimals > maxDecimals) {
      errors[field] = `${label} can have at most ${maxDecimals} decimal places`
    } else if (n < min || n > max) {
      errors[field] = `${label} must be between ${min.toLocaleString('en-IN')} and ${max.toLocaleString('en-IN')}`
    } else {
      values[field] = n
    }
  }

  check('amount', amount, 'Loan amount', LIMITS.amount)
  check('rate', rate, 'Interest rate', LIMITS.rate)

  if (tenureUnit === 'years') {
    check('tenure', tenure, 'Tenure', { min: 0.5, max: LIMITS.tenure.max / 12 })
    // EMIs are paid monthly, so e.g. 1.3 years (15.6 months) is rejected.
    if (values.tenure !== undefined) {
      const months = values.tenure * 12
      if (Math.abs(months - Math.round(months)) > 1e-9) {
        errors.tenure = 'Tenure in years must be a whole number of months (e.g. 1.5, 2.25)'
        delete values.tenure
      }
    }
  } else {
    check('tenure', tenure, 'Tenure', LIMITS.tenure, { integer: true })
  }

  return { errors, values }
}
