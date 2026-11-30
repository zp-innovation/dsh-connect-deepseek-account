import type { AccountGrant, CredentialRecordLike } from './types.js';

export const DEEPSEEK_ACCOUNT_KEY = 'deepseek-account-platform/default';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function extractGrant(record: unknown): AccountGrant | undefined {
  if (!isRecord(record)) return undefined;
  const grantRecord = record as unknown as CredentialRecordLike;
  if (grantRecord.kind !== 'grant' || !isRecord(grantRecord.payload)) return undefined;
  const payload = grantRecord.payload;
  if (typeof payload.token !== 'string' || payload.token.length === 0) return undefined;
  if (payload.version !== undefined && payload.version !== 1) return undefined;
  return {
    version: payload.version,
    token: payload.token,
    issuer: typeof payload.issuer === 'string' ? payload.issuer : undefined,
  };
}

export function tokenFromRecord(record: unknown): string | undefined {
  return extractGrant(record)?.token;
}

export function isSafeInferenceURL(url: string, expectedOrigin: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.origin === expectedOrigin && parsed.username === '' && parsed.password === '';
  } catch {
    return false;
  }
}
