import { describe, expect, jest, test } from '@jest/globals';
import { Stock } from './stock';

describe('Stock Entity', () => {
  test('creates a stock with symbol, name and a delegated current price', async () => {
    const priceService = {
      getCurrentPrice: jest.fn(async () => 100),
    };
    const stock = new Stock('AAPL', 'Apple', priceService);

    expect(stock.symbol).toBe('AAPL');
    expect(stock.name).toBe('Apple');

    const price = await stock.getCurrentPrice();

    expect(price).toBe(100);
    expect(priceService.getCurrentPrice).toHaveBeenCalledWith('AAPL');
  });
});
