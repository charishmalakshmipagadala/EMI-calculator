import { useMemo, useState } from 'react'
import { calculateEmi, toMonths, validate } from '../lib/emi.js'

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
})

const DEFAULTS = { amount: '500000', rate: '8.5', tenure: '5', tenureUnit: 'years' }

export default function EmiCalculator() {
  const [form, setForm] = useState(DEFAULTS)
  // Only show a field's error once the user has interacted with it.
  const [touched, setTouched] = useState({})

  const { errors, values } = useMemo(() => validate(form), [form])
  const isValid = Object.keys(errors).length === 0

  const result = useMemo(() => {
    if (!isValid) return null
    return calculateEmi(values.amount, values.rate, toMonths(values.tenure, form.tenureUnit))
  }, [isValid, values, form.tenureUnit])

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    setTouched((t) => ({ ...t, [field]: true }))
  }

  const showError = (field) => touched[field] && errors[field]

  const principalShare = result ? (values.amount / result.totalPayment) * 100 : 0

  return (
    <section className="calc" aria-labelledby="calc-title">
      <h1 id="calc-title">Loan EMI Calculator</h1>

      <form className="calc-form" onSubmit={(e) => e.preventDefault()} noValidate>
        <Field
          id="amount"
          label="Loan amount (₹)"
          value={form.amount}
          onChange={update('amount')}
          error={showError('amount')}
          inputMode="decimal"
          placeholder="e.g. 500000"
        />
        <Field
          id="rate"
          label="Interest rate (% per year)"
          value={form.rate}
          onChange={update('rate')}
          error={showError('rate')}
          inputMode="decimal"
          placeholder="e.g. 8.5"
        />
        <Field
          id="tenure"
          label="Loan tenure"
          value={form.tenure}
          onChange={update('tenure')}
          error={showError('tenure')}
          inputMode="decimal"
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
                <dd>{inr.format(values.amount)}</dd>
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
          <p className="placeholder">Enter valid loan details to see your EMI.</p>
        )}
      </div>
    </section>
  )
}

function Field({ id, label, error, addon, ...inputProps }) {
  const errorId = `${id}-error`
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
          aria-describedby={error ? errorId : undefined}
          {...inputProps}
        />
        {addon}
      </div>
      {error && (
        <p id={errorId} className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
