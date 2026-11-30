import z from '@deepseek-ai/schemastery';
import { createDeepSeekAccountAdapter } from './adapter.js';
import { listModels } from './account-api.js';
import {
  BASE_ROUTE,
  DEFAULT_MODELS,
  PLUGIN_NAME,
  PROVIDER_DISPLAY_NAME,
  PROVIDER_ID,
} from './constants.js';
import { DEEPSEEK_ACCOUNT_KEY, extractGrant, tokenFromRecord } from './credentials.js';
import { createWebRoutes } from './web-status.js';
import type { ModelDescriptor, PluginConfigShape } from './types.js';

export const name = PLUGIN_NAME;
export const inject = ['llm', 'settings', 'credentials'];

const providerSchema = z.object({
  enabled: z.boolean().default(true).description('Enable this provider'),
  visibleModels: z.array(z.string()).default([]).description('Visible model ids'),
  reasoningEnabledModels: z.array(z.string()).default([]).description('Models with reasoning enabled'),
  baseURL: z.string().default('https://api.deepseek.com').description('DeepSeek API base URL'),
});

export const Config = z.object({
  enabled: z.boolean().default(true).description('Enable DeepSeek account provider').volatile(),
  pollIntervalSec: z.number().default(60).description('Credential/model status poll interval').volatile(),
  showSidebarPanel: z.boolean().default(false).description('Show the status panel in the sidebar').volatile(),
  providers: z.object({
    [PROVIDER_ID]: providerSchema,
  }).default({}),
});

function settingsNamespaceOf(ctx: any): string {
  const id = ctx?.fiber?.entry?.options?.id;
  if (typeof id === 'string' && id !== '') return id;
  return PLUGIN_NAME;
}

function unwrapVolatileDeep(value: any): any {
  if (value === null || typeof value !== 'object') return value;
  if (typeof value.get === 'function') return unwrapVolatileDeep(value.get());
  if (Array.isArray(value)) return value.map((entry) => unwrapVolatileDeep(entry));
  const out: Record<string, any> = {};
  for (const key of Object.keys(value)) out[key] = unwrapVolatileDeep(value[key]);
  return out;
}

function toProviderConfig(value: any): PluginConfigShape['providers'][string] {
  return {
    enabled: value?.enabled !== false,
    visibleModels: Array.isArray(value?.visibleModels) ? value.visibleModels.map(String) : [],
    reasoningEnabledModels: Array.isArray(value?.reasoningEnabledModels) ? value.reasoningEnabledModels.map(String) : [],
    baseURL: typeof value?.baseURL === 'string' && value.baseURL.length > 0 ? value.baseURL : 'https://api.deepseek.com',
  };
}

function readConfig(config: any): PluginConfigShape {
  const raw = unwrapVolatileDeep(config ?? {});
  return {
    enabled: raw.enabled !== false,
    pollIntervalSec: typeof raw.pollIntervalSec === 'number' && raw.pollIntervalSec > 0 ? raw.pollIntervalSec : 60,
    showSidebarPanel: raw.showSidebarPanel === true,
    providers: { [PROVIDER_ID]: toProviderConfig(raw.providers?.[PROVIDER_ID] ?? raw.providers?.[PLUGIN_NAME]) },
  };
}

