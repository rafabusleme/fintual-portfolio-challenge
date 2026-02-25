---
name: portfolio-automation
description: >
  Automated workflows, reusable scripts, and robust OOP/TypeScript patterns for managing investment portfolios. Use this skill to implement, extend, or test portfolio rebalancing, multi-asset trading flows, and chained functional tests with best programming practices (no magic numbers/strings, enums for actions, clear interfaces, modular design).
---

# Portfolio Automation Skill

## Usage
- Import or run scripts in `scripts/` to perform deterministic, repeatable portfolio actions (rebalance to target allocations, simulate portfolios, etc.)
- Find test structures and patterns for portfolio OOP/TypeScript code in `references/test-patterns.md`
- Bootstrap/seed test projects with the sample asset data in `assets/example-portfolio.json`

## Best Practice Guidelines
- Always use enums and named constants (never magic numbers/strings)
- Separate business logic (inside classes) from any formatting/printing
- Define and use interfaces for all data objects (`holdings`, `allocation`, `orders`)
- All business logic must be encapsulated in domain classes (e.g. `Portfolio`)
- Add rich comments/docstrings and leverage TypeScript type safety

## Scripts
- `portfolio-rebalancer.ts`: Rebalances a portfolio to match exact target allocation, keeping all code modular and standards compliant

## References
- `test-patterns.md`: Best OOP and functional test patterns for portfolio automation, written in TypeScript

## Assets
- `example-portfolio.json`: Seed data, for quick testing/development
