import { PriceService } from '../price-service';
import { MOCK_PRICES_BY_SYMBOL } from './mocks/prices.mocks';

export class MockPriceService implements PriceService {
  private readonly prices: Record<string, number>;

  public constructor(prices: Record<string, number> = MOCK_PRICES_BY_SYMBOL) {
    this.prices = prices;
  }

  public async getCurrentPrice(symbol: string): Promise<number> {
    const price = this.prices[symbol];
    if (!Number.isFinite(price) || price <= 0) {
      throw new Error(`Missing price for symbol ${symbol}`);
    }

    return price;
  }

  public async getCurrentPrices(symbols: string[]): Promise<Record<string, number>> {
    const pricesArray = await Promise.all(symbols.map((symbol) => this.getCurrentPrice(symbol)));

    const currentPrices: Record<string, number> = {};
    symbols.forEach((symbol, idx) => {
      currentPrices[symbol] = pricesArray[idx];
    });

    return currentPrices;
  }
}
