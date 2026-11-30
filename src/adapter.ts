import { createProvider } from '@earendil-works/pi-ai';
import { openAICompletionsApi } from '@earendil-works/pi-ai/api/openai-completions.lazy';
import { PiAiAdapter } from '@deepseek-ai/dsh-llm-pi-ai';
import { PROVIDER_DISPLAY_NAME, PROVIDER_ID } from './constants.js';
import { buildDeepSeekAccountModels, prepareDeepSeekAccountHeaders } from './adapter-helpers.js';
import type { DeepSeekAccountAdapterOptions } from './adapter-helpers.js';

export { buildDeepSeekAccountModels, prepareDeepSeekAccountHeaders } from './adapter-helpers.js';
export type { DeepSeekAccountAdapterOptions } from './adapter-helpers.js';

const INERT_AUTH = {
  async load() {
    return { type: 'apiKey' as const, apiKey: 'deepseek-account-plugin' };
  },
  async save() {},
  async remove() {},
  async modify() {
    throw new Error('dsh-connect-deepseek-account uses the host account credential');
  },
};

export function createDeepSeekAccountAdapter(opts: DeepSeekAccountAdapterOptions) {
  const baseApi: any = typeof openAICompletionsApi === 'function'
    ? openAICompletionsApi()
    : openAICompletionsApi;
  const buildModels = () => buildDeepSeekAccountModels(opts);

  const provider: any = {
    ...createProvider({
      id: PROVIDER_ID,
      name: PROVIDER_DISPLAY_NAME,
      auth: {
        apiKey: {
          name: 'DeepSeek account credential',
          async resolve() {
            return { auth: { apiKey: 'deepseek-account-plugin' }, source: 'DeepSeek account' };
          },
        },
      },
      api: baseApi,
      models: buildModels(),
    } as any),
    getModels: buildModels,
    getAllModels: buildModels,
  };

  class DeepSeekAccountPiAiAdapter extends PiAiAdapter {
    constructor() {
      super({
        profiles: () => new Map([[PROVIDER_ID, provider]]),
        auth: INERT_AUTH as any,
        resolveApiKey: async () => 'deepseek-account-plugin',
        prepareHeaders: (request: any, headers: Headers) => prepareDeepSeekAccountHeaders(request, headers, opts.getToken),
      } as any);
    }
  }

  return {
    adapter: new DeepSeekAccountPiAiAdapter(),
    provider,
    refresh: () => {
      provider.models = buildModels();
      provider.getModels = buildModels;
      provider.getAllModels = buildModels;
    },
  };
}
