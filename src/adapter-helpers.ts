import { INFERENCE_ORIGIN, PROVIDER_ID, TOKEN_HEADER } from './constants.js';
import type { ModelDescriptor } from './types.js';

export interface DeepSeekAccountAdapterOptions {
  getToken: () => Promise<string | undefined>;
  getModels: () => ModelDescriptor[];
  getVisibleModels: () => string[] | undefined;
}

export async function prepareDeepSeekAccountHeaders(
  request: unknown,
  headers: Headers,
  getToken: () => Promise<string | undefined>,
): Promise<Headers> {
  void request;
  const token = await getToken();
  if (token) headers.set(TOKEN_HEADER, token);
  return headers;
}

export function buildDeepSeekAccountModels(opts: DeepSeekAccountAdapterOptions): any[] {
  const visible = opts.getVisibleModels();
  const models = opts.getModels();
  const selected = visible === undefined ? models : models.filter((m) => visible.includes(m.id));
  return selected.map((m) => ({
    id: m.id,
    name: m.name,
    api: 'openai-completions',
    provider: PROVIDER_ID,
    baseUrl: INFERENCE_ORIGIN,
    reasoning: m.reasoning === true,
    input: m.inputModalities ?? ['text'],
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: m.contextWindow,
    maxTokens: m.maxTokens,
    compat: {
      supportsStore: false,
      supportsDeveloperRole: false,
      supportsReasoningEffort: true,
      maxTokensField: 'max_tokens',
      thinkingFormat: 'deepseek',
    },
  }));
}
