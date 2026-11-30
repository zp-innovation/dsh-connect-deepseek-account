import { describe, expect, it, vi } from 'vitest';
import { createWebRoutes } from '../src/web-status.js';
import { BASE_ROUTE } from '../src/constants.js';

function request(url: string, origin = 'http://localhost:65121') {
  return { url, headers: new Headers({ origin }), method: 'GET' };
}

describe('web routes', () => {
  it('reports signed-out state without a grant', async () => {
    let now = 0;
    const routes = createWebRoutes({
      readCredential: async () => undefined,
      getCachedModels: () => [],
      refreshModels: async () => {},
      getConfig: () => ({ enabled: true, pollIntervalSec: 60 }),
      setConfig: async () => {},
      now: () => now,
    });
    const status = routes.find((r) => r.path === BASE_ROUTE + '/status')!;
    const result: any = await status.handler(request('http://localhost:65121/plugins/dsh-connect-deepseek-account/status'));
    expect(result.status).toBe(200);
    expect(JSON.parse(result.body).signedIn).toBe(false);
    expect(JSON.parse(result.body).issue).toBe('SIGN_IN_REQUIRED');
  });

  it('blocks non-loopback request origins', async () => {
    const routes = createWebRoutes({
      readCredential: async () => undefined,
      getCachedModels: () => [],
      refreshModels: async () => {},
      getConfig: () => ({}),
      setConfig: async () => {},
    });
    const config = routes.find((r) => r.path === BASE_ROUTE + '/config')!;
    const result: any = await config.handler({ url: 'https://evil.example/plugins/dsh-connect-deepseek-account/config', headers: new Headers(), method: 'GET' });
    expect(result.status).toBe(403);
  });
});
