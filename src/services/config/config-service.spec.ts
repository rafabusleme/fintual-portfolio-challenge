import { describe, expect, it } from '@jest/globals';
import { ConfigService } from './config-service';

describe('ConfigService', () => {
  it('returns finnhub credentials when api key is present', () => {
    const configService = new ConfigService({
      FINNHUB_API_KEY: 'secret-key',
      FINNHUB_BASE_URL: 'https://custom.finnhub.local',
    });

    expect(configService.getFinnhubCredentials()).toEqual({
      apiKey: 'secret-key',
      baseUrl: 'https://custom.finnhub.local',
    });
  });

  it('throws when FINNHUB_API_KEY is missing', () => {
    const configService = new ConfigService({});

    expect(() => configService.getFinnhubCredentials()).toThrow('FINNHUB_API_KEY');
  });
});
