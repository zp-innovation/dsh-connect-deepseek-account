import { BASE_ROUTE, DEFAULT_MODELS, STATUS_CACHE_MS } from './constants.js';
import { extractGrant } from './credentials.js';
import type { AccountSummary, ModelDescriptor } from './types.js';

export interface WebRoute {
  kind: 'exact' | 'prefix';
  path: string;
  handler: (request: any) => Promise<any> | any;
}

export interface WebStatusDeps {
  readCredential: () => Promise<unknown>;
  getCachedModels: () => ModelDescriptor[];
  refreshModels: () => Promise<void>;
  getConfig: () => { enabled?: boolean; pollIntervalSec?: number };
  setConfig: (patch: Record<string, unknown>) => Promise<void>;
  now?: () => number;
}

function json(body: unknown, status = 200) {
  return {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    body: JSON.stringify(body),
  };
}

function isLoopbackHost(host: string): boolean {
  const lower = host.toLowerCase();
  return lower === 'localhost' || lower === '127.0.0.1' || lower === '[::1]' || lower === '::1';
}

function isSameOriginRequest(request: any): boolean {
  try {
    const url = new URL(String(request?.url ?? ''), 'http://localhost');
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    const origin = url.origin.toLowerCase();
    if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:') || origin.startsWith('http://[::1]:')) return true;
    if (!isLoopbackHost(url.hostname)) return false;
    const referer = String(request?.headers?.get?.('referer') ?? request?.headers?.referer ?? '');
    if (referer) {
      const ref = new URL(referer);
      if (ref.origin === url.origin) return true;
    }
    const host = String(request?.headers?.get?.('host') ?? request?.headers?.host ?? '');
    if (host && isLoopbackHost(new URL('http://' + host).hostname)) return true;
    return false;
  } catch {
    return false;
  }
}

export function createWebRoutes(deps: WebStatusDeps): WebRoute[] {
  let cached: { at: number; summary: AccountSummary } | undefined;

  const buildSummary = async (force = false): Promise<AccountSummary> => {
    const now = deps.now?.() ?? Date.now();
    if (!force && cached && now - cached.at < STATUS_CACHE_MS) return cached.summary;
    let summary: AccountSummary | undefined;
    try {
      const record = await deps.readCredential();
      const grant = extractGrant(record);
      if (!grant) {
        summary = { signedIn: false, models: deps.getCachedModels().length ? deps.getCachedModels() : DEFAULT_MODELS, issue: 'SIGN_IN_REQUIRED' };
      } else {
        try {
          await deps.refreshModels();
        } catch (error: any) {
          summary = { signedIn: true, models: deps.getCachedModels(), issue: String(error?.message ?? 'MODEL_DISCOVERY_FAILED') };
        }
        summary = summary ?? { signedIn: true, models: deps.getCachedModels(), grantOrigin: grant.issuer, issue: undefined };
      }
    } catch (error: any) {
      summary = { signedIn: false, models: DEFAULT_MODELS, issue: String(error?.message ?? 'STATUS_FAILED') };
    }
    cached = { at: now, summary: summary ?? { signedIn: false, models: DEFAULT_MODELS, issue: 'STATUS_FAILED' } };
    return cached.summary;
  };

  const withGuard = (handler: (request: any) => any) => async (request: any) => {
    if (!isSameOriginRequest(request)) return json({ error: 'Forbidden' }, 403);
    return handler(request);
  };

  return [
    {
      kind: 'exact',
      path: BASE_ROUTE + '/status',
      handler: withGuard(async (request) => {
        const force = new URL(String(request?.url ?? ''), 'http://localhost').searchParams.get('refresh') === '1';
        return json(await buildSummary(force));
      }),
    },
    {
      kind: 'exact',
      path: BASE_ROUTE + '/models',
      handler: withGuard(async () => json({ models: deps.getCachedModels() })),
    },
    {
      kind: 'exact',
      path: BASE_ROUTE + '/config',
      handler: withGuard(async (request) => {
        if (request?.method === 'POST' || request?.method === 'PUT') {
          let patch: Record<string, unknown> = {};
          try {
            patch = await request.json();
          } catch {
            return json({ error: 'Invalid JSON' }, 400);
          }
          await deps.setConfig(patch);
        }
        return json(deps.getConfig());
      }),
    },
  ];
}
