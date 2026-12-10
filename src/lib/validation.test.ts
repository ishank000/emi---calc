import { describe, expect, it } from 'vitest';
import {
  LOAN_LIMITS,
  validateAmount,
  validateInterestRate,
  validateLoanInput,
  validateTenure,
} from './validation';

describe('validateAmount', () => {
  it('accepts valid boundary and decimal amounts', () => {
    expect(validateAmount(String(LOAN_LIMITS.MIN_AMOUNT))).toEqual({ value: 1_000 });
    expect(validateAmount(String(LOAN_LIMITS.MAX_AMOUNT))).toEqual({ value: 1_000_000_000 });
    expect(validateAmount(' 250000.75 ')).toEqual({ value: 250_000.75 });
  });

  it('rejects empty, negative, non-numeric, out-of-range, and excessive decimal inputs', () => {
    expect(validateAmount('').error).toMatch(/required/i);
    expect(validateAmount('   ').error).toMatch(/required/i);
    expect(validateAmount('-5000').error).toMatch(/negative/i);
    expect(validateAmount('abc').error).toMatch(/valid numeric/i);
    expect(validateAmount('1e5').error).toMatch(/valid numeric/i);
    expect(validateAmount('5000.123').error).toMatch(/2 decimal/i);
    expect(validateAmount('999.99').error).toMatch(/at least/i);
    expect(validateAmount('1000000001').error).toMatch(/cannot exceed/i);
  });
});

describe('validateInterestRate', () => {
  it('accepts 0% through 50% with up to 2 decimal places', () => {
    expect(validateInterestRate('0')).toEqual({ value: 0 });
    expect(validateInterestRate('8.75')).toEqual({ value: 8.75 });
    expect(validateInterestRate('50')).toEqual({ value: 50 });
  });

  it('rejects empty, negative, non-numeric, >2 decimals, and >50%', () => {
    expect(validateInterestRate('').error).toMatch(/required/i);
    expect(validateInterestRate('-2.5').error).toMatch(/negative/i);
    expect(validateInterestRate('ten').error).toMatch(/valid numeric/i);
    expect(validateInterestRate('8.125').error).toMatch(/2 decimal/i);
    expect(validateInterestRate('50.01').error).toMatch(/between 0% and 50%/i);
  });
});

describe('validateTenure', () => {
  it('accepts valid whole-number years and months at boundaries', () => {
    expect(validateTenure('1', 'years')).toEqual({ value: 1 });
    expect(validateTenure('30', 'years')).toEqual({ value: 30 });
    expect(validateTenure('1', 'months')).toEqual({ value: 1 });
    expect(validateTenure('360', 'months')).toEqual({ value: 360 });
  });

  it('rejects empty, negative, fractional, non-numeric, and out-of-range tenures', () => {
    expect(validateTenure('', 'years').error).toMatch(/required/i);
    expect(validateTenure('-5', 'years').error).toMatch(/negative/i);
    expect(validateTenure('2.5', 'years').error).toMatch(/whole number/i);
    expect(validateTenure('abc', 'months').error).toMatch(/whole number/i);
    expect(validateTenure('0', 'years').error).toMatch(/between 1 and 30/i);
    expect(validateTenure('31', 'years').error).toMatch(/between 1 and 30/i);
    expect(validateTenure('361', 'months').error).toMatch(/between 1 and 360/i);
  });
});

describe('validateLoanInput', () => {
  it('returns parsed EmiInput when all fields are valid', () => {
    const res = validateLoanInput({
      amount: '500000',
      interestRate: '10.5',
      tenure: '5',
      tenureUnit: 'years',
    });

    expect(res.isValid).toBe(true);
    if (res.isValid) {
      expect(res.data).toEqual({
        principal: 500_000,
        annualInterestRate: 10.5,
        tenure: 5,
        tenureUnit: 'years',
      });
    }
  });

  it('collects errors across multiple invalid fields simultaneously', () => {
    const res = validateLoanInput({
      amount: '100',
      interestRate: '75',
      tenure: '0',
      tenureUnit: 'months',
    });

    expect(res.isValid).toBe(false);
    expect(res.errors.amount).toBeDefined();
    expect(res.errors.interestRate).toBeDefined();
    expect(res.errors.tenure).toBeDefined();
  });
});
