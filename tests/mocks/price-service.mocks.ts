export interface PriceServiceFakeConfig {
  prices: Record<string, number>;
  failOnGetCurrentPrices?: Error;
  failOnSymbols?: Record<string, Error>;
}

export class PriceServiceFake {
  public readonly getCurrentPriceCalls: string[] = [];
  public readonly getCurrentPricesCalls: string[][] = [];

  private readonly prices: Record<string, number>;
  private readonly failOnGetCurrentPrices?: Error;
  private readonly failOnSymbols: Record<string, Error>;

  public constructor(config: PriceServiceFakeConfig) {
    this.prices = { ...config.prices };
    this.failOnGetCurrentPrices = config.failOnGetCurrentPrices;
    this.failOnSymbols = { ...(config.failOnSymbols ?? {}) };
  }

  public async getCurrentPrice(symbol: string): Promise<number> {
    this.getCurrentPriceCalls.push(symbol);

    const forcedError = this.failOnSymbols[symbol];
    if (forcedError) {
      throw forcedError;
    }

    const price = this.prices[symbol];
    if (!Number.isFinite(price) || price <= 0) {
      throw new Error(`Missing price for symbol ${symbol}`);
    }

    return price;
  }

  public async getCurrentPrices(symbols: string[]): Promise<Record<string, number>> {
    this.getCurrentPricesCalls.push([...symbols]);

    if (this.failOnGetCurrentPrices) {
      throw this.failOnGetCurrentPrices;
    }

    const currentPrices: Record<string, number> = {};
    for (const symbol of symbols) {
      const configuredPrice = this.prices[symbol];
      if (configuredPrice !== undefined) {
        currentPrices[symbol] = configuredPrice;
      }
    }

    return currentPrices;
  }
}
