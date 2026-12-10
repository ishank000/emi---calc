export type TenureUnit = 'years' | 'months';

export interface EmiInput {
  /** Loan principal amount in INR */
  principal: number;
  /** Annual interest rate as a percentage (e.g., 8.5 for 8.5% p.a.) */
  annualInterestRate: number;
  /** Loan duration in the unit specified by tenureUnit */
  tenure: number;
  /** Unit for tenure ('years' or 'months') */
  tenureUnit: TenureUnit;
}

export interface EmiResult {
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
  tenureMonths: number;
  principalPercentage: number;
  interestPercentage: number;
}

/**
 * Deterministic half-away-from-zero rounding to 2 decimal places
 * using EPSILON adjustment to avoid binary floating-point drift (e.g., 1.005).
 */
export function roundToTwoDecimals(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Calculates reducing-balance monthly EMI, total interest, and total payment.
 *
 * Formula:
 *   r = annualInterestRate / 12 / 100
 *   n = tenureUnit === 'years' ? tenure * 12 : tenure
 *   If r === 0: EMI = P / n
 *   Else:       EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
 */
export function calculateEmi(input: EmiInput): EmiResult {
  const { principal, annualInterestRate, tenure, tenureUnit } = input;
  const tenureMonths = tenureUnit === 'years' ? tenure * 12 : tenure;

  if (!Number.isFinite(principal) || principal <= 0) {
    throw new RangeError('Principal must be a finite positive number.');
  }
  if (!Number.isFinite(annualInterestRate) || annualInterestRate < 0) {
    throw new RangeError('Annual interest rate must be a finite non-negative number.');
  }
  if (!Number.isInteger(tenureMonths) || tenureMonths <= 0) {
    throw new RangeError('Tenure must resolve to a positive whole number of months.');
  }

  let exactMonthlyEmi: number;
  if (annualInterestRate === 0) {
    exactMonthlyEmi = principal / tenureMonths;
  } else {
    const monthlyRate = annualInterestRate / 12 / 100;
    const growthFactor = Math.pow(1 + monthlyRate, tenureMonths);
    exactMonthlyEmi = (principal * monthlyRate * growthFactor) / (growthFactor - 1);
  }

  const monthlyEmi = roundToTwoDecimals(exactMonthlyEmi);
  const totalPayment =
    annualInterestRate === 0
      ? roundToTwoDecimals(principal)
      : roundToTwoDecimals(exactMonthlyEmi * tenureMonths);
  const totalInterest = roundToTwoDecimals(Math.max(0, totalPayment - principal));

  const principalPercentage =
    totalPayment > 0 ? roundToTwoDecimals((principal / totalPayment) * 100) : 100;
  const interestPercentage = roundToTwoDecimals(Math.max(0, 100 - principalPercentage));

  return {
    monthlyEmi,
    totalInterest,
    totalPayment,
    tenureMonths,
    principalPercentage,
    interestPercentage,
  };
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatINR(value: number): string {
  return inrFormatter.format(value);
}
