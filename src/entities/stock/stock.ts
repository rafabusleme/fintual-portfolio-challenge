import { Asset } from '../asset/asset';
import { PriceService } from '../../services';

type StockPriceReader = Pick<PriceService, 'getCurrentPrice'>;

export class Stock implements Asset {
  public readonly symbol: string;
  public readonly name: string;
  private readonly priceReader: StockPriceReader;

  public constructor(symbol: string, name: string, priceReader: StockPriceReader) {
    this.symbol = symbol;
    this.name = name;
    this.priceReader = priceReader;
  }

  public async getCurrentPrice(): Promise<number> {
    return this.priceReader.getCurrentPrice(this.symbol);
  }
}
