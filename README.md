# Loan EMI Calculator (React + Web Component)

**Live Demo:** [https://emi-calc-beta.vercel.app/](https://emi-calc-beta.vercel.app/)

A reusable **Loan EMI Calculator** built with **React 19, TypeScript, and Vite**, exposed both as a React component (`<LoanEmiCalculator />`) and as a framework-agnostic **Shadow DOM Web Component** (`<loan-emi-calculator>`).

Built for the **Credit Samadhaan — Stage 2 QA Engineer** task with an emphasis on boundary validation, deterministic financial rounding, accessibility, and automated test coverage.

---

## Features

- **Inputs:** Loan amount (`₹`), annual interest rate (`% p.a.`), and tenure with a **Years / Months** toggle.
- **Real-time inline validation:** Clear, accessible error states (`aria-invalid`, `aria-describedby`, `role="alert"`) for empty, non-numeric, negative, out-of-range, and excessive-decimal inputs.
- **Outputs:** Monthly EMI, Total Interest Payable, Total Payment, and a visual Principal vs. Interest proportion bar formatted in INR (`en-IN`).
- **Quick presets & Reset:** One-click Personal, Car, and Home loan presets plus Reset to defaults.
- **Portable Web Component:** Mountable in any HTML page via `<loan-emi-calculator>` with Shadow DOM style isolation and an `emi-change` `CustomEvent`.

---

## Quick Start

```bash
npm install
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server |
| `npm run build` | Type-check (`tsc --noEmit`) and build production bundle |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across all TypeScript/React files |
| `npm run typecheck` | Run TypeScript strict type-checking |
| `npm test` | Run Vitest unit, component, and Web Component tests |
| `npm run test:coverage` | Run tests with V8 coverage report and thresholds |

---

## EMI Formula & Precision Rules

Standard reducing-balance EMI formula:

$$\text{EMI} = \frac{P \cdot r \cdot (1 + r)^n}{(1 + r)^n - 1}$$

where:
- $P$ = principal loan amount
- $r = \frac{\text{annual interest rate}}{12 \times 100}$ (monthly interest rate)
- $n$ = tenure in months (`years * 12` when unit is `years`)

### Edge Cases & Invariants
- **`0%` interest rate (No-cost EMI):** Handled explicitly as $\text{EMI} = P / n$, $\text{Total Interest} = 0$, $\text{Total Payment} = P$ to prevent `0 / 0 = NaN`.
- **Deterministic rounding:** Uses `Math.round((value + Number.EPSILON) * 100) / 100` to avoid binary floating-point drift (e.g., `1.005` → `1.01`).
- **Totals consistency:** `totalInterest` is derived from `Math.max(0, totalPayment - principal)` so `principal + totalInterest === totalPayment` always holds.

---

## Validation Rules & QA Test Matrix

| Field | Valid Range | Rejected Edge Cases |
| --- | --- | --- |
| **Loan Amount** | `₹1,000` – `₹100,00,00,000` (max 2 decimals) | Empty/whitespace, negative, `0`, `< 1000`, `> 1e9`, `> 2` decimals, non-numeric (`abc`, `1e5`) |
| **Interest Rate** | `0%` – `50%` (max 2 decimals) | Empty/whitespace, negative, `> 50%`, `> 2` decimals, non-numeric |
| **Tenure** | `1–30` years or `1–360` months (whole numbers) | Empty/whitespace, negative, `0`, decimals (`2.5`), `> 30` years / `> 360` months, non-numeric |

When any input is invalid, outputs display `—` (never `NaN`, `Infinity`, or stale values) and `onCalculate` / `emi-change` emits `null`.

---

## Usage

### As a React Component

```tsx
import { LoanEmiCalculator } from './components/LoanEmiCalculator';

<LoanEmiCalculator
  defaultAmount="500000"
  defaultInterestRate="10.5"
  defaultTenure="5"
  defaultTenureUnit="years"
  onCalculate={(result) => console.log(result)}
/>;
```

### As a Web Component (`<loan-emi-calculator>`)

```html
<loan-emi-calculator
  default-amount="500000"
  default-interest-rate="10.5"
  default-tenure="5"
  default-tenure-unit="years"
></loan-emi-calculator>

<script type="module">
  const el = document.querySelector('loan-emi-calculator');
  el.addEventListener('emi-change', (e) => console.log(e.detail));
</script>
```

---

## Project Structure & Design Decisions

```text
src/
├── lib/
│   ├── emi.ts              # Pure EMI calculation & INR formatting (zero UI coupling)
│   ├── emi.test.ts         # Unit tests for formula, 0% rate, rounding & invariants
│   ├── validation.ts       # Strict boundary parsing & field validation rules
│   └── validation.test.ts  # Boundary & negative test cases
├── components/
│   ├── LoanEmiCalculator.tsx
│   ├── LoanEmiCalculator.css
│   └── LoanEmiCalculator.test.tsx
├── web-component.tsx       # Shadow DOM custom element <loan-emi-calculator>
└── web-component.test.tsx  # Shadow DOM mount, attribute update & CustomEvent tests
.github/workflows/ci.yml    # GitHub Actions: lint -> typecheck -> test:coverage -> build
```

1. **Strict text inputs (`type="text"` + `inputMode="decimal"`):** Native `type="number"` inputs silently swallow invalid text (like `1e5` or `--`) and vary across browsers. Using text inputs with strict regex validation gives deterministic, testable error feedback across all browsers.
2. **Boundary validation separated from math:** `validation.ts` handles untrusted user strings; `emi.ts` stays pure, framework-free, and defensively throws `RangeError` if called directly with invalid numbers.
3. **Shadow DOM encapsulation:** `web-component.tsx` inlines `LoanEmiCalculator.css` inside a Shadow Root so host page CSS cannot break the calculator layout.
