import { jest } from '@jest/globals';

export class ConsoleCaptureFake {
  private readonly logSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
  private readonly tableSpy = jest.spyOn(console, 'table').mockImplementation(() => undefined);

  public getLogs(): unknown[][] {
    return this.logSpy.mock.calls;
  }

  public getTables(): unknown[][] {
    return this.tableSpy.mock.calls;
  }

  public hasLogMatching(predicate: (call: unknown[]) => boolean): boolean {
    return this.getLogs().some(predicate);
  }

  public restore(): void {
    this.logSpy.mockRestore();
    this.tableSpy.mockRestore();
  }
}
