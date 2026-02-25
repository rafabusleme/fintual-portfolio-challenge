import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { CLICommand } from '../../enums';
import { Portfolio } from '../portfolio/portfolio';
import { PortfolioConsole } from './portfolio-console';

describe('PortfolioConsole', () => {
  const prices: Record<string, number> = { AAPL: 100, MSFT: 200, USD: 1 };
  const allocation = { AAPL: 0.4, MSFT: 0.4, USD: 0.2 };
  const holdings = { AAPL: 1, MSFT: 1, USD: 100 };

  let logSpy: jest.SpiedFunction<typeof console.log>;
  let tableSpy: jest.SpiedFunction<typeof console.table>;

  beforeEach(() => {
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    tableSpy = jest.spyOn(console, 'table').mockImplementation(() => undefined);
  });

  function buildPriceServiceMock() {
    return {
      getCurrentPrices: jest.fn(async (symbols: string[]) => {
        const resolved: Record<string, number> = {};
        for (const symbol of symbols) {
          if (prices[symbol] !== undefined) {
            resolved[symbol] = prices[symbol];
          }
        }
        return resolved;
      }),
      getCurrentPrice: jest.fn(async (symbol: string) => {
        const price = prices[symbol];
        if (price === undefined) {
          throw new Error(`Missing price for symbol ${symbol}`);
        }
        return price;
      }),
    };
  }

  it('prints status including total USD with 2 decimals', async () => {
    const portfolio = new Portfolio({ ...holdings }, { ...allocation });
    const priceService = buildPriceServiceMock();
    const service = new PortfolioConsole(portfolio, priceService);

    const result = await service.execute(CLICommand.STATUS, []);

    expect(result.shouldExit).toBe(false);
    expect(tableSpy).toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledWith('Total USD:', expect.stringMatching(/^\d+\.\d{2}$/));
  });

  it('deposits cash with valid amount', async () => {
    const portfolio = new Portfolio({ ...holdings }, { ...allocation });
    const priceService = buildPriceServiceMock();
    const service = new PortfolioConsole(portfolio, priceService);

    await service.execute(CLICommand.DEPOSIT, ['100']);

    expect(portfolio.getHoldings().USD).toBe(200);
    expect(logSpy).toHaveBeenCalledWith('Deposited 100 USD.');
  });

  it('prints unknown command for invalid input', async () => {
    const portfolio = new Portfolio({ ...holdings }, { ...allocation });
    const priceService = buildPriceServiceMock();
    const service = new PortfolioConsole(portfolio, priceService);

    const result = await service.execute('unknown', []);

    expect(result.shouldExit).toBe(false);
    expect(logSpy).toHaveBeenCalledWith('Unknown command. Type help for menu.');
  });

  it('returns shouldExit true for exit command', async () => {
    const portfolio = new Portfolio({ ...holdings }, { ...allocation });
    const priceService = buildPriceServiceMock();
    const service = new PortfolioConsole(portfolio, priceService);

    const result = await service.execute(CLICommand.EXIT, []);

    expect(result.shouldExit).toBe(true);
  });

  it('rebalance prints plan without mutating holdings', async () => {
    const portfolio = new Portfolio(
      { AAPL: 0, MSFT: 4, USD: 400 },
      { AAPL: 0.5, MSFT: 0.3, USD: 0.2 },
    );
    const priceService = buildPriceServiceMock();
    const service = new PortfolioConsole(portfolio, priceService);
    const before = portfolio.getHoldings();

    const result = await service.execute(CLICommand.REBALANCE, []);

    expect(result.shouldExit).toBe(false);
    expect(portfolio.getHoldings()).toEqual(before);
    expect(priceService.getCurrentPrice).not.toHaveBeenCalled();
  });

  it('rebalance-apply executes suggested orders and mutates holdings', async () => {
    const portfolio = new Portfolio(
      { AAPL: 0, MSFT: 4, USD: 1000 },
      { AAPL: 0.5, MSFT: 0.3, USD: 0.2 },
    );
    const priceService = buildPriceServiceMock();
    const service = new PortfolioConsole(portfolio, priceService);

    const result = await service.execute(CLICommand.REBALANCE_APPLY, []);

    expect(result.shouldExit).toBe(false);
    expect(portfolio.getHoldings().AAPL).toBeGreaterThan(0);
    expect(priceService.getCurrentPrice).toHaveBeenCalled();
  });
});
