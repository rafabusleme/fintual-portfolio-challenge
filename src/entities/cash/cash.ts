import { Asset } from '../asset/asset';

export class Cash implements Asset {
  public readonly symbol: string;
  public readonly name: string;

  constructor(symbol: string) {
    this.symbol = symbol;
    this.name = 'Cash';
  }

  public async getCurrentPrice(): Promise<number> {
    return 1;
  }
}
