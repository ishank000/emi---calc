import { act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOAN_EMI_ELEMENT_TAG, registerLoanEmiCalculator } from './web-component';

describe('<loan-emi-calculator> Web Component', () => {
  afterEach(() => {
    act(() => {
      document.body.innerHTML = '';
    });
  });

  it('registers, mounts into Shadow DOM with attributes, and dispatches emi-change event', async () => {
    registerLoanEmiCalculator();
    expect(customElements.get(LOAN_EMI_ELEMENT_TAG)).toBeDefined();

    const onEmiChange = vi.fn();
    const el = document.createElement(LOAN_EMI_ELEMENT_TAG);
    el.setAttribute('default-amount', '120000');
    el.setAttribute('default-interest-rate', '0');
    el.setAttribute('default-tenure', '12');
    el.setAttribute('default-tenure-unit', 'months');
    el.addEventListener('emi-change', onEmiChange);

    act(() => {
      document.body.appendChild(el);
    });

    await waitFor(() => {
      const emiOutput = el.shadowRoot?.querySelector('[data-testid="monthly-emi"]');
      expect(emiOutput?.textContent).toBe('₹10,000');
    });

    expect(onEmiChange).toHaveBeenCalled();
    const event = onEmiChange.mock.calls.at(-1)?.[0] as CustomEvent;
    expect(event.detail).toMatchObject({
      monthlyEmi: 10_000,
      totalInterest: 0,
      totalPayment: 120_000,
      tenureMonths: 12,
    });

    // Updating attributes re-renders cleanly
    act(() => {
      el.setAttribute('default-amount', '240000');
    });
    await waitFor(() => {
      const emiOutput = el.shadowRoot?.querySelector('[data-testid="monthly-emi"]');
      expect(emiOutput?.textContent).toBe('₹20,000');
    });

    // Unmounting cleans up cleanly without errors
    act(() => {
      el.remove();
    });
  });
});
