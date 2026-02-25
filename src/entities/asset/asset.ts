export interface Asset {
  readonly symbol: string;
  readonly name: string;
  getCurrentPrice(): Promise<number>;
}
