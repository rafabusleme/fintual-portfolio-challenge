import { PriceService } from '../price-service';

interface FinnhubQuoteResponse {
  c?: unknown;
}

export interface FinnhubPriceServiceConfig {
  apiKey: string;
  baseUrl?: string;
  timeoutMs?: number;
}

const CASH_SYMBOL = 'USD';
const CASH_PRICE = 1;
const DEFAULT_TIMEOUT_MS = 5000;
const DEFAULT_BASE_URL = 'https://finnhub.io';
const FINNHUB_API_KEY_HEADER = 'X-Finnhub-Token';

/*
(rafabusleme): This implementation does't work yet but I uploaded it to show how can be several implementations of the PriceService interface. 
The idea is to have a FinnhubPriceService that fetches prices from the finnhub API and a MockPriceService that returns hardcoded prices for testing and development purposes without hitting the real API.
*/
export class FinnhubPriceService implements PriceService {
  private readonly apiKey: string;
  private readonly timeoutMs: number;
  private readonly baseUrl: string;

  public constructor({ apiKey, baseUrl, timeoutMs }: FinnhubPriceServiceConfig) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl ?? DEFAULT_BASE_URL;
    this.timeoutMs = timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  public async getCurrentPrice(symbol: string): Promise<number> {
    if (symbol === CASH_SYMBOL) {
      return CASH_PRICE;
    }

    const response = await this.fetchQuote(symbol);
    const price = response.c;

    if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) {
      throw new Error(`Missing price for symbol ${symbol}`);
    }

    return price;
  }

  public async getCurrentPrices(symbols: string[]): Promise<Record<string, number>> {
    const currentPrices: Record<string, number> = {};

    await Promise.all(
      symbols.map(async (symbol) => {
        currentPrices[symbol] = await this.getCurrentPrice(symbol);
      }),
    );

    return currentPrices;
  }

  private async fetchQuote(symbol: string): Promise<FinnhubQuoteResponse> {
    const quotePath = `/api/v1/quote?symbol=${encodeURIComponent(symbol)}`;
    return this.get<FinnhubQuoteResponse>(quotePath, symbol);
  }

  private async get<TResponse>(path: string, symbol: string): Promise<TResponse> {
    const controller = new AbortController();
    const timeoutHandle = globalThis.setTimeout(() => {
      controller.abort();
    }, this.timeoutMs);

    try {
      const url = this.buildUrl(path);
      console.log(`Fetching price for symbol ${symbol} from Finnhub...`);
      console.log(`Request URL: ${url}`);
      console.log(`Request Headers: ${JSON.stringify({ [FINNHUB_API_KEY_HEADER]: this.apiKey })}`);
      const response = await globalThis.fetch(url, {
        headers: {
          [FINNHUB_API_KEY_HEADER]: this.apiKey,
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(
          `Finnhub request failed for symbol ${symbol} with status ${response.status}`,
        );
      }

      return (await response.json()) as TResponse;
    } catch (error) {
      if (controller.signal.aborted) {
        throw new Error(`Finnhub request timeout for symbol ${symbol}`, { cause: error });
      }

      throw error;
    } finally {
      globalThis.clearTimeout(timeoutHandle);
    }
  }

  private buildUrl(path: string): string {
    return `${this.baseUrl}${path}`;
  }
}
