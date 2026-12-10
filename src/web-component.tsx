import { createRoot, type Root } from 'react-dom/client';
import { LoanEmiCalculator } from './components/LoanEmiCalculator';
import type { EmiResult, TenureUnit } from './lib/emi';
import componentStyles from './components/LoanEmiCalculator.css?inline';

export const LOAN_EMI_ELEMENT_TAG = 'loan-emi-calculator';

export class LoanEmiCalculatorElement extends HTMLElement {
  static observedAttributes = [
    'default-amount',
    'default-interest-rate',
    'default-tenure',
    'default-tenure-unit',
  ];

  private root: Root | null = null;
  private mountPoint: HTMLDivElement | null = null;

  connectedCallback() {
    if (!this.shadowRoot) {
      const shadow = this.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      style.textContent = componentStyles;

      this.mountPoint = document.createElement('div');
      shadow.append(style, this.mountPoint);
    }

    if (this.mountPoint && !this.root) {
      this.root = createRoot(this.mountPoint);
    }

    this.renderComponent();
  }

  attributeChangedCallback() {
    if (this.root) {
      this.renderComponent();
    }
  }

  disconnectedCallback() {
    this.root?.unmount();
    this.root = null;
  }

  private getTenureUnit(): TenureUnit {
    const raw = this.getAttribute('default-tenure-unit');
    return raw === 'months' ? 'months' : 'years';
  }

  private handleCalculate = (result: EmiResult | null) => {
    this.dispatchEvent(
      new CustomEvent<EmiResult | null>('emi-change', {
        detail: result,
        bubbles: true,
        composed: true,
      }),
    );
  };

  private renderComponent() {
    if (!this.root) return;

    const defaultAmount = this.getAttribute('default-amount') ?? undefined;
    const defaultInterestRate = this.getAttribute('default-interest-rate') ?? undefined;
    const defaultTenure = this.getAttribute('default-tenure') ?? undefined;
    const defaultTenureUnit = this.getTenureUnit();

    // Key ensures React state resets cleanly when host attributes change.
    const key = [defaultAmount, defaultInterestRate, defaultTenure, defaultTenureUnit].join('|');

    this.root.render(
      <LoanEmiCalculator
        key={key}
        defaultAmount={defaultAmount}
        defaultInterestRate={defaultInterestRate}
        defaultTenure={defaultTenure}
        defaultTenureUnit={defaultTenureUnit}
        onCalculate={this.handleCalculate}
      />,
    );
  }
}

export function registerLoanEmiCalculator(tagName = LOAN_EMI_ELEMENT_TAG) {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, LoanEmiCalculatorElement);
  }
}
