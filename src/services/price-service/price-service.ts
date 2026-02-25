export interface PriceService {
  getCurrentPrice(symbol: string): Promise<number>;
  getCurrentPrices(symbols: string[]): Promise<Record<string, number>>;
}
