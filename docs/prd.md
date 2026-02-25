# PRD - Portfolio Rebalancing Module (Problem-First)

## 1) Why: a problem worth solving

The target user is a busy retail investor who already has a target allocation (for example, 40% META, 60% AAPL), but struggles to translate market changes into clear, fast decisions.

Their pain is not "lacking more features." The real issue is not knowing what to do with confidence when the portfolio drifts out of balance:
- They are unsure whether the drift is actually meaningful.
- They struggle to convert target percentages into concrete buy/sell actions.
- They fear making incorrect moves due to lack of clarity.

Current outcomes of this problem:
- Decision paralysis or delayed action.
- Unnecessary cognitive load.
- Lower confidence in maintaining a disciplined strategy.

## 2) Outcome and value proposition

### Primary outcome
Deliver actionable clarity so the user knows what to buy and what to sell within minutes.

### Value proposition
The module reduces uncertainty and mental load by turning an unbalanced portfolio into a concrete, understandable rebalancing plan.

### Primary success metrics (MVP)
- Time to decision: the user understands their action plan in under 2 minutes.
- Perceived confidence: the user understands the "why" behind each rebalancing suggestion.

## 3) User and Job-To-Be-Done

### Primary user
Busy retail investor.

### Job-To-Be-Done
"When my portfolio drifts away from my target allocation, I want to quickly know what to buy and what to sell to rebalance it, without doing complex manual calculations."

## 4) MVP scope (rebalancing only)

### Includes
- Drift calculation between current holdings and target allocation.
- Theoretical order proposal per asset (`BUY`/`SELL`) to move toward the target balance.
- Simple explanation of the result (current state vs target state).

### Out of scope in this stage
- Real order execution with a broker.
- Automated notifications.
- Rebalancing cron jobs.
- Advanced optimization for taxes, costs, slippage, or minimum lot sizes.
- Full operational flow (`deposit/withdraw + rebalance + status`) as a single integrated experience.

## 5) Product principles

- Starts with why: prioritize solving decision uncertainty before expanding features.
- Problem over solution: avoid premature complexity that does not improve time or confidence.
- Explainable clarity: every suggestion must be understandable to the user, not a black box.

## 6) Functional requirements (MVP)

- The system must receive current holdings, prices, and target allocation.
- The system must calculate total portfolio value and target quantity per asset.
- The system must generate per-asset deltas and classify them as `BUY` or `SELL`.
- The system must exclude non-operable movements defined by domain rules (for example, operational cash if applicable).
- The system must expose an understandable summary of the proposed rebalance.

## 7) Non-functional requirements (MVP)

- Reasonable numerical correctness for retail investment decisions.
- Basic traceability of the calculation (visible inputs and outputs).
- Fast response time for interactive usage (decision-oriented).

## 8) Risks and assumptions

### Assumptions
- The user has already defined a valid target allocation.
- Available prices are a useful reference for decision-making.

### Risks
- Missing or invalid prices can reduce user confidence.
- If the calculation explanation is unclear, adoption may drop even if the math is correct.

## 9) Evolution roadmap (outside MVP, but considered)

Candidate extensions, to be validated by impact on time to decision or confidence:
- Full portfolio flow: `deposit/withdraw + rebalance + status`.
- Notifications for allocation drift or price movements.
- Periodic evaluation via cron job.
- Advanced rebalancing rules (drift thresholds, transaction costs, operational constraints).

## 10) PRD success criteria

This PRD is successful if it:
- Keeps focus on user decision pain (not feature creep).
- Defines a clear, testable rebalancing MVP.
- Explicitly leaves room for growth without compromising initial simplicity.
