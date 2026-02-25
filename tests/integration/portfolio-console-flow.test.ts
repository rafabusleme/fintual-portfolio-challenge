import { afterEach, describe, expect, it } from '@jest/globals';
import { Portfolio, PortfolioConsole } from '@domain/entities';
import { CLI_MESSAGES } from '@domain/constants';
import { CLICommand } from '@domain/enums';
import { ConsoleCaptureFake } from '../mocks/console-capture.mocks';
import { PriceServiceFake } from '../mocks/price-service.mocks';

describe('Integration - Portfolio Console Flow', () => {
  let consoleCapture: ConsoleCaptureFake;

  afterEach(() => {
    if (consoleCapture) {
      consoleCapture.restore();
    }
  });

  it('prints initial screen with status and help', async () => {
    consoleCapture = new ConsoleCaptureFake();

    const portfolio = new Portfolio(
      { AAPL: 1, MSFT: 1, USD: 100 },
      { AAPL: 0.4, MSFT: 0.4, USD: 0.2 },
    );
    const priceService = new PriceServiceFake({ prices: { AAPL: 100, MSFT: 200, USD: 1 } });
    const service = new PortfolioConsole(portfolio, priceService);

    await service.printInitialScreen();

    expect(
      consoleCapture.hasLogMatching((call) => call[0] === CLI_MESSAGES.CURRENT_PORTFOLIO_TITLE),
    ).toBe(true);
    expect(consoleCapture.hasLogMatching((call) => call[0] === CLI_MESSAGES.HELP_TEXT)).toBe(true);
    expect(consoleCapture.getTables().length).toBeGreaterThan(0);
  });

  it('prints status with 2-decimal total and table', async () => {
    consoleCapture = new ConsoleCaptureFake();

    const portfolio = new Portfolio(
      { AAPL: 2, MSFT: 1, USD: 10 },
      { AAPL: 0.5, MSFT: 0.4, USD: 0.1 },
    );
    const priceService = new PriceServiceFake({ prices: { AAPL: 100, MSFT: 200, USD: 1 } });
    const service = new PortfolioConsole(portfolio, priceService);

    const result = await service.execute(CLICommand.STATUS, []);

    expect(result.shouldExit).toBe(false);
    expect(consoleCapture.getTables().length).toBe(1);
    expect(
      consoleCapture.hasLogMatching(
        (call) => call[0] === CLI_MESSAGES.TOTAL_USD_LABEL && call[1] === '410.00',
      ),
    ).toBe(true);
  });

  it('handles valid and invalid deposits', async () => {
    consoleCapture = new ConsoleCaptureFake();

    const portfolio = new Portfolio(
      { AAPL: 1, MSFT: 1, USD: 100 },
      { AAPL: 0.4, MSFT: 0.4, USD: 0.2 },
    );
    const priceService = new PriceServiceFake({ prices: { AAPL: 100, MSFT: 200, USD: 1 } });
    const service = new PortfolioConsole(portfolio, priceService);

    await service.execute(CLICommand.DEPOSIT, ['50']);
    await service.execute(CLICommand.DEPOSIT, ['abc']);

    expect(portfolio.getHoldings().USD).toBe(150);
    expect(consoleCapture.hasLogMatching((call) => call[0] === 'Deposited 50 USD.')).toBe(true);
    expect(consoleCapture.hasLogMatching((call) => call[0] === CLI_MESSAGES.INVALID_AMOUNT)).toBe(
      true,
    );
  });

  it('handles valid and invalid withdrawals including insufficient cash', async () => {
    consoleCapture = new ConsoleCaptureFake();

    const portfolio = new Portfolio(
      { AAPL: 1, MSFT: 1, USD: 100 },
      { AAPL: 0.4, MSFT: 0.4, USD: 0.2 },
    );
    const priceService = new PriceServiceFake({ prices: { AAPL: 100, MSFT: 200, USD: 1 } });
    const service = new PortfolioConsole(portfolio, priceService);

    await service.execute(CLICommand.WITHDRAW, ['25']);
    await service.execute(CLICommand.WITHDRAW, ['0']);
    await service.execute(CLICommand.WITHDRAW, ['500']);

    expect(portfolio.getHoldings().USD).toBe(75);
    expect(consoleCapture.hasLogMatching((call) => call[0] === 'Withdrew 25 USD.')).toBe(true);
    expect(consoleCapture.hasLogMatching((call) => call[0] === CLI_MESSAGES.INVALID_AMOUNT)).toBe(
      true,
    );
    expect(
      consoleCapture.hasLogMatching((call) => call[0] === 'Insufficient cash to withdraw.'),
    ).toBe(true);
  });

  it('prints allocation, help, unknown command and exit behavior', async () => {
    consoleCapture = new ConsoleCaptureFake();

    const portfolio = new Portfolio(
      { AAPL: 1, MSFT: 1, USD: 100 },
      { AAPL: 0.4, MSFT: 0.4, USD: 0.2 },
    );
    const priceService = new PriceServiceFake({ prices: { AAPL: 100, MSFT: 200, USD: 1 } });
    const service = new PortfolioConsole(portfolio, priceService);

    const allocationResult = await service.execute(CLICommand.ALLOCATION, []);
    await service.execute(CLICommand.HELP, []);
    const unknownResult = await service.execute('unknown', []);
    const exitResult = await service.execute(CLICommand.EXIT, []);

    expect(allocationResult.shouldExit).toBe(false);
    expect(unknownResult.shouldExit).toBe(false);
    expect(exitResult.shouldExit).toBe(true);
    expect(consoleCapture.hasLogMatching((call) => call[0] === 'AAPL: 40.00%')).toBe(true);
    expect(consoleCapture.hasLogMatching((call) => call[0] === CLI_MESSAGES.HELP_TEXT)).toBe(true);
    expect(consoleCapture.hasLogMatching((call) => call[0] === CLI_MESSAGES.UNKNOWN_COMMAND)).toBe(
      true,
    );
  });

  it('rebalances successfully, prints sections and does not apply orders', async () => {
    consoleCapture = new ConsoleCaptureFake();

    const portfolio = new Portfolio(
      { AAPL: 0, MSFT: 4, USD: 400 },
      { AAPL: 0.5, MSFT: 0.3, USD: 0.2 },
    );
    const priceService = new PriceServiceFake({ prices: { AAPL: 100, MSFT: 100, USD: 1 } });
    const service = new PortfolioConsole(portfolio, priceService);

    const holdingsBefore = portfolio.getHoldings();
    const result = await service.execute(CLICommand.REBALANCE, []);

    expect(result.shouldExit).toBe(false);
    expect(consoleCapture.hasLogMatching((call) => call[0] === CLI_MESSAGES.BEFORE_TITLE)).toBe(
      true,
    );
    expect(consoleCapture.hasLogMatching((call) => call[0] === CLI_MESSAGES.AFTER_TITLE)).toBe(
      true,
    );
    expect(consoleCapture.hasLogMatching((call) => call[0] === CLI_MESSAGES.ORDERS_TITLE)).toBe(
      true,
    );
    expect(portfolio.getHoldings()).toEqual(holdingsBefore);
    expect(priceService.getCurrentPriceCalls.length).toBe(0);
  });

  it('rebalance-apply executes orders after plan generation', async () => {
    consoleCapture = new ConsoleCaptureFake();

    const portfolio = new Portfolio(
      { AAPL: 0, MSFT: 4, USD: 400 },
      { AAPL: 0.5, MSFT: 0.3, USD: 0.2 },
    );
    const priceService = new PriceServiceFake({ prices: { AAPL: 100, MSFT: 100, USD: 1 } });
    const service = new PortfolioConsole(portfolio, priceService);

    const result = await service.execute(CLICommand.REBALANCE_APPLY, []);

    expect(result.shouldExit).toBe(false);
    expect(portfolio.getHoldings().AAPL).toBeGreaterThan(0);
    expect(priceService.getCurrentPriceCalls.length).toBeGreaterThan(0);
  });

  it('prints rebalance warnings when allocation is invalid', async () => {
    consoleCapture = new ConsoleCaptureFake();

    const portfolio = new Portfolio(
      { AAPL: 2, MSFT: 1, USD: 100 },
      { AAPL: 0.5, MSFT: 0.2, USD: 0.2 },
    );
    const priceService = new PriceServiceFake({ prices: { AAPL: 100, MSFT: 100, USD: 1 } });
    const service = new PortfolioConsole(portfolio, priceService);

    await service.execute(CLICommand.REBALANCE_APPLY, []);

    expect(consoleCapture.hasLogMatching((call) => call[0] === CLI_MESSAGES.WARNINGS_LABEL)).toBe(
      true,
    );
  });

  it('continues processing rebalance orders after one order fails', async () => {
    consoleCapture = new ConsoleCaptureFake();

    const portfolio = new Portfolio(
      { AAPL: 0, MSFT: 4, TSLA: 4, USD: 1000 },
      { AAPL: 0.4, MSFT: 0.3, TSLA: 0.3, USD: 0 },
    );
    const priceService = new PriceServiceFake({
      prices: { AAPL: 100, MSFT: 100, TSLA: 100, USD: 1 },
      failOnSymbols: { AAPL: new Error('Injected order failure') },
    });
    const service = new PortfolioConsole(portfolio, priceService);

    await service.execute(CLICommand.REBALANCE_APPLY, []);

    expect(
      consoleCapture.hasLogMatching(
        (call) => typeof call[0] === 'string' && String(call[0]).includes('Error processing order'),
      ),
    ).toBe(true);
    expect(portfolio.getHoldings().MSFT).toBeGreaterThan(4);
  });

  it('rejects rebalance when current prices fail before order generation', async () => {
    consoleCapture = new ConsoleCaptureFake();

    const portfolio = new Portfolio({ AAPL: 1, USD: 100 }, { AAPL: 0.8, USD: 0.2 });
    const priceService = new PriceServiceFake({
      prices: { AAPL: 100, USD: 1 },
      failOnGetCurrentPrices: new Error('Market data unavailable'),
    });
    const service = new PortfolioConsole(portfolio, priceService);

    await expect(service.execute(CLICommand.REBALANCE, [])).rejects.toThrow(
      'Market data unavailable',
    );
  });

  it('requests rebalance prices with union of holdings and allocation symbols without duplicates', async () => {
    consoleCapture = new ConsoleCaptureFake();

    const portfolio = new Portfolio({ AAPL: 1, USD: 100 }, { AAPL: 0.4, MSFT: 0.4, USD: 0.2 });
    const priceService = new PriceServiceFake({ prices: { AAPL: 100, MSFT: 100, USD: 1 } });
    const service = new PortfolioConsole(portfolio, priceService);

    await service.execute(CLICommand.REBALANCE, []);

    expect(priceService.getCurrentPricesCalls).toHaveLength(1);
    expect(priceService.getCurrentPricesCalls[0]).toEqual(['AAPL', 'USD', 'MSFT']);
  });
});
