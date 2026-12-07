export const LIMITS = {
  amount: { min: 1000, max: 100_000_000 },
  rate: { min: 0, max: 50 },
  tenure: { min: 1, max: 360 },
}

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

export function toMonths(tenure, unit) {
  return unit === 'years' ? tenure * 12 : tenure
}

export function isAllowedInput(raw, { integer = false, maxLength = 12 } = {}) {
  if (raw.length > maxLength) return false
  return integer ? /^\d*$/.test(raw) : /^\d*\.?\d*$/.test(raw)
}

export function rangeHint(field, tenureUnit) {
  const fmt = (n) => n.toLocaleString('en-IN')
  if (field === 'amount') return `₹${fmt(LIMITS.amount.min)} – ₹${fmt(LIMITS.amount.max)}`
  if (field === 'rate') return `${LIMITS.rate.min}% – ${LIMITS.rate.max}%, up to 2 decimals`
  return tenureUnit === 'years'
    ? `0.5 – ${LIMITS.tenure.max / 12} years`
    : `${LIMITS.tenure.min} – ${LIMITS.tenure.max} months`
}

export function validate({ amount, rate, tenure, tenureUnit }) {
  const errors = {}
  const values = {}

  const check = (field, raw, label, { min, max }, { integer = false, maxDecimals = 2 } = {}) => {
    const trimmed = String(raw).trim()
    if (trimmed === '') {
      errors[field] = `${label} is required`
      return
    }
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
