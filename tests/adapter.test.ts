import { describe, expect, it } from 'vitest';
import { buildDeepSeekAccountModels, prepareDeepSeekAccountHeaders } from '../src/adapter-helpers.js';

const models = [
  { id: 'deepseek-chat', name: 'Chat', contextWindow: 65536, maxTokens: 8192 },
  { id: 'deepseek-reasoner', name: 'Reasoner', contextWindow: 65536, maxTokens: 8192, reasoning: true },
];

describe('adapter helpers', () => {
  it('builds openai-completions provider models with DeepSeek compatibility', () => {
    const built = buildDeepSeekAccountModels({ getToken: async () => undefined, getModels: () => models, getVisibleModels: () => undefined });
    expect(built).toHaveLength(2);
    expect(built[0].api).toBe('openai-completions');
    expect(built[0].compat.thinkingFormat).toBe('deepseek');
    expect(built[1].reasoning).toBe(true);
  });

  it('respects the visible model filter', () => {
    const built = buildDeepSeekAccountModels({ getToken: async () => undefined, getModels: () => models, getVisibleModels: () => ['deepseek-chat'] });
    expect(built.map((m) => m.id)).toEqual(['deepseek-chat']);
  });

  it('injects the account token header', async () => {
    const headers = new Headers();
    await prepareDeepSeekAccountHeaders({}, headers, async () => 'placeholder-token');
    expect(headers.get('x-dsh-auth-token')).toBe('placeholder-token');
  });

  it('does not add a header when signed out', async () => {
    const headers = new Headers();
    await prepareDeepSeekAccountHeaders({}, headers, async () => undefined);
    expect(headers.has('x-dsh-auth-token')).toBe(false);
  });
});
