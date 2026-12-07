# Loan EMI Calculator

A small React component that calculates the monthly EMI (Equated Monthly Instalment) for a loan, along with total interest and total payment. Built with Vite and React.

## Screenshots

| Result | Validation errors |
| --- | --- |
| <img src="docs/screenshot.png" alt="Calculator showing a monthly EMI of ₹10,258.27 for ₹5,00,000 at 8.5% over 5 years" width="380"> | <img src="docs/screenshot-validation.png" alt="Calculator showing error messages for an empty amount, a 60% rate and a 1.3-year tenure" width="380"> |

## Features

- Inputs for **loan amount**, **annual interest rate** and **tenure** (in years or months)
- A **Calculate EMI** button (or press Enter) shows the monthly EMI, total interest, total payment, and a principal-vs-interest bar
- **Input validation** with inline, accessible error messages:
  - every field is required and must be a plain positive number (`1e5`, `0x10`, `12,000` and negatives are rejected)
  - loan amount: ₹1,000 – ₹10,00,00,000
  - interest rate: 0 – 50% per year (0% is allowed and handled as an interest-free loan)
  - tenure: 1 – 360 months, or 0.5 – 30 years; the tenure must work out to a whole number of months
  - amount, rate and tenure in years allow at most 2 decimal places
  - keystrokes that can never form a valid number (letters, `-`, a second `.`, or `.` when the tenure is in months) are blocked as you type, and inputs are capped at 12 characters
  - each field shows its allowed range below it
  - when you press Calculate with errors, focus moves to the first invalid field
- Errors appear when you press Calculate, then update as you fix each field; editing an input clears the old result so it never shows figures for different inputs
- Works in light and dark mode, and on mobile screens

## Formula

```
EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)

P = principal
r = annual rate / 12 / 100   (monthly rate)
n = tenure in months
```

When `r = 0`, the EMI is simply `P / n`.
Total payment = `EMI × n`, and total interest = `total payment − P`.

Example: ₹10,00,000 at 10% for 20 years gives an EMI of **₹9,650.22** and total interest of **₹13,16,051.95**.

## Getting started

Requires Node.js 18 or later.

```bash
npm install
npm run dev      # start the dev server at http://localhost:5173
npm test         # run unit tests (Vitest)
npm run build    # production build in dist/
```

## Project structure

```
src/
  lib/emi.js                      # pure calculation + validation logic (no React)
  lib/emi.test.js                 # unit tests for the logic
  components/EmiCalculator.jsx    # the calculator component
  App.jsx, main.jsx, index.css    # app shell and styles
docs/
  screenshot.png                  # UI with a calculated result
  screenshot-validation.png       # UI showing validation errors
```

The calculation and validation live in a plain JavaScript module, separate from the UI, so they can be unit tested on their own and reused elsewhere. The component can be dropped into any React app with `import EmiCalculator from './components/EmiCalculator.jsx'`.
