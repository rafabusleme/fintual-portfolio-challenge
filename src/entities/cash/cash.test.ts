import { describe, test, expect } from '@jest/globals';
import { CASH_SYMBOL } from '../../constants';
import { Cash } from './cash';

describe('Cash Entity', () => {
  test('returns a stable 1:1 price for cash assets', async () => {
    const cash = new Cash(CASH_SYMBOL);

    expect(cash.symbol).toBe(CASH_SYMBOL);
    expect(cash.name).toBe('Cash');
    await expect(cash.getCurrentPrice()).resolves.toBe(1);
  });
});
