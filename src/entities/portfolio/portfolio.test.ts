import { describe, expect, test } from '@jest/globals';
import {
  CASH_SYMBOL,
  ERR_BUY_INSUFFICIENT_FUNDS,
  ERR_BUY_PRICE,
  ERR_BUY_QUANTITY,
  ERR_INSUFFICIENT_CASH,
  ERR_SELL_PRICE,
  ERR_SELL_QUANTITY,
  ERR_SELL_UNITS,
} from '../../constants';
import { Holdings, Portfolio, Prices } from './portfolio';
import { OrderAction } from '../../enums';

function computeTotalValue(holdings: Holdings, prices: Prices): number {
  return Object.entries(holdings).reduce(
    (total, [symbol, quantity]) => total + quantity * (prices[symbol] ?? 0),
    0,
  );
}

function allocationShare(holdings: Holdings, prices: Prices, symbol: string): number {
  const totalValue = computeTotalValue(holdings, prices);
  if (totalValue === 0) {
    return 0;
  }

  return ((holdings[symbol] ?? 0) * (prices[symbol] ?? 0)) / totalValue;
}

describe('Portfolio - atomic methods', () => {
  test('deposits and withdraws cash in a simple state', () => {
    const portfolio = new Portfolio({ [CASH_SYMBOL]: 50 }, { [CASH_SYMBOL]: 1 });

    portfolio.depositCash(100);
    expect(portfolio.getHoldings()[CASH_SYMBOL]).toBe(150);

    portfolio.withdrawCash(10);
    expect(portfolio.getHoldings()[CASH_SYMBOL]).toBe(140);
  });

  test('throws when withdrawing more cash than available', () => {
    const portfolio = new Portfolio({ [CASH_SYMBOL]: 20 }, { [CASH_SYMBOL]: 1 });

    expect(() => portfolio.withdrawCash(25)).toThrow(ERR_INSUFFICIENT_CASH);
  });

  test('updates positions and cash when buying and selling assets', () => {
    const portfolio = new Portfolio({ AAPL: 1, [CASH_SYMBOL]: 500 }, { AAPL: 1 });

    portfolio.buyAsset('AAPL', 2, 100);
    expect(portfolio.getHoldings().AAPL).toBe(3);
    expect(portfolio.getHoldings()[CASH_SYMBOL]).toBe(300);

    portfolio.sellAsset('AAPL', 0.5, 100);
    expect(portfolio.getHoldings().AAPL).toBe(2.5);
    expect(portfolio.getHoldings()[CASH_SYMBOL]).toBe(350);
  });

  test('throws when buying without enough funds', () => {
    const portfolio = new Portfolio({ [CASH_SYMBOL]: 10 }, { AAPL: 1 });

    expect(() => portfolio.buyAsset('AAPL', 5, 3)).toThrow(ERR_BUY_INSUFFICIENT_FUNDS);
  });

  test('throws when selling more units than currently held', () => {
    const portfolio = new Portfolio({ AAPL: 1, [CASH_SYMBOL]: 300 }, { AAPL: 1 });

    expect(() => portfolio.sellAsset('AAPL', 2, 100)).toThrow(ERR_SELL_UNITS);
  });

  test('rejects invalid quantity and price values for buy/sell operations', () => {
    const portfolio = new Portfolio({ [CASH_SYMBOL]: 100 }, { [CASH_SYMBOL]: 1 });

    expect(() => portfolio.buyAsset('AAPL', 0, 100)).toThrow(ERR_BUY_QUANTITY);
    expect(() => portfolio.buyAsset('AAPL', 1, 0)).toThrow(ERR_BUY_PRICE);
    expect(() => portfolio.sellAsset('AAPL', 0, 100)).toThrow(ERR_SELL_QUANTITY);
    expect(() => portfolio.sellAsset('AAPL', 1, 0)).toThrow(ERR_SELL_PRICE);
  });
});

describe('Portfolio - rebalance', () => {
  const prices: Prices = { AAPL: 100, MSFT: 50, [CASH_SYMBOL]: 1 };

  test('returns no orders when already balanced', () => {
    const holdings: Holdings = { AAPL: 4, MSFT: 6, [CASH_SYMBOL]: 300 };
    const allocation = { AAPL: 0.4, MSFT: 0.3, [CASH_SYMBOL]: 0.3 };
    const portfolio = new Portfolio(holdings, allocation);

    const result = portfolio.rebalance(prices);

    expect(result.orders).toHaveLength(0);
    expect(result.before).toEqual(result.after);
    expect(result.warnings).toHaveLength(0);
  });

  test('recommends buy and sell orders to reach target allocation', () => {
    const holdings: Holdings = { AAPL: 1, MSFT: 12, [CASH_SYMBOL]: 0 };
    const allocation = { AAPL: 0.5, MSFT: 0.5, [CASH_SYMBOL]: 0 };
    const portfolio = new Portfolio(holdings, allocation);

    const result = portfolio.rebalance(prices);

    expect(result.orders).toEqual([
      { symbol: 'AAPL', action: OrderAction.BUY, quantity: 2.5 },
      { symbol: 'MSFT', action: OrderAction.SELL, quantity: 5 },
    ]);
    expect(allocationShare(result.after, prices, 'AAPL')).toBeCloseTo(0.5, 3);
    expect(allocationShare(result.after, prices, 'MSFT')).toBeCloseTo(0.5, 3);
    expect(allocationShare(result.after, prices, CASH_SYMBOL)).toBeCloseTo(0, 3);
    expect(result.warnings).toHaveLength(0);
  });

  test('liquidates positions for assets with zero allocation', () => {
    const holdings: Holdings = { AAPL: 3, MSFT: 2, [CASH_SYMBOL]: 200 };
    const allocation = { AAPL: 1, [CASH_SYMBOL]: 0 };
    const portfolio = new Portfolio(holdings, allocation);

    const result = portfolio.rebalance(prices);

    expect(result.orders).toEqual([
      { symbol: 'AAPL', action: OrderAction.BUY, quantity: 3 },
      { symbol: 'MSFT', action: OrderAction.SELL, quantity: 2 },
    ]);
    expect(result.after.MSFT).toBeCloseTo(0, 6);
    expect(allocationShare(result.after, prices, 'AAPL')).toBeCloseTo(1, 3);
    expect(result.warnings).toHaveLength(0);
  });

  test('warns and skips assets with missing prices', () => {
    const holdings: Holdings = { AAPL: 2, MSFT: 1, [CASH_SYMBOL]: 300 };
    const allocation = { AAPL: 0.5, MSFT: 0.3, [CASH_SYMBOL]: 0.2 };
    const incompletePrices: Prices = { AAPL: 100, [CASH_SYMBOL]: 1 };
    const portfolio = new Portfolio(holdings, allocation);

    const result = portfolio.rebalance(incompletePrices);

    expect(result.orders.find((order) => order.symbol === 'MSFT')).toBeUndefined();
    expect(result.warnings.some((warning) => warning.includes('MSFT'))).toBe(true);
  });

  test('warns when allocation does not sum to 100%', () => {
    const holdings: Holdings = { AAPL: 1, [CASH_SYMBOL]: 100 };
    const allocation = { AAPL: 0.3, [CASH_SYMBOL]: 0.6 };
    const portfolio = new Portfolio(holdings, allocation);

    const result = portfolio.rebalance(prices);

    expect(result.warnings.find((warning) => warning.includes('100%'))).toBeDefined();
  });
});
