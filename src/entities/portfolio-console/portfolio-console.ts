import { CLI_MESSAGES } from '../../constants';
import { CLICommand, OrderAction } from '../../enums';
import { PriceService } from '../../services';
import { Holdings, Portfolio, RebalanceResult } from '../portfolio/portfolio';

interface ExecutionResult {
  shouldExit: boolean;
}

type PriceProvider = Pick<PriceService, 'getCurrentPrice' | 'getCurrentPrices'>;

export class PortfolioConsole {
  private readonly portfolio: Portfolio;
  private readonly priceService: PriceProvider;

  public constructor(portfolio: Portfolio, priceService: PriceProvider) {
    this.portfolio = portfolio;
    this.priceService = priceService;
  }

  public async printInitialScreen(): Promise<void> {
    await this.printStatus();
    this.printHelp();
  }

  public async execute(command: CLICommand | string, args: string[]): Promise<ExecutionResult> {
    switch (command) {
      case CLICommand.STATUS:
        await this.printStatus();
        return { shouldExit: false };
      case CLICommand.DEPOSIT:
        await this.processDeposit(args);
        return { shouldExit: false };
      case CLICommand.WITHDRAW:
        await this.processWithdraw(args);
        return { shouldExit: false };
      case CLICommand.REBALANCE:
        await this.processRebalancePlan();
        return { shouldExit: false };
      case CLICommand.REBALANCE_APPLY:
        await this.processRebalanceApply();
        return { shouldExit: false };
      case CLICommand.ALLOCATION:
        this.printAllocation();
        return { shouldExit: false };
      case CLICommand.HELP:
        this.printHelp();
        return { shouldExit: false };
      case CLICommand.EXIT:
        return { shouldExit: true };
      default:
        console.log(CLI_MESSAGES.UNKNOWN_COMMAND);
        return { shouldExit: false };
    }
  }

  private async printStatus(): Promise<void> {
    const currentHoldings = this.portfolio.getHoldings();
    const symbols = Object.keys(currentHoldings);
    const prices = await this.priceService.getCurrentPrices(symbols);
    const total = this.computePortfolioValue(currentHoldings, prices);

    console.log(CLI_MESSAGES.CURRENT_PORTFOLIO_TITLE);
    console.table(currentHoldings);
    console.log(CLI_MESSAGES.TOTAL_USD_LABEL, total.toFixed(2));
  }

  private computePortfolioValue(holdings: Holdings, currentPrices: Record<string, number>): number {
    return Object.entries(holdings).reduce(
      (total, [symbol, quantity]) => total + quantity * (currentPrices[symbol] ?? 0),
      0,
    );
  }

  private printHelp(): void {
    console.log(CLI_MESSAGES.HELP_TEXT);
  }

  private parseAmount(input?: string): number | undefined {
    if (input === undefined) {
      return undefined;
    }

    const amount = Number.parseFloat(input);
    if (Number.isNaN(amount) || amount <= 0) {
      return undefined;
    }

    return amount;
  }

  private async processDeposit(args: string[]): Promise<void> {
    const amount = this.parseAmount(args[0]);
    if (amount === undefined) {
      console.log(CLI_MESSAGES.INVALID_AMOUNT);
      return;
    }

    try {
      this.portfolio.depositCash(amount);
      console.log(CLI_MESSAGES.DEPOSITED(amount));
      await this.printStatus();
    } catch (error) {
      console.log((error as Error).message);
    }
  }

  private async processWithdraw(args: string[]): Promise<void> {
    const amount = this.parseAmount(args[0]);
    if (amount === undefined) {
      console.log(CLI_MESSAGES.INVALID_AMOUNT);
      return;
    }

    try {
      this.portfolio.withdrawCash(amount);
      console.log(CLI_MESSAGES.WITHDREW(amount));
      await this.printStatus();
    } catch (error) {
      console.log((error as Error).message);
    }
  }

  private async applyOrder(symbol: string, action: OrderAction, quantity: number): Promise<void> {
    const price = await this.priceService.getCurrentPrice(symbol);
    if (action === OrderAction.BUY) {
      this.portfolio.buyAsset(symbol, quantity, price);
      return;
    }

    this.portfolio.sellAsset(symbol, quantity, price);
  }

  private printRebalanceResult({ before, after, orders, warnings }: RebalanceResult): void {
    console.log(CLI_MESSAGES.BEFORE_TITLE);
    console.table(before);
    console.log(CLI_MESSAGES.AFTER_TITLE);
    console.table(after);
    console.log(CLI_MESSAGES.ORDERS_TITLE);
    console.table(orders);

    if (warnings.length > 0) {
      console.log(CLI_MESSAGES.WARNINGS_LABEL, warnings.join('; '));
    }
  }

  private async buildRebalancePlan(): Promise<RebalanceResult> {
    const symbols = this.buildPriceSymbolsForRebalance();
    const prices = await this.priceService.getCurrentPrices(symbols);
    return this.portfolio.rebalance(prices);
  }

  private async processRebalancePlan(): Promise<void> {
    const plan = await this.buildRebalancePlan();
    this.printRebalanceResult(plan);
    console.log(CLI_MESSAGES.PLAN_READY);
  }

  private async processRebalanceApply(): Promise<void> {
    const plan = await this.buildRebalancePlan();
    this.printRebalanceResult(plan);

    for (const order of plan.orders) {
      try {
        await this.applyOrder(order.symbol, order.action, order.quantity);
      } catch (error) {
        console.log(
          CLI_MESSAGES.ORDER_ERROR(
            order.action,
            order.quantity,
            order.symbol,
            (error as Error).message,
          ),
        );
      }
    }
  }

  private printAllocation(): void {
    console.log(CLI_MESSAGES.TARGET_ALLOCATION_TITLE);
    const allocation = this.portfolio.getAllocation();
    for (const [symbol, weight] of Object.entries(allocation)) {
      console.log(`${symbol}: ${(weight * 100).toFixed(2)}%`);
    }
  }

  private buildPriceSymbolsForRebalance(): string[] {
    const holdingsSymbols = Object.keys(this.portfolio.getHoldings());
    const allocationSymbols = Object.keys(this.portfolio.getAllocation());
    return [...new Set([...holdingsSymbols, ...allocationSymbols])];
  }
}
