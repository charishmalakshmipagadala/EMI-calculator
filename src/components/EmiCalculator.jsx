import { useMemo, useState } from 'react'
import { calculateEmi, isAllowedInput, rangeHint, toMonths, validate } from '../lib/emi.js'

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
})

const DEFAULTS = { amount: '500000', rate: '8.5', tenure: '5', tenureUnit: 'years' }
const FIELD_ORDER = ['amount', 'rate', 'tenure']

export default function EmiCalculator() {
  const [form, setForm] = useState(DEFAULTS)
  // Errors appear only after the first Calculate click, then update live as fields are fixed.
  const [submitted, setSubmitted] = useState(false)
  // Snapshot of the last successful calculation: { principal, emi, totalInterest, totalPayment }.
  const [result, setResult] = useState(null)

  const { errors, values } = useMemo(() => validate(form), [form])

  const update = (field) => (e) => {
    const value = e.target.value
    // Ignore keystrokes that can never form a valid number (letters, "-", a second ".").
    // Months must be whole, so "." is blocked there too.
    if (field !== 'tenureUnit') {
      const integer = field === 'tenure' && form.tenureUnit === 'months'
      if (!isAllowedInput(value, { integer })) return
    }
    setForm((f) => ({ ...f, [field]: value }))
    // Inputs changed, so the old result no longer matches them.
    setResult(null)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setSubmitted(true)
    const firstInvalid = FIELD_ORDER.find((field) => errors[field])
    if (firstInvalid) {
      setResult(null)
      document.getElementById(firstInvalid)?.focus()
      return
    }
    const months = toMonths(values.tenure, form.tenureUnit)
    setResult({ principal: values.amount, ...calculateEmi(values.amount, values.rate, months) })
  }

  const showError = (field) => submitted && errors[field]

  const principalShare = result ? (result.principal / result.totalPayment) * 100 : 0

  return (
    <section className="calc" aria-labelledby="calc-title">
      <h1 id="calc-title">Loan EMI Calculator</h1>

      <form className="calc-form" onSubmit={handleSubmit} noValidate>
        <Field
          id="amount"
          label="Loan amount (₹)"
          value={form.amount}
          onChange={update('amount')}
          error={showError('amount')}
          hint={rangeHint('amount')}
          inputMode="decimal"
          placeholder="e.g. 500000"
        />
        <Field
          id="rate"
          label="Interest rate (% per year)"
          value={form.rate}
          onChange={update('rate')}
          error={showError('rate')}
          hint={rangeHint('rate')}
          inputMode="decimal"
          placeholder="e.g. 8.5"
        />
        <Field
          id="tenure"
          label="Loan tenure"
          value={form.tenure}
          onChange={update('tenure')}
          error={showError('tenure')}
          hint={rangeHint('tenure', form.tenureUnit)}
          inputMode={form.tenureUnit === 'months' ? 'numeric' : 'decimal'}
          placeholder={form.tenureUnit === 'years' ? 'e.g. 5' : 'e.g. 60'}
          addon={
            <select
              aria-label="Tenure unit"
              value={form.tenureUnit}
              onChange={update('tenureUnit')}
            >
              <option value="years">Years</option>
              <option value="months">Months</option>
            </select>
          }
        />
        <button type="submit" className="calc-button">
          Calculate EMI
        </button>
      </form>

      <div className="calc-result" aria-live="polite">
        {result ? (
          <>
            <div className="emi">
              <span className="label">Monthly EMI</span>
              <span className="value">{inr.format(result.emi)}</span>
            </div>
            <dl className="breakdown">
              <div>
                <dt>Principal</dt>
                <dd>{inr.format(result.principal)}</dd>
              </div>
              <div>
                <dt>Total interest</dt>
                <dd>{inr.format(result.totalInterest)}</dd>
              </div>
              <div>
                <dt>Total payment</dt>
                <dd>{inr.format(result.totalPayment)}</dd>
              </div>
            </dl>
            <div
              className="bar"
              role="img"
              aria-label={`Principal is ${principalShare.toFixed(1)}% of total payment`}
            >
              <span className="bar-principal" style={{ width: `${principalShare}%` }} />
            </div>
            <div className="legend">
              <span><i className="dot principal" /> Principal {principalShare.toFixed(1)}%</span>
              <span><i className="dot interest" /> Interest {(100 - principalShare).toFixed(1)}%</span>
            </div>
          </>
        ) : (
          <p className="placeholder">
            Enter your loan details and press <strong>Calculate EMI</strong>.
          </p>
        )}
      </div>
    </section>
  )
}

function Field({ id, label, error, hint, addon, ...inputProps }) {
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="input-row">
        <input
          id={id}
          name={id}
          type="text"
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : hintId}
          {...inputProps}
        />
        {addon}
      </div>
      {error ? (
        <p id={errorId} className="error" role="alert">
          {error}
        </p>
      ) : (
        <p id={hintId} className="hint">
          {hint}
        </p>
      )}
    </div>
  )
}
