import { useEffect, useId, useMemo, useState } from 'react';
import {
  calculateEmi,
  formatINR,
  roundToTwoDecimals,
  type EmiResult,
  type TenureUnit,
} from '../lib/emi';
import { validateLoanInput } from '../lib/validation';
import './LoanEmiCalculator.css';

export interface LoanEmiCalculatorProps {
  defaultAmount?: string;
  defaultInterestRate?: string;
  defaultTenure?: string;
  defaultTenureUnit?: TenureUnit;
  onCalculate?: (result: EmiResult | null) => void;
}

interface LoanPreset {
  label: string;
  amount: string;
  interestRate: string;
  tenure: string;
  tenureUnit: TenureUnit;
}

const LOAN_PRESETS: LoanPreset[] = [
  { label: 'Personal', amount: '500000', interestRate: '11.5', tenure: '5', tenureUnit: 'years' },
  { label: 'Car', amount: '800000', interestRate: '9.2', tenure: '5', tenureUnit: 'years' },
  { label: 'Home', amount: '5000000', interestRate: '8.5', tenure: '20', tenureUnit: 'years' },
];

function clampNumber(raw: string, min: number, max: number, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function LoanEmiCalculator({
  defaultAmount = '500000',
  defaultInterestRate = '10.5',
  defaultTenure = '5',
  defaultTenureUnit = 'years',
  onCalculate,
}: LoanEmiCalculatorProps) {
  const idPrefix = useId();
  const [amount, setAmount] = useState(defaultAmount);
  const [interestRate, setInterestRate] = useState(defaultInterestRate);
  const [tenure, setTenure] = useState(defaultTenure);
  const [tenureUnit, setTenureUnit] = useState<TenureUnit>(defaultTenureUnit);

  const validation = useMemo(
    () => validateLoanInput({ amount, interestRate, tenure, tenureUnit }),
    [amount, interestRate, tenure, tenureUnit],
  );

  const result = useMemo<EmiResult | null>(() => {
    if (!validation.isValid) {
      return null;
    }
    return calculateEmi(validation.data);
  }, [validation]);

  useEffect(() => {
    onCalculate?.(result);
  }, [result, onCalculate]);

  const handleReset = () => {
    setAmount(defaultAmount);
    setInterestRate(defaultInterestRate);
    setTenure(defaultTenure);
    setTenureUnit(defaultTenureUnit);
  };

  const applyPreset = (preset: LoanPreset) => {
    setAmount(preset.amount);
    setInterestRate(preset.interestRate);
    setTenure(preset.tenure);
    setTenureUnit(preset.tenureUnit);
  };

  const isPresetActive = (preset: LoanPreset) =>
    amount === preset.amount &&
    interestRate === preset.interestRate &&
    tenure === preset.tenure &&
    tenureUnit === preset.tenureUnit;

  const amountId = `${idPrefix}-amount`;
  const amountErrId = `${idPrefix}-amount-error`;
  const rateId = `${idPrefix}-rate`;
  const rateErrId = `${idPrefix}-rate-error`;
  const tenureId = `${idPrefix}-tenure`;
  const tenureErrId = `${idPrefix}-tenure-error`;

  const interestPerHundred =
    result && validation.isValid
      ? roundToTwoDecimals((result.totalInterest / validation.data.principal) * 100)
      : null;

  return (
    <section className="emi-card" aria-label="Loan EMI Calculator">
      <div className="emi-left">
        <header className="emi-header">
          <div className="emi-title-group">
            <h2>Loan EMI Calculator</h2>
            <p>Plan your monthly repayment and see how much interest adds up over time.</p>
          </div>
          <div className="emi-presets" role="group" aria-label="Loan presets">
            {LOAN_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className="emi-preset-btn"
                aria-pressed={isPresetActive(preset)}
                onClick={() => applyPreset(preset)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </header>

        <form className="emi-form" noValidate onSubmit={(e) => e.preventDefault()}>
          <div className="emi-field">
            <div className="emi-label-row">
              <label className="emi-label" htmlFor={amountId}>
                Loan Amount
              </label>
              <span className="emi-hint">₹1,000 – ₹100 Cr</span>
            </div>
            <div className="emi-input-wrap">
              <span className="emi-affix emi-affix-prefix" aria-hidden="true">
                ₹
              </span>
              <input
                id={amountId}
                name="amount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                className="emi-input has-prefix"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                aria-invalid={Boolean(validation.errors.amount)}
                aria-describedby={validation.errors.amount ? amountErrId : undefined}
                placeholder="e.g. 500000"
              />
            </div>
            <input
              type="range"
              className="emi-slider"
              aria-label="Adjust loan amount"
              min={10_000}
              max={10_000_000}
              step={10_000}
              value={clampNumber(amount, 10_000, 10_000_000, 500_000)}
              onChange={(e) => setAmount(e.target.value)}
            />
            {validation.errors.amount && (
              <p id={amountErrId} className="emi-error" role="alert">
                {validation.errors.amount}
              </p>
            )}
          </div>

          <div className="emi-field">
            <div className="emi-label-row">
              <label className="emi-label" htmlFor={rateId}>
                Annual Interest Rate
              </label>
              <span className="emi-hint">0% – 50% p.a.</span>
            </div>
            <div className="emi-input-wrap">
              <input
                id={rateId}
                name="interestRate"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                className="emi-input has-suffix"
                value={interestRate}
                onChange={(e) => setInterestRate(e.target.value)}
                aria-invalid={Boolean(validation.errors.interestRate)}
                aria-describedby={validation.errors.interestRate ? rateErrId : undefined}
                placeholder="e.g. 10.5"
              />
              <span className="emi-affix emi-affix-suffix" aria-hidden="true">
                %
              </span>
            </div>
            <input
              type="range"
              className="emi-slider"
              aria-label="Adjust annual interest rate"
              min={0}
              max={30}
              step={0.1}
              value={clampNumber(interestRate, 0, 30, 10.5)}
              onChange={(e) => setInterestRate(e.target.value)}
            />
            {validation.errors.interestRate && (
              <p id={rateErrId} className="emi-error" role="alert">
                {validation.errors.interestRate}
              </p>
            )}
          </div>

          <div className="emi-field">
            <div className="emi-label-row">
              <label className="emi-label" htmlFor={tenureId}>
                Loan Tenure
              </label>
              <span className="emi-hint">
                {tenureUnit === 'years' ? '1 – 30 years' : '1 – 360 months'}
              </span>
            </div>
            <div className="emi-tenure-row">
              <input
                id={tenureId}
                name="tenure"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                className="emi-input"
                value={tenure}
                onChange={(e) => setTenure(e.target.value)}
                aria-invalid={Boolean(validation.errors.tenure)}
                aria-describedby={validation.errors.tenure ? tenureErrId : undefined}
                placeholder={tenureUnit === 'years' ? 'e.g. 5' : 'e.g. 60'}
              />
              <div className="emi-unit-toggle" role="group" aria-label="Tenure unit">
                <button
                  type="button"
                  className="emi-unit-btn"
                  aria-pressed={tenureUnit === 'years'}
                  onClick={() => setTenureUnit('years')}
                >
                  Yr
                </button>
                <button
                  type="button"
                  className="emi-unit-btn"
                  aria-pressed={tenureUnit === 'months'}
                  onClick={() => setTenureUnit('months')}
                >
                  Mo
                </button>
              </div>
            </div>
            <input
              type="range"
              className="emi-slider"
              aria-label="Adjust loan tenure"
              min={1}
              max={tenureUnit === 'years' ? 30 : 360}
              step={1}
              value={clampNumber(tenure, 1, tenureUnit === 'years' ? 30 : 360, 5)}
              onChange={(e) => setTenure(e.target.value)}
            />
            {validation.errors.tenure && (
              <p id={tenureErrId} className="emi-error" role="alert">
                {validation.errors.tenure}
              </p>
            )}
          </div>

          <div className="emi-actions">
            <button type="button" className="emi-reset-btn" onClick={handleReset}>
              Reset to default
            </button>
          </div>
        </form>
      </div>

      <aside className="emi-results" aria-live="polite" aria-atomic="true">
        <div className="emi-primary-metric">
          <span className="emi-metric-label">Monthly EMI</span>
          <output className="emi-metric-hero" data-testid="monthly-emi">
            {result ? formatINR(result.monthlyEmi) : '—'}
          </output>
          <span className="emi-metric-sub" data-testid="tenure-summary">
            {result
              ? `for ${result.tenureMonths} ${result.tenureMonths === 1 ? 'month' : 'months'}`
              : 'Fix the highlighted inputs to calculate'}
          </span>
        </div>

        <dl className="emi-breakdown-list">
          <div className="emi-breakdown-row">
            <dt>
              <span className="emi-dot emi-dot-principal" aria-hidden="true" />
              Principal amount
            </dt>
            <dd data-testid="principal-output">
              {validation.isValid ? formatINR(validation.data.principal) : '—'}
            </dd>
          </div>
          <div className="emi-breakdown-row">
            <dt>
              <span className="emi-dot emi-dot-interest" aria-hidden="true" />
              Total interest
            </dt>
            <dd data-testid="total-interest">
              {result ? formatINR(result.totalInterest) : '—'}
            </dd>
          </div>
          <div className="emi-breakdown-row is-total">
            <dt>Total payment</dt>
            <dd data-testid="total-payment">
              {result ? formatINR(result.totalPayment) : '—'}
            </dd>
          </div>
        </dl>

        {result ? (
          <div className="emi-bar-section" aria-label="Principal and interest split">
            <div className="emi-bar-track">
              <div
                className="emi-bar-principal"
                style={{ width: `${result.principalPercentage}%` }}
              />
              <div
                className="emi-bar-interest"
                style={{ width: `${result.interestPercentage}%` }}
              />
            </div>
            <div className="emi-bar-legend">
              <span>Principal {result.principalPercentage}%</span>
              <span>Interest {result.interestPercentage}%</span>
            </div>
            {interestPerHundred !== null && (
              <p className="emi-insight">
                {interestPerHundred === 0 ? (
                  <>
                    <strong>No interest</strong> added—you repay only the principal.
                  </>
                ) : (
                  <>
                    You pay <strong>{formatINR(interestPerHundred)}</strong> in interest for every
                    ₹100 borrowed.
                  </>
                )}
              </p>
            )}
          </div>
        ) : (
          <p className="emi-invalid-note" data-testid="invalid-state-note">
            Enter valid loan details to view your repayment summary.
          </p>
        )}
      </aside>
    </section>
  );
}
