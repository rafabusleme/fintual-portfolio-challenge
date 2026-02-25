## LLM Usage in Solution Development

The solution was developed using LLMs (OpenCode and Codex) as interactive agents. While conversation logs are not preserved, the workflow was strictly structured:

- **Plan Mode:** Always initiated with the following skills:
  - **brainstorming:** Explores requirements, user intent, and design alternatives before any implementation. Produces and validates a design doc before coding.
  - **nodejs-backend-patterns:** Guides Node.js backend architecture, API design, middleware, error handling, authentication, and database integration best practices.

- **Build Mode:** After design approval, the following skills were used:
  - **clean-code:** Enforces Robert C. Martin's Clean Code principles for naming, structure, readability, and maintainability.
  - **test-driven-development:** Mandates writing tests before implementation, ensuring correctness and safe refactoring.
  - **portfolio-automation:** Provides reusable OOP/TypeScript patterns and scripts for portfolio management, enforcing modularity, enums, interfaces, and robust automation flows.
  - **nodejs-backend-patterns:** Guides Node.js backend architecture, API design, middleware, error handling, authentication, and database integration best practices.

This approach ensured technical rigor, maintainability, and traceability throughout the project lifecycle.