export async function apply(ctx: any, initialConfig: any) {
  let currentConfig = readConfig(initialConfig);
  const settingsNs = settingsNamespaceOf(ctx);
  const disposers: Array<() => void> = [];
  let models: ModelDescriptor[] = DEFAULT_MODELS.slice();
  let cachedToken: string | undefined;
  let tokenCheckedAt = 0;

  const providerConfig = () => currentConfig.providers[PROVIDER_ID] ?? toProviderConfig(undefined);
  const visibleModels = () => {
    const configured = providerConfig().visibleModels;
    return configured.length > 0 ? configured : undefined;
  };

  const readCredential = async (): Promise<unknown> => {
    const credentials = ctx?.credentials;
    if (typeof credentials?.readRecord !== 'function') return undefined;
    return credentials.readRecord(DEEPSEEK_ACCOUNT_KEY);
  };

  const getToken = async (): Promise<string | undefined> => {
    const now = Date.now();
    if (cachedToken && now - tokenCheckedAt < 30_000) return cachedToken;
    const record = await readCredential();
    cachedToken = tokenFromRecord(record);
    tokenCheckedAt = now;
    return cachedToken;
  };

  const refreshModels = async (): Promise<void> => {
    const token = await getToken();
    if (!token) {
      models = DEFAULT_MODELS.slice();
      return;
    }
    const grant = extractGrant(await readCredential()) ?? { token };
    try {
      const discovered = await listModels(grant);
      if (discovered.length > 0) models = discovered;
    } catch {
      models = DEFAULT_MODELS.slice();
    }
  };

  const persist = async (ops: Array<{ op: 'set'; path: string[]; value: unknown }>) => {
    if (typeof ctx?.settings?.mutate === 'function') {
      await ctx.settings.mutate(settingsNs, ops, undefined);
    } else if (typeof ctx?.settings?.set === 'function') {
      await ctx.settings.set(settingsNs, currentConfig);
    }
  };

  const adapterRuntime = createDeepSeekAccountAdapter({
    getToken,
    getModels: () => models,
    getVisibleModels: visibleModels,
  });

  let adapterHandle: any;
  const syncAdapter = () => {
    const shouldEnable = currentConfig.enabled && providerConfig().enabled;
    if (!shouldEnable) {
      adapterHandle?.dispose?.();
      adapterHandle = undefined;
      return;
    }
    if (!adapterHandle && typeof ctx?.llm?.registerAdapter === 'function') {
      adapterHandle = ctx.llm.registerAdapter([PROVIDER_ID], adapterRuntime.adapter);
    }
    adapterRuntime.refresh();
  };

  let directoryHandle: any;
  const syncProviderDirectory = () => {
    const shouldEnable = currentConfig.enabled && providerConfig().enabled;
    if (!shouldEnable) {
      if (typeof directoryHandle?.replace === 'function') directoryHandle.replace([]);
      else if (typeof directoryHandle?.dispose === 'function') directoryHandle.dispose();
      directoryHandle = undefined;
      return;
    }
    const entry = {
      provider: PROVIDER_ID,
      displayName: PROVIDER_DISPLAY_NAME,
      settingsNs,
      settingsPath: ['providers', PROVIDER_ID],
      declared: false,
    };
    if (!directoryHandle && typeof ctx?.llm?.registerConfigurableProviders === 'function') {
      directoryHandle = ctx.llm.registerConfigurableProviders([entry]);
    } else if (typeof directoryHandle?.replace === 'function') {
      directoryHandle.replace([entry]);
    } else if (typeof ctx?.llm?.register === 'function') {
      directoryHandle = ctx.llm.register(PROVIDER_ID, adapterRuntime.adapter);
    }
  };

  if (typeof ctx?.llm?.registerModelDiscovery === 'function') {
    const disposeDiscovery = ctx.llm.registerModelDiscovery(settingsNs, async (request: any) => {
      if (request?.provider !== PROVIDER_ID) return [];
      if (!currentConfig.enabled || providerConfig().enabled === false) return [];
      const configured = providerConfig().visibleModels;
      return models
        .filter((model) => configured.length === 0 || configured.includes(model.id))
        .map((model) => ({
          id: model.id,
          name: model.name,
          contextWindow: model.contextWindow,
          maxTokens: model.maxTokens,
          inputModalities: model.inputModalities ?? ['text'],
          reasoning: model.reasoning === true
            ? { supportedEfforts: ['low', 'medium', 'high'], canDisableThinking: true }
            : undefined,
        }));
    });
    if (typeof disposeDiscovery === 'function') disposers.push(disposeDiscovery);
  }

  const webRoutes = createWebRoutes({
    readCredential,
    getCachedModels: () => models,
    refreshModels,
    getConfig: () => ({
      enabled: currentConfig.enabled,
      pollIntervalSec: currentConfig.pollIntervalSec,
    }),
    setConfig: async (patch) => {
      if (typeof patch.enabled === 'boolean') currentConfig.enabled = patch.enabled;
      if (typeof patch.pollIntervalSec === 'number' && patch.pollIntervalSec > 0) currentConfig.pollIntervalSec = patch.pollIntervalSec;
      await persist([
        { op: 'set', path: ['enabled'], value: currentConfig.enabled },
        { op: 'set', path: ['pollIntervalSec'], value: currentConfig.pollIntervalSec },
      ]);
      syncAdapter();
      syncProviderDirectory();
      ctx?.llm?.refreshModelDiscovery?.(settingsNs);
    },
  });

  ctx?.inject?.(['webServer'], (webCtx: any) => {
    for (const route of webRoutes) {
      const disposeRoute = webCtx?.webServer?.register?.(route);
      if (typeof disposeRoute === 'function') disposers.push(disposeRoute);
    }
  });

  syncAdapter();
  syncProviderDirectory();
  await refreshModels();

  const timer: any = setInterval(() => {
    refreshModels().catch(() => {});
  }, Math.max(15, currentConfig.pollIntervalSec) * 1000);
  timer?.unref?.();

  ctx?.on?.('dispose', () => {
    for (const dispose of disposers.splice(0)) {
      try { dispose(); } catch {}
    }
    adapterHandle?.dispose?.();
    directoryHandle?.dispose?.();
    clearInterval(timer);
  });
}
