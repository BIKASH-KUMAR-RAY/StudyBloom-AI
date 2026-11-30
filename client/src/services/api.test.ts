import { afterEach, describe, expect, it } from 'vitest';
import { api, setAuthTokenGetter } from './api';

describe('API authentication', () => {
  afterEach(() => setAuthTokenGetter(undefined));

  it('sends the Clerk session token as a bearer token', async () => {
    setAuthTokenGetter(async () => 'clerk-session-token');

    const response = await api.get('/test', {
      adapter: async (config) => ({
        data: {},
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }),
    });

    expect(response.config.headers.Authorization).toBe('Bearer clerk-session-token');
  });
});
