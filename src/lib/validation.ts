import type { EmiInput, TenureUnit } from './emi';

export interface RawLoanInput {
  amount: string;
  interestRate: string;
  tenure: string;
  tenureUnit: TenureUnit;
}

export type LoanField = 'amount' | 'interestRate' | 'tenure';
export type FieldErrors = Partial<Record<LoanField, string>>;

export type ValidationResult =
  | { isValid: true; data: EmiInput; errors: Record<string, never> }
  | { isValid: false; data: null; errors: FieldErrors };

export const LOAN_LIMITS = {
  MIN_AMOUNT: 1_000,
  MAX_AMOUNT: 1_000_000_000, // ₹100 Crore
  MIN_RATE: 0,
  MAX_RATE: 50,
  MIN_TENURE_YEARS: 1,
  MAX_TENURE_YEARS: 30,
  MIN_TENURE_MONTHS: 1,
  MAX_TENURE_MONTHS: 360,
} as const;

const POSITIVE_DECIMAL_PATTERN = /^\d+(\.\d+)?$/;
const DECIMAL_PLACES_PATTERN = /^\d+(\.\d{1,2})?$/;
const WHOLE_NUMBER_PATTERN = /^\d+$/;

function parseStrictNumber(raw: string): { value: number | null; isNegative: boolean } {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { value: null, isNegative: false };
  }
  if (trimmed.startsWith('-')) {
    return { value: null, isNegative: true };
  }
  if (!POSITIVE_DECIMAL_PATTERN.test(trimmed)) {
    return { value: null, isNegative: false };
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return { value: null, isNegative: false };
  }
  return { value: parsed, isNegative: false };
}

export function validateAmount(raw: string): { value: number | null; error?: string } {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { value: null, error: 'Loan amount is required.' };
  }

  const { value, isNegative } = parseStrictNumber(trimmed);
  if (isNegative) {
    return { value: null, error: 'Loan amount cannot be negative.' };
  }
  if (value === null) {
    return { value: null, error: 'Enter a valid numeric loan amount.' };
  }
  if (!DECIMAL_PLACES_PATTERN.test(trimmed)) {
    return { value: null, error: 'Loan amount can have at most 2 decimal places.' };
  }
  if (value < LOAN_LIMITS.MIN_AMOUNT) {
    return { value: null, error: 'Loan amount must be at least ₹1,000.' };
  }
  if (value > LOAN_LIMITS.MAX_AMOUNT) {
    return { value: null, error: 'Loan amount cannot exceed ₹100,00,00,000 (₹100 Cr).' };
  }

  return { value };
}

export function validateInterestRate(raw: string): { value: number | null; error?: string } {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { value: null, error: 'Interest rate is required.' };
  }

  const { value, isNegative } = parseStrictNumber(trimmed);
  if (isNegative) {
    return { value: null, error: 'Interest rate cannot be negative.' };
  }
  if (value === null) {
    return { value: null, error: 'Enter a valid numeric interest rate.' };
  }
  if (!DECIMAL_PLACES_PATTERN.test(trimmed)) {
    return { value: null, error: 'Interest rate can have at most 2 decimal places.' };
  }
  if (value < LOAN_LIMITS.MIN_RATE || value > LOAN_LIMITS.MAX_RATE) {
    return { value: null, error: 'Interest rate must be between 0% and 50%.' };
  }

  return { value };
}

export function validateTenure(
  raw: string,
  tenureUnit: TenureUnit,
): { value: number | null; error?: string } {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { value: null, error: 'Loan tenure is required.' };
  }

  if (trimmed.startsWith('-')) {
    return { value: null, error: 'Loan tenure cannot be negative.' };
  }

  if (!WHOLE_NUMBER_PATTERN.test(trimmed)) {
    return {
      value: null,
      error: `Enter a whole number of ${tenureUnit}.`,
    };
  }

  const parsed = Number(trimmed);
  const min =
    tenureUnit === 'years' ? LOAN_LIMITS.MIN_TENURE_YEARS : LOAN_LIMITS.MIN_TENURE_MONTHS;
  const max =
    tenureUnit === 'years' ? LOAN_LIMITS.MAX_TENURE_YEARS : LOAN_LIMITS.MAX_TENURE_MONTHS;

  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    return {
      value: null,
      error: `Tenure must be between ${min} and ${max} ${tenureUnit}.`,
    };
  }

  return { value: parsed };
}

export function validateLoanInput(input: RawLoanInput): ValidationResult {
  const amountResult = validateAmount(input.amount);
  const rateResult = validateInterestRate(input.interestRate);
  const tenureResult = validateTenure(input.tenure, input.tenureUnit);

  const errors: FieldErrors = {};
  if (amountResult.error) errors.amount = amountResult.error;
  if (rateResult.error) errors.interestRate = rateResult.error;
  if (tenureResult.error) errors.tenure = tenureResult.error;

  if (
    amountResult.value === null ||
    rateResult.value === null ||
    tenureResult.value === null ||
    Object.keys(errors).length > 0
  ) {
    return { isValid: false, data: null, errors };
  }

  return {
    isValid: true,
    data: {
      principal: amountResult.value,
      annualInterestRate: rateResult.value,
      tenure: tenureResult.value,
      tenureUnit: input.tenureUnit,
    },
    errors: {},
  };
}
