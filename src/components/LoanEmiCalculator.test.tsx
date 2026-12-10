import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LoanEmiCalculator } from './LoanEmiCalculator';

describe('LoanEmiCalculator', () => {
  it('renders default calculation for ₹5,00,000 at 10.5% for 5 years', () => {
    render(<LoanEmiCalculator />);

    expect(screen.getByTestId('monthly-emi')).toHaveTextContent('₹10,746.95');
    expect(screen.getByTestId('total-interest')).toHaveTextContent('₹1,44,817.01');
    expect(screen.getByTestId('total-payment')).toHaveTextContent('₹6,44,817.01');
    expect(screen.getByTestId('tenure-summary')).toHaveTextContent('for 60 months');
  });

  it('updates outputs when user edits inputs and toggles tenure unit', async () => {
    const user = userEvent.setup();
    render(<LoanEmiCalculator />);

    const amountInput = screen.getByRole('textbox', { name: /loan amount/i });
    const rateInput = screen.getByRole('textbox', { name: /annual interest rate/i });
    const tenureInput = screen.getByRole('textbox', { name: /loan tenure/i });

    await user.clear(amountInput);
    await user.type(amountInput, '120000');

    await user.clear(rateInput);
    await user.type(rateInput, '0');

    await user.click(screen.getByRole('button', { name: 'Mo' }));
    await user.clear(tenureInput);
    await user.type(tenureInput, '12');

    expect(screen.getByTestId('monthly-emi')).toHaveTextContent('₹10,000');
    expect(screen.getByTestId('total-interest')).toHaveTextContent('₹0');
    expect(screen.getByTestId('total-payment')).toHaveTextContent('₹1,20,000');
  });

  it('shows accessible inline validation errors and clears outputs when inputs are invalid', async () => {
    const user = userEvent.setup();
    const onCalculate = vi.fn();
    render(<LoanEmiCalculator onCalculate={onCalculate} />);

    const amountInput = screen.getByRole('textbox', { name: /loan amount/i });
    await user.clear(amountInput);
    await user.type(amountInput, '500');

    expect(amountInput).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent(/at least ₹1,000/i);
    expect(screen.getByTestId('monthly-emi')).toHaveTextContent('—');
    expect(screen.getByTestId('total-interest')).toHaveTextContent('—');
    expect(screen.getByTestId('invalid-state-note')).toBeInTheDocument();
    expect(onCalculate).toHaveBeenLastCalledWith(null);
  });

  it('applies presets, responds to range sliders, and resets cleanly to defaults', async () => {
    const user = userEvent.setup();
    render(<LoanEmiCalculator defaultAmount="500000" defaultInterestRate="10.5" defaultTenure="5" />);

    await user.click(screen.getByRole('button', { name: 'Home' }));
    expect(screen.getByRole('textbox', { name: /loan amount/i })).toHaveValue('5000000');
    expect(screen.getByRole('textbox', { name: /annual interest rate/i })).toHaveValue('8.5');
    expect(screen.getByRole('textbox', { name: /loan tenure/i })).toHaveValue('20');

    const amountSlider = screen.getByRole('slider', { name: /adjust loan amount/i });
    fireEvent.change(amountSlider, { target: { value: '1000000' } });
    expect(screen.getByRole('textbox', { name: /loan amount/i })).toHaveValue('1000000');

    const rateSlider = screen.getByRole('slider', { name: /adjust annual interest rate/i });
    fireEvent.change(rateSlider, { target: { value: '9.5' } });
    expect(screen.getByRole('textbox', { name: /annual interest rate/i })).toHaveValue('9.5');

    const tenureSlider = screen.getByRole('slider', { name: /adjust loan tenure/i });
    fireEvent.change(tenureSlider, { target: { value: '10' } });
    expect(screen.getByRole('textbox', { name: /loan tenure/i })).toHaveValue('10');

    await user.click(screen.getByRole('button', { name: /reset/i }));
    expect(screen.getByRole('textbox', { name: /loan amount/i })).toHaveValue('500000');
    expect(screen.getByRole('textbox', { name: /annual interest rate/i })).toHaveValue('10.5');
    expect(screen.getByRole('textbox', { name: /loan tenure/i })).toHaveValue('5');
  });
});
