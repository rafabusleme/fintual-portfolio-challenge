# Fintual Portfolio Manager

TypeScript module to manage an investment portfolio and calculate rebalancing actions against a target allocation. It includes a CLI interface, isolated domain logic, and unit/integration tests.

## Project Description

The project models a portfolio with:

- `holdings`: current position per asset (including `USD` as cash).
- `allocation`: target distribution per asset (percentage).

Using this data, it calculates theoretical buy/sell orders (`BUY`/`SELL`) to move the portfolio toward its target allocation.

## Tech Stack

- Node.js + TypeScript
- Jest (`ts-jest`) for testing
- ESLint (flat config) for linting
- Prettier for formatting

## Requirements

- Node.js (recommended: Node.js 22)

Install dependencies:

```bash
npm ci
```

## Folder Structure

```text
.
├── docs/
│   ├── challenge-instruction.txt
│   ├── solution-architecture.md
│   └── way-of-work.md
├── src/
│   ├── constants/                  # Messages, defaults, and domain constants
│   ├── entities/
│   │   ├── asset/
│   │   ├── cash/
│   │   ├── portfolio/
│   │   ├── portfolio-console/
│   │   └── stock/
│   ├── enums/
│   ├── services/
│   │   └── price-service/
│   └── main.ts                     # CLI entry point
├── tests/
│   ├── integration/
│   └── mocks/
├── eslint.config.js
├── jest.config.js
├── tsconfig.json
└── package.json
```

## Main npm Commands

Run the app (CLI):

```bash
npm start
```

Run tests:

```bash
npm test
```

Run lint:

```bash
npm run lint
```

Lint auto-fix:

```bash
npm run lint:fix
```

Format code with Prettier:

```bash
npm run format
```

Check formatting without modifying files:

```bash
npm run format:check
```

## Quick CLI Usage

After starting with `npm start`, you can use:

- `status` view current portfolio state
- `deposit <amount>` add USD cash
- `withdraw <amount>` withdraw USD cash
- `rebalance` calculate and show rebalance plan only
- `rebalance-apply` calculate plan and execute rebalance orders
- `allocation` view target allocation
- `help` show command menu
- `exit` exit program

CLI prompt: `PORTFOLIO>`.

## Testing and Quality

- Current suite: unit + integration tests.
- Test configuration: `jest.config.js`.
- Lint rules: `eslint.config.js`.
- Format rules: `.prettierrc`.

## Additional Documentation

- Architecture: `docs/solution-architecture.md`
- Way of working: `docs/way-of-work.md`
- Original challenge statement: `docs/challenge-instruction.txt`
