import { LoanEmiCalculator } from './components/LoanEmiCalculator';
import './App.css';

export function App() {
  return (
    <main className="page-shell">
      <div className="page-intro">
        <span className="page-badge">React + Web Component</span>
        <h1>Loan EMI Calculator</h1>
        <p>
          Calculate monthly installments and total interest payable with real-time boundary
          validation. Available as a React component and as a Shadow DOM custom element (
          <code>&lt;loan-emi-calculator&gt;</code>).
        </p>
      </div>

      <LoanEmiCalculator />

      <footer className="page-footer">
        <p>
          Formula: <code>EMI = P × r × (1 + r)ⁿ / ((1 + r)ⁿ − 1)</code> (with exact{' '}
          <code>P / n</code> handling at <code>0%</code> interest).
        </p>
      </footer>
    </main>
  );
}

export default App;
