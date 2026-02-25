import {
  CASH_SYMBOL,
  FLOAT_TOLERANCE,
  ERR_DEPOSIT_AMOUNT,
  ERR_WITHDRAW_AMOUNT,
  ERR_INSUFFICIENT_CASH,
  ERR_BUY_QUANTITY,
  ERR_BUY_PRICE,
  ERR_BUY_INSUFFICIENT_FUNDS,
  ERR_SELL_QUANTITY,
  ERR_SELL_PRICE,
  ERR_SELL_UNITS,
} from '../../constants';
import { OrderAction } from '../../enums';

export type Holdings = Record<string, number>;
export type Allocation = Record<string, number>;
export type Prices = Record<string, number>;

export interface RebalanceOrder {
  symbol: string;
  action: OrderAction;
  quantity: number;
}

export interface RebalanceResult {
  before: Holdings;
  after: Holdings;
  orders: RebalanceOrder[];
  warnings: string[];
}

export class Portfolio {
  private readonly holdings: Holdings;
  private readonly allocation: Allocation;

  public constructor(holdings: Holdings, allocation: Allocation) {
    this.holdings = { ...holdings };
    this.allocation = { ...allocation };
  }

  public getHoldings(): Holdings {
    return { ...this.holdings };
  }

  public getAllocation(): Allocation {
    return { ...this.allocation };
  }

  public depositCash(amount: number): void {
    this.assertPositiveFinite(amount, ERR_DEPOSIT_AMOUNT);
    this.holdings[CASH_SYMBOL] = (this.holdings[CASH_SYMBOL] ?? 0) + amount;
  }

  public withdrawCash(amount: number): void {
    this.assertPositiveFinite(amount, ERR_WITHDRAW_AMOUNT);
    const currentCash = this.getHolding(CASH_SYMBOL);
    if (amount > currentCash + FLOAT_TOLERANCE) {
      throw new Error(ERR_INSUFFICIENT_CASH);
    }
    this.holdings[CASH_SYMBOL] = currentCash - amount;
  }

  public buyAsset(symbol: string, quantity: number, price: number): void {
    this.assertPositiveFinite(quantity, ERR_BUY_QUANTITY);
    this.assertPositiveFinite(price, ERR_BUY_PRICE);

    const cost = quantity * price;
    const cashAvailable = this.getHolding(CASH_SYMBOL);
    if (cost > cashAvailable + FLOAT_TOLERANCE) {
      throw new Error(ERR_BUY_INSUFFICIENT_FUNDS);
    }

    this.holdings[symbol] = this.getHolding(symbol) + quantity;
    this.holdings[CASH_SYMBOL] = cashAvailable - cost;
  }

  public sellAsset(symbol: string, quantity: number, price: number): void {
    this.assertPositiveFinite(quantity, ERR_SELL_QUANTITY);
    this.assertPositiveFinite(price, ERR_SELL_PRICE);

    const currentQuantity = this.getHolding(symbol);
    if (quantity > currentQuantity + FLOAT_TOLERANCE) {
      throw new Error(ERR_SELL_UNITS);
    }

    this.holdings[symbol] = currentQuantity - quantity;
    this.holdings[CASH_SYMBOL] = this.getHolding(CASH_SYMBOL) + quantity * price;
  }

  public rebalance(prices: Prices): RebalanceResult {
    const warnings: string[] = [];
    this.pushAllocationWarningIfNeeded(warnings);

    const symbols = this.buildSymbolUniverse();
    const before = this.buildBeforeHoldings(symbols);
    const totalValue = this.computeTotalValue(before, prices);
    const after = this.buildTargetHoldings(symbols, prices, totalValue, warnings);
    const orders = this.buildOrders(symbols, before, after);

    return { before, after, orders, warnings };
  }

  private assertPositiveFinite(value: number, errorMessage: string): void {
    if (!Number.isFinite(value) || value <= 0) {
      throw new Error(errorMessage);
    }
  }

  private getHolding(symbol: string): number {
    return this.holdings[symbol] ?? 0;
  }

  private getAllocationWeight(symbol: string): number {
    return this.allocation[symbol] ?? 0;
  }

  private pushAllocationWarningIfNeeded(warnings: string[]): void {
    const allocationSum = Object.values(this.allocation).reduce(
      (total, weight) => total + weight,
      0,
    );

    if (Math.abs(allocationSum - 1) > FLOAT_TOLERANCE) {
      warnings.push(`Target allocations sum to ${(allocationSum * 100).toFixed(2)}%, not 100%.`);
    }
  }

  private buildSymbolUniverse(): string[] {
    return Object.keys({ ...this.holdings, ...this.allocation });
  }

  private buildBeforeHoldings(symbols: string[]): Holdings {
    const before: Holdings = {};
    for (const symbol of symbols) {
      before[symbol] = this.getHolding(symbol);
    }
    return before;
  }

  private computeTotalValue(holdings: Holdings, prices: Prices): number {
    return Object.entries(holdings).reduce(
      (total, [symbol, quantity]) => total + quantity * (prices[symbol] ?? 0),
      0,
    );
  }

  private buildTargetHoldings(
    symbols: string[],
    prices: Prices,
    totalValue: number,
    warnings: string[],
  ): Holdings {
    const after: Holdings = {};

    for (const symbol of symbols) {
      const price = prices[symbol];
      if (price === undefined || price <= 0) {
        warnings.push(`Missing price for asset ${symbol}, skipping.`);
        continue;
      }

      const targetValue = totalValue * this.getAllocationWeight(symbol);
      after[symbol] = +(targetValue / price);
    }

    return after;
  }

  private buildOrders(symbols: string[], before: Holdings, after: Holdings): RebalanceOrder[] {
    const orders: RebalanceOrder[] = [];

    for (const symbol of symbols) {
      if (symbol === CASH_SYMBOL || !(symbol in after)) {
        continue;
      }

      const quantityDelta = after[symbol] - before[symbol];
      if (Math.abs(quantityDelta) <= FLOAT_TOLERANCE) {
        continue;
      }

      orders.push({
        symbol,
        action: quantityDelta > 0 ? OrderAction.BUY : OrderAction.SELL,
        quantity: Math.abs(+quantityDelta.toFixed(6)),
      });
    }

    return orders;
  }
}
