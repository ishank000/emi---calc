import { describe, expect, it } from 'vitest';
import { calculateEmi, formatINR, roundToTwoDecimals } from './emi';

describe('roundToTwoDecimals', () => {
  it('rounds standard floating-point boundary values deterministically', () => {
    expect(roundToTwoDecimals(1.005)).toBe(1.01);
    expect(roundToTwoDecimals(10.234)).toBe(10.23);
    expect(roundToTwoDecimals(10.235)).toBe(10.24);
  });
});

describe('calculateEmi', () => {
  it('calculates standard reducing-balance EMI accurately (₹5,00,000 @ 10.5% for 5 years)', () => {
    const result = calculateEmi({
      principal: 500_000,
      annualInterestRate: 10.5,
      tenure: 5,
      tenureUnit: 'years',
    });

    expect(result.tenureMonths).toBe(60);
    expect(result.monthlyEmi).toBe(10_746.95);
    expect(result.totalPayment).toBe(644_817.01);
    expect(result.totalInterest).toBe(144_817.01);
    expect(roundToTwoDecimals(result.principalPercentage + result.interestPercentage)).toBe(100);
  });

  it('produces identical results for equivalent years and months tenure', () => {
    const inYears = calculateEmi({
      principal: 1_000_000,
      annualInterestRate: 8.5,
      tenure: 10,
      tenureUnit: 'years',
    });
    const inMonths = calculateEmi({
      principal: 1_000_000,
      annualInterestRate: 8.5,
      tenure: 120,
      tenureUnit: 'months',
    });

    expect(inYears).toEqual(inMonths);
  });

  it('handles 0% interest rate without NaN or division by zero', () => {
    const result = calculateEmi({
      principal: 120_000,
      annualInterestRate: 0,
      tenure: 12,
      tenureUnit: 'months',
    });

    expect(result.monthlyEmi).toBe(10_000);
    expect(result.totalInterest).toBe(0);
    expect(result.totalPayment).toBe(120_000);
    expect(result.principalPercentage).toBe(100);
    expect(result.interestPercentage).toBe(0);
  });

  it('handles 1-month tenure boundary cleanly', () => {
    const result = calculateEmi({
      principal: 100_000,
      annualInterestRate: 12,
      tenure: 1,
      tenureUnit: 'months',
    });

    // 1% monthly interest on 1,00,000 = 1,000 interest
    expect(result.monthlyEmi).toBe(101_000);
    expect(result.totalInterest).toBe(1_000);
    expect(result.totalPayment).toBe(101_000);
  });

  it('maintains principal + totalInterest === totalPayment invariant across edge cases', () => {
    const cases = [
      { principal: 1_000, annualInterestRate: 0.01, tenure: 1, tenureUnit: 'months' as const },
      { principal: 100_000_000, annualInterestRate: 18.75, tenure: 30, tenureUnit: 'years' as const },
      { principal: 250_000.5, annualInterestRate: 9.99, tenure: 37, tenureUnit: 'months' as const },
    ];

    for (const c of cases) {
      const res = calculateEmi(c);
      expect(roundToTwoDecimals(c.principal + res.totalInterest)).toBe(res.totalPayment);
      expect(Number.isFinite(res.monthlyEmi)).toBe(true);
    }
  });

  it('throws RangeError on invalid direct calls bypassing boundary validation', () => {
    expect(() =>
      calculateEmi({ principal: 0, annualInterestRate: 10, tenure: 12, tenureUnit: 'months' }),
    ).toThrow(RangeError);
    expect(() =>
      calculateEmi({ principal: 10_000, annualInterestRate: -1, tenure: 12, tenureUnit: 'months' }),
    ).toThrow(RangeError);
    expect(() =>
      calculateEmi({ principal: 10_000, annualInterestRate: 10, tenure: 0, tenureUnit: 'months' }),
    ).toThrow(RangeError);
    expect(() =>
      calculateEmi({ principal: 10_000, annualInterestRate: 10, tenure: 1.5, tenureUnit: 'months' }),
    ).toThrow(RangeError);
  });
});

describe('formatINR', () => {
  it('formats Indian Rupee values with en-IN grouping', () => {
    expect(formatINR(500_000)).toBe('₹5,00,000');
    expect(formatINR(10_746.95)).toBe('₹10,746.95');
    expect(formatINR(0)).toBe('₹0');
  });
});
