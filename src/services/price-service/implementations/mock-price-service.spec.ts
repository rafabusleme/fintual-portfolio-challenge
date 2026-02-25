import { describe, expect, it, jest } from '@jest/globals';
import { MockPriceService } from './mock-price-service';

describe('MockPriceService', () => {
  it('returns current price for a symbol', async () => {
    const service = new MockPriceService();

    await expect(service.getCurrentPrice('AAPL')).resolves.toBe(150);
  });

  it('throws when symbol does not have current price', async () => {
    const service = new MockPriceService();

    await expect(service.getCurrentPrice('UNKNOWN')).rejects.toThrow(
      'Missing price for symbol UNKNOWN',
    );
  });

  it('throws when symbol price is invalid', async () => {
    const service = new MockPriceService({ TSLA: 0 });

    await expect(service.getCurrentPrice('TSLA')).rejects.toThrow('Missing price for symbol TSLA');
  });

  it('returns current prices for a list of symbols', async () => {
    const getCurrentPriceSpy = jest.fn(async (symbol: string) => {
      const prices: Record<string, number> = { AAPL: 180, MSFT: 400, USD: 1 };
      const price = prices[symbol];
      if (price === undefined) {
        throw new Error(`Missing price for symbol ${symbol}`);
      }
      return price;
    });
    const service = new MockPriceService();
    service.getCurrentPrice = getCurrentPriceSpy;

    const prices = await service.getCurrentPrices(['AAPL', 'MSFT', 'USD']);

    expect(prices).toEqual({
      AAPL: 180,
      MSFT: 400,
      USD: 1,
    });
    expect(getCurrentPriceSpy).toHaveBeenNthCalledWith(1, 'AAPL');
    expect(getCurrentPriceSpy).toHaveBeenNthCalledWith(2, 'MSFT');
    expect(getCurrentPriceSpy).toHaveBeenNthCalledWith(3, 'USD');
  });
});
