import { describe, expect, it } from '@jest/globals';
import { Portfolio, type Holdings, type Prices, Cash, Stock } from '@domain/entities';
import { CASH_SYMBOL, ERR_BUY_INSUFFICIENT_FUNDS, ERR_SELL_UNITS } from '@domain/constants';

function computeTotalValue(holdings: Holdings, prices: Prices): number {
  return Object.entries(holdings).reduce(
    (total, [symbol, quantity]) => total + quantity * (prices[symbol] ?? 0),
    0,
  );
}

function shareFor(holdings: Holdings, prices: Prices, symbol: string): number {
  const totalValue = computeTotalValue(holdings, prices);
  if (totalValue === 0) {
    return 0;
  }

  return ((holdings[symbol] ?? 0) * (prices[symbol] ?? 0)) / totalValue;
}

describe('Integration - Portfolio Domain Flow', () => {
  it('runs a realistic cycle and converges to target allocation on rebalance', () => {
    const portfolio = new Portfolio(
      { AAPL: 1, MSFT: 1, [CASH_SYMBOL]: 1000 },
      { AAPL: 0.4, MSFT: 0.4, [CASH_SYMBOL]: 0.2 },
    );

    portfolio.depositCash(200);
    portfolio.buyAsset('AAPL', 2, 100);
    portfolio.sellAsset('MSFT', 0.5, 200);
    portfolio.withdrawCash(150);

    const prices: Prices = { AAPL: 100, MSFT: 200, [CASH_SYMBOL]: 1 };
    const result = portfolio.rebalance(prices);

    expect(result.orders.length).toBeGreaterThan(0);
    expect(result.orders.every((order) => order.symbol !== CASH_SYMBOL)).toBe(true);
    expect(shareFor(result.after, prices, 'AAPL')).toBeCloseTo(0.4, 3);
    expect(shareFor(result.after, prices, 'MSFT')).toBeCloseTo(0.4, 3);
    expect(shareFor(result.after, prices, CASH_SYMBOL)).toBeCloseTo(0.2, 3);
    expect(result.warnings).toHaveLength(0);
  });

  it('keeps holdings unchanged when rebalance only computes a plan', () => {
    const portfolio = new Portfolio(
      { AAPL: 1, MSFT: 12, [CASH_SYMBOL]: 0 },
      { AAPL: 0.5, MSFT: 0.5, [CASH_SYMBOL]: 0 },
    );
    const beforeHoldings = portfolio.getHoldings();

    portfolio.rebalance({ AAPL: 100, MSFT: 50, [CASH_SYMBOL]: 1 });

    expect(portfolio.getHoldings()).toEqual(beforeHoldings);
  });

  it('creates a sell order when an asset has zero target allocation', () => {
    const portfolio = new Portfolio(
      { AAPL: 2, MSFT: 3, [CASH_SYMBOL]: 200 },
      { AAPL: 1, MSFT: 0, [CASH_SYMBOL]: 0 },
    );

    const result = portfolio.rebalance({ AAPL: 100, MSFT: 100, [CASH_SYMBOL]: 1 });

    expect(
      result.orders.find((order) => order.symbol === 'MSFT' && order.action === 'SELL'),
    ).toBeDefined();
    expect(result.after.MSFT).toBeCloseTo(0, 8);
  });

  it('warns when allocation does not sum to 100%', () => {
    const portfolio = new Portfolio(
      { AAPL: 1, [CASH_SYMBOL]: 100 },
      { AAPL: 0.3, [CASH_SYMBOL]: 0.6 },
    );

    const result = portfolio.rebalance({ AAPL: 100, [CASH_SYMBOL]: 1 });

    expect(result.warnings.some((warning) => warning.includes('not 100%'))).toBe(true);
  });

  it('warns and skips symbols with missing or invalid prices', () => {
    const portfolio = new Portfolio(
      { AAPL: 2, MSFT: 1, TSLA: 1, [CASH_SYMBOL]: 200 },
      { AAPL: 0.4, MSFT: 0.3, TSLA: 0.2, [CASH_SYMBOL]: 0.1 },
    );

    const result = portfolio.rebalance({ AAPL: 100, TSLA: 0, [CASH_SYMBOL]: 1 });

    expect(result.orders.some((order) => order.symbol === 'MSFT')).toBe(false);
    expect(result.orders.some((order) => order.symbol === 'TSLA')).toBe(false);
    expect(result.warnings.some((warning) => warning.includes('MSFT'))).toBe(true);
    expect(result.warnings.some((warning) => warning.includes('TSLA'))).toBe(true);
  });

  it('returns no orders when portfolio is already balanced', () => {
    const prices: Prices = { AAPL: 100, MSFT: 200, [CASH_SYMBOL]: 1 };
    const portfolio = new Portfolio(
      { AAPL: 4, MSFT: 2, [CASH_SYMBOL]: 800 },
      { AAPL: 0.25, MSFT: 0.25, [CASH_SYMBOL]: 0.5 },
    );

    const result = portfolio.rebalance(prices);

    expect(result.orders).toEqual([]);
    expect(result.before).toEqual(result.after);
  });

  it('preserves operation validations inside integrated flows', () => {
    const portfolio = new Portfolio({ AAPL: 1, [CASH_SYMBOL]: 50 }, { AAPL: 1 });

    expect(() => portfolio.buyAsset('AAPL', 2, 50)).toThrow(ERR_BUY_INSUFFICIENT_FUNDS);
    expect(() => portfolio.sellAsset('AAPL', 2, 50)).toThrow(ERR_SELL_UNITS);
  });
});

describe('Integration - Asset Entities', () => {
  it('delegates stock price retrieval to price reader using symbol', async () => {
    const calls: string[] = [];
    const stock = new Stock('AAPL', 'Apple Inc.', {
      getCurrentPrice: async (symbol: string) => {
        calls.push(symbol);
        return 123.45;
      },
    });

    const price = await stock.getCurrentPrice();

    expect(price).toBe(123.45);
    expect(calls).toEqual(['AAPL']);
  });

  it('returns USD 1 for cash asset', async () => {
    const cash = new Cash(CASH_SYMBOL);

    await expect(cash.getCurrentPrice()).resolves.toBe(1);
  });
});
