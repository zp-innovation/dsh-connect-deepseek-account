import { MODELS_URL, REQUEST_TIMEOUT_MS, TOKEN_HEADER } from './constants.js';
import type { AccountGrant, ModelDescriptor } from './types.js';
import { isSafeInferenceURL } from './credentials.js';

function assertSafeURL(url: string): URL {
  if (!isSafeInferenceURL(url, new URL(MODELS_URL).origin)) {
    throw new Error('Upstream URL must use the official DeepSeek origin');
  }
  return new URL(url);
}

export async function listModels(grant: AccountGrant, url: string = MODELS_URL): Promise<ModelDescriptor[]> {
  const endpoint = assertSafeURL(url);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        accept: 'application/json',
        [TOKEN_HEADER]: grant.token || '',
      },
      signal: controller.signal,
      redirect: 'error',
    });
    if (!response.ok) throw new Error('Upstream model listing failed: HTTP ' + response.status);
    const body = await response.json();
    const rows = Array.isArray(body) ? body : Array.isArray(body?.data) ? body.data : [];
    return rows
      .filter((row: any) => typeof row?.id === 'string' && row.id.length > 0)
      .map((row: any) => ({
        id: String(row.id),
        name: typeof row.name === 'string' && row.name.length > 0 ? row.name : String(row.id),
        contextWindow: 65536,
        maxTokens: 8192,
        reasoning: String(row.id).includes('reason'),
        inputModalities: ['text'],
      }));
  } finally {
    clearTimeout(timer);
  }
}
