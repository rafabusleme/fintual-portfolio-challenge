# Portfolio Automation Test Patterns

## Table of Contents
1. [Testing Best Practices](#testing-best-practices)
2. [Example Integration Test Flow](#example-integration-test-flow)
3. [Recommended Assertion Patterns](#recommended-assertion-patterns)

---

## Testing Best Practices
- Chain operations on the same Portfolio instance; always assert state after each step
- Use only enums/constants for actions and asset symbols (avoid magic strings)
- Verify edge cases: over-withdrawal, over-selling, insufficient cash for buy
- Use strongly-typed interfaces for portfolio state and expected outcomes
- Prefer test-driven development (TDD) with clear arrange-act-assert structure
- Always include assertions for both expected outcome and no side-effects

---

## Example Integration Test Flow (TypeScript, Jest)

```typescript
import { Portfolio, OrderAction, Holdings, Allocation, Prices } from '../scripts/portfolio-rebalancer';

test('sequential portfolio operations maintain proper state', () => {
  const holdings: Holdings = { AAPL: 1, MSFT: 2, USD: 1000 };
  const allocation: Allocation = { AAPL: 0.4, MSFT: 0.4, USD: 0.2 };
  const prices: Prices = { AAPL: 150, MSFT: 250, USD: 1 };
  const portfolio = new Portfolio({ ...holdings }, { ...allocation });

  // Deposit cash
  portfolio['holdings'][OrderAction.BUY]; // Example only—prefer public API
  portfolio['holdings'][OrderAction.BUY] = 500; // For demo, use real buy method if exposed
  expect(portfolio.getHoldings().USD).toBe(1000);

  // (Continue with real operation calls once implemented)
  // e.g., portfolio.buy('AAPL', 2, 150); etc.
});
```

---

## Recommended Assertion Patterns
- Always check expected end-state and verify no extra assets unexpectedly changed
- Use `toBeCloseTo()` for floating point values, not `toBe`
- Example:

```typescript
expect(portfolio.getHoldings().AAPL).toBeCloseTo(expectedQuantity, 4);
```

- If portfolio exposes event logs or history, also assert correct sequence of operations
