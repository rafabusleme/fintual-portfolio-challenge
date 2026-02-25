export class ConfigService {
  private readonly env: Record<string, string | undefined>;

  public constructor(env: Record<string, string | undefined> = process.env) {
    this.env = env;
  }

  public getFinnhubCredentials(): { apiKey: string; baseUrl: string } {
    const apiKey = this.env.FINNHUB_API_KEY;
    const baseUrl = this.env.FINNHUB_BASE_URL ?? 'https://finnhub.io';

    if (!apiKey) {
      throw new Error('FINNHUB_API_KEY is required');
    }

    return {
      apiKey,
      baseUrl,
    };
  }
}
