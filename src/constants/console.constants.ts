import type { Allocation, Holdings } from '../entities/portfolio/portfolio';

export const CLI_PROMPT = 'PORTFOLIO> ';

export const CLI_MESSAGES = {
  CURRENT_PORTFOLIO_TITLE: '\n--- Current Portfolio Holdings ---',
  TOTAL_USD_LABEL: 'Total USD:',
  HELP_TEXT: `\nAvailable commands:
  status               View portfolio status
  deposit <amount>     Inject cash USD
  withdraw <amount>    Withdraw cash USD
  rebalance            Generate and show rebalance plan only
  rebalance-apply      Generate plan and execute rebalance orders
  allocation           View target allocation
  help                 Show this menu
  exit                 Exit program`,
  INVALID_AMOUNT: 'Invalid amount.',
  DEPOSITED: (amount: number) => `Deposited ${amount} USD.`,
  WITHDREW: (amount: number) => `Withdrew ${amount} USD.`,
  BEFORE_TITLE: '\n--- Before ---',
  AFTER_TITLE: '--- After ---',
  ORDERS_TITLE: '--- Orders ---',
  WARNINGS_LABEL: 'Warnings:',
  PLAN_READY: 'Plan generated. Run `rebalance-apply` to execute.',
  ORDER_ERROR: (action: string, quantity: number, symbol: string, errorMessage: string) =>
    `Error processing order (${action} ${quantity} ${symbol}): ${errorMessage}`,
  TARGET_ALLOCATION_TITLE: '\n--- Target allocation ---',
  UNKNOWN_COMMAND: 'Unknown command. Type help for menu.',
  BYE: 'Bye.',
};

export const DEFAULT_ASSETS_PRICES: Record<string, number> = {
  AAPL: 172.5,
  MSFT: 325.0,
  TSLA: 220.0,
  AMZN: 136.0,
  USD: 1,
};

export const DEFAULT_ALLOCATION: Allocation = {
  AAPL: 0.35,
  MSFT: 0.25,
  TSLA: 0.2,
  AMZN: 0.1,
  USD: 0.1,
};

export const DEFAULT_STARTING_HOLDINGS: Holdings = {
  AAPL: 2,
  MSFT: 1,
  TSLA: 0,
  AMZN: 0,
  USD: 500,
};
