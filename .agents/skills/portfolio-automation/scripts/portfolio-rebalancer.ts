/**
 * portfolio-rebalancer.ts
 * Robust portfolio rebalancer for investments, written with best TypeScript & OOP practices.
 *
 * Usage:
 *   Import the Portfolio class and use its rebalance() method, or run as a script with Node to see demonstration output.
 */

// === Constants & Enums ===
export enum OrderAction {
  BUY = 'BUY',
  SELL = 'SELL',
}

export const CASH_SYMBOL = 'USD';
export const FLOAT_TOLERANCE = 1e-8;

// === Interfaces ===
export interface Asset {
  symbol: string;
  name: string;
  getPrice(): number;
}

export interface Holdings {
  [symbol: string]: number;
}

export interface Allocation {
  [symbol: string]: number;
}

export interface Prices {
  [symbol: string]: number;
}

export interface RebalanceOrder {
  symbol: string;
  action: OrderAction;
  quantity: number;
}

export interface RebalanceResult {
  before: Holdings;
  after: Holdings;
  orders: RebalanceOrder[];
  warnings: string[];
}

// === Portfolio Class ===
export class Portfolio {
  private holdings: Holdings;
  private allocation: Allocation;

  constructor(holdings: Holdings, allocation: Allocation) {
    this.holdings = { ...holdings };
    this.allocation = { ...allocation };
  }

  /** Get a copy of current holdings */
  public getHoldings(): Holdings {
    return { ...this.holdings };
  }

  /**
   * Deposit cash (USD) into the portfolio.
   * @param amount Amount to deposit
   */
  public depositCash(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Deposit amount must be a positive number.');
    }
    this.holdings[CASH_SYMBOL] = (this.holdings[CASH_SYMBOL] ?? 0) + amount;
  }

  /**
   * Withdraw cash (USD) from the portfolio.
   * Throws if insufficient cash.
   * @param amount Amount to withdraw
   */
  public withdrawCash(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Withdrawal amount must be a positive number.');
    }
    const current = this.holdings[CASH_SYMBOL] ?? 0;
    if (amount > current + FLOAT_TOLERANCE) {
      throw new Error('Insufficient cash to withdraw.');
    }
    this.holdings[CASH_SYMBOL] = current - amount;
  }

  public rebalance(prices: Prices): RebalanceResult {
    const warnings: string[] = [];
    const allocationSum = Object.values(this.allocation).reduce((sum, v) => sum + v, 0);
    if (Math.abs(allocationSum - 1) > FLOAT_TOLERANCE) {
      warnings.push(`Target allocations sum to ${(allocationSum * 100).toFixed(2)}%, not 100%.`);
    }

    const allSymbols = Object.keys({ ...this.holdings, ...this.allocation });
    const before: Holdings = {};
    let totalValue = 0;
    for (const symbol of allSymbols) {
      const qty = this.holdings[symbol] ?? 0;
      const price = prices[symbol] ?? 0;
      before[symbol] = qty;
      totalValue += qty * price;
    }

    const after: Holdings = {};
    for (const symbol of allSymbols) {
      const price = prices[symbol] ?? 0;
      const allocTarget = this.allocation[symbol] ?? 0;
      const targetValue = totalValue * allocTarget;
      after[symbol] = price > 0 ? +(targetValue / price) : 0;
    }

    // Determine rebalance orders
    const orders: RebalanceOrder[] = [];
    for (const symbol of allSymbols) {
      if (symbol === CASH_SYMBOL) continue;
      const diff = after[symbol] - before[symbol];
      if (Math.abs(diff) > FLOAT_TOLERANCE) {
        orders.push({
          symbol,
          action: diff > 0 ? OrderAction.BUY : OrderAction.SELL,
          quantity: Math.abs(+diff.toFixed(6)), // 6 decimal precision
        });
      }
    }

    return { before, after, orders, warnings };
  }
}

// ======================
// Demonstration block (safe to remove in production)
if (require.main === module) {
  const holdings: Holdings = { AAPL: 2, MSFT: 1, USD: 500 };
  const allocation: Allocation = { AAPL: 0.4, MSFT: 0.3, USD: 0.3 };
  const prices: Prices = { AAPL: 150, MSFT: 300, USD: 1 };
  const portfolio = new Portfolio(holdings, allocation);
  portfolio.depositCash(200);
  try {
    portfolio.withdrawCash(100);
  } catch(e) {
    console.error((e as Error).message);
  }
  const result = portfolio.rebalance(prices);
  console.log('Rebalance Orders:', result.orders);
  if (result.warnings.length > 0) {
    console.warn('Warnings:', result.warnings);
  }
}
