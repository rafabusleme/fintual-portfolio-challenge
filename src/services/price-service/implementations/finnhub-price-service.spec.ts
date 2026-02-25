import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { FinnhubPriceService } from './finnhub-price-service';

describe('FinnhubPriceService', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    jest.useRealTimers();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('returns quote current price from finnhub', async () => {
    const fetchMock = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ c: 185.42 }),
    }));
    globalThis.fetch = fetchMock as unknown as typeof globalThis.fetch;

    const service = new FinnhubPriceService({ apiKey: 'test-key', timeoutMs: 5000 });
    const price = await service.getCurrentPrice('AAPL');

    expect(price).toBe(185.42);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://finnhub.io/api/v1/quote?symbol=AAPL',
      expect.objectContaining({
        signal: expect.any(Object),
        headers: {
          'X-Finnhub-Token': 'test-key',
        },
      }),
    );
  });

  it('returns USD price as 1 without calling finnhub', async () => {
    const fetchMock = jest.fn();
    globalThis.fetch = fetchMock as unknown as typeof globalThis.fetch;

    const service = new FinnhubPriceService({ apiKey: 'test-key', timeoutMs: 5000 });
    const price = await service.getCurrentPrice('USD');

    expect(price).toBe(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws when finnhub responds with non-2xx status', async () => {
    const fetchMock = jest.fn(async () => ({ ok: false, status: 401, json: async () => ({}) }));
    globalThis.fetch = fetchMock as unknown as typeof globalThis.fetch;

    const service = new FinnhubPriceService({ apiKey: 'test-key', timeoutMs: 5000 });
    await expect(service.getCurrentPrice('AAPL')).rejects.toThrow(
      'Finnhub request failed for symbol AAPL with status 401',
    );
  });

  it('throws when quote current price is missing or invalid', async () => {
    const service = new FinnhubPriceService({ apiKey: 'test-key', timeoutMs: 5000 });

    const cases = [{ c: 0 }, { c: Number.NaN }, {}, { c: 'abc' }];
    for (const payload of cases) {
      const fetchMock = jest.fn(async () => ({ ok: true, status: 200, json: async () => payload }));
      globalThis.fetch = fetchMock as unknown as typeof globalThis.fetch;
      await expect(service.getCurrentPrice('TSLA')).rejects.toThrow(
        'Missing price for symbol TSLA',
      );
    }
  });

  it('throws timeout error when request exceeds configured timeout', async () => {
    jest.useFakeTimers();

    const fetchMock = jest.fn((_url: string, init?: { signal?: AbortSignal }) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      });
    });
    globalThis.fetch = fetchMock as unknown as typeof globalThis.fetch;

    const service = new FinnhubPriceService({ apiKey: 'test-key', timeoutMs: 5000 });
    const pending = service.getCurrentPrice('MSFT');

    jest.advanceTimersByTime(5000);

    await expect(pending).rejects.toThrow('timeout');
  });
});
