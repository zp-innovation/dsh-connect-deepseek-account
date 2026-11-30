import { afterEach, describe, expect, it, vi } from 'vitest';
import { listModels } from '../src/account-api.js';

describe('listModels', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sends the account token and maps the model list', async () => {
    const fetchMock = vi.fn(async (_input: any, init: any) => ({
      ok: true,
      status: 200,
      json: async () => ({ data: [{ id: 'deepseek-chat' }, { id: 'deepseek-reasoner', name: 'Reasoner' }] }),
    }));
    vi.stubGlobal('fetch', fetchMock);
    const models = await listModels({ version: 1, token: 'placeholder-token' });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect((fetchMock.mock.calls[0][1] as any).headers['x-dsh-auth-token']).toBe('placeholder-token');
    expect(models.map((m) => m.id)).toEqual(['deepseek-chat', 'deepseek-reasoner']);
    expect(models[1].name).toBe('Reasoner');
    expect(models[1].reasoning).toBe(true);
  });

  it('rejects redirects and non-official hosts', async () => {
    await expect(listModels({ token: 'placeholder-token' }, 'https://evil.example/models')).rejects.toThrow(/official DeepSeek origin/);
  });

  it('throws on HTTP errors', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 401, json: async () => ({}) })));
    await expect(listModels({ token: 'placeholder-token' })).rejects.toThrow(/HTTP 401/);
  });
});
