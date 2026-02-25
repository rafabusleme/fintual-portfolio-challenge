# Context and objective

This module implements the core logic for portfolio management and rebalancing. Its main goal is to calculate which assets should be bought and sold to move the portfolio toward a target allocation defined by percentages.

The current solution uses a layered architecture:
- Domain layer: represented by `Portfolio`, where business rules live (holdings, allocation, operations, and rebalancing).
- Interaction layer: represented by `PortfolioConsole`, which exposes CLI commands and orchestrates domain use cases.

# Chosen abstraction level

This document intentionally uses a low abstraction level given the scope of the problem.

The implementation is small and direct, so the documentation stays close to concrete responsibilities, contracts, and execution flow. The objective is clarity and fast understanding over architectural generalization.

# Solution assumptions

- Asset prices must be finite and positive to be considered valid.
- `USD` acts as the cash asset (`CASH_SYMBOL`) with a fixed price of 1.
- The ideal target allocation sums to 100% (1.0); if it does not, the system warns but does not block execution.
- If a symbol price is missing or invalid during rebalance, that symbol is skipped in `after` and a warning is added.
- Rebalance computes theoretical orders (`BUY`/`SELL`) as a plan.
- Execution is explicit in CLI via a dedicated apply command.
- Fractional quantities are allowed; units are not restricted to integers.
- Orders for `USD` are not explicitly created in `orders`, even though `USD` is part of valuation and target distribution.

# Entities and responsibilities

- `Asset`:
  Base domain contract. Defines `symbol`, `name`, and `getCurrentPrice(): Promise<number>`.

- `Stock`:
  `Asset` implementation for market instruments. It delegates price retrieval to a minimal `PriceService` contract.

- `Cash`:
  `Asset` implementation for cash. It models liquidity with a fixed price of `1`, enabling cash to be handled through the same interface as other assets.

- `Portfolio`:
  Main domain aggregate. Holds `holdings` and `allocation`, and exposes:
  - `depositCash`
  - `withdrawCash`
  - `buyAsset`
  - `sellAsset`
  - `rebalance`
  It also encapsulates domain validations and order computation.

- `PriceService`:
  Infrastructure service that provides single-symbol prices (`getCurrentPrice`) and batch prices (`getCurrentPrices`). In the current state, it uses an in-memory map.

- `PortfolioConsole`:
  CLI adapter. It translates commands (`status`, `deposit`, `withdraw`, `rebalance`, `rebalance-apply`, etc.) into domain operations, prints state/tables, and handles console-level operational errors.

# Main rebalance flow

1. Build the symbol universe from the union of `holdings` and `allocation` keys.
2. Capture a `before` snapshot with current quantities by symbol.
3. Compute total portfolio value using current prices.
4. For each symbol with a valid price, compute the target `after` quantity:
   - `targetValue = totalValue * allocationWeight`
   - `targetQuantity = targetValue / price`
5. Compute delta by symbol (`after - before`) and map it to orders:
   - positive delta -> `BUY`
   - negative delta -> `SELL`
   - near-zero delta (within tolerance) -> no order
6. Exclude `USD` from explicit trade orders.
7. In the CLI layer, `rebalance` prints the plan (no state mutation).
8. In the CLI layer, `rebalance-apply` applies orders sequentially. If one fails, report the error and continue with remaining orders.

# Architecture decisions

- Simple layered architecture:
  Domain logic (`Portfolio`) is isolated from interface concerns, and the CLI acts as an adapter.

- Low abstraction by design:
  Given the problem size, the solution favors straightforward layering over additional indirection.

- Lightweight dependency contracts:
  `Stock` and `PortfolioConsole` depend on subsets of `PriceService` via `Pick<...>`, reducing coupling and improving testability with fakes.

- External immutability of state:
  `getHoldings` and `getAllocation` return copies to prevent accidental external mutation.

- Numeric stability:
  `FLOAT_TOLERANCE` is used in comparisons to avoid floating-point noise.

- Centralized constants:
  CLI messages, domain errors, and portfolio constants are separated under `constants/` to keep shared rules explicit.

- Scalability note:
  If this project grows in complexity (multiple adapters, persistence backends, asynchronous workflows, or richer domain boundaries), a more decoupled architecture such as Hexagonal Architecture or Clean Architecture is recommended.

# Known limitations (current state)

- Prices are sourced from in-memory data; no external market data integration.
- No portfolio persistence (in-memory session state).
- No explicit handling of market latency/concurrency.
- No real-world execution constraints (minimum lots, fees, slippage, taxes).
- Rebalance focuses on target proportions, not transaction cost optimization.

# Short glossary

- Holding:
  Current quantity of an asset in the portfolio.

- Allocation:
  Target percentage distribution across assets.

- Rebalance:
  Process of adjusting holdings to move toward target allocation.

- Order delta:
  Difference between target and current quantity for an asset; mapped to buy or sell.

- Warning:
  Non-blocking alert about data or configuration issues (for example, allocation not summing to 100%).
