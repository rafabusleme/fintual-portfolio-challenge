import readline from 'readline';
import {
  CLI_MESSAGES,
  CLI_PROMPT,
  DEFAULT_ALLOCATION,
  DEFAULT_STARTING_HOLDINGS,
} from './constants';
import { Portfolio, PortfolioConsole } from './entities';
import { MockPriceService } from './services';

function mainMenu(): void {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: CLI_PROMPT,
  });

  const portfolio = new Portfolio({ ...DEFAULT_STARTING_HOLDINGS }, { ...DEFAULT_ALLOCATION });
  const priceService = new MockPriceService();
  const consoleService = new PortfolioConsole(portfolio, priceService);

  async function processLine(line: string): Promise<void> {
    const [command, ...args] = line.trim().split(/\s+/);
    if (!command) {
      rl.prompt();
      return;
    }

    const result = await consoleService.execute(command, args);
    if (result.shouldExit) {
      rl.close();
      return;
    }

    rl.prompt();
  }

  rl.on('line', (line) => {
    void processLine(line).catch((error: Error) => {
      console.log(error.message);
      rl.prompt();
    });
  }).on('close', () => {
    console.log(CLI_MESSAGES.BYE);
    process.exit(0);
  });

  void consoleService
    .printInitialScreen()
    .then(() => {
      rl.prompt();
    })
    .catch((error: Error) => {
      console.log(error.message);
      rl.close();
    });
}

const isDirectCliExecution = process.argv[1]?.includes('src/main.ts');

if (isDirectCliExecution) {
  mainMenu();
}
