import { describe, expect, it } from 'vitest';
import { extractGrant, isSafeInferenceURL, tokenFromRecord } from '../src/credentials.js';

describe('credentials helpers', () => {
  it('accepts only well-formed host grant records', () => {
    expect(extractGrant({ kind: 'grant', payload: { version: 1, token: 'placeholder-token', issuer: 'https://platform.deepseek.com' } })).toEqual({
      version: 1,
      token: 'placeholder-token',
      issuer: 'https://platform.deepseek.com',
    });
  });

  it('rejects wrong kind, missing token and unsupported version', () => {
    expect(extractGrant({ kind: 'secret', payload: { token: 'x' } })).toBeUndefined();
    expect(extractGrant({ kind: 'grant', payload: { version: 1 } })).toBeUndefined();
    expect(extractGrant({ kind: 'grant', payload: { version: 2, token: 'x' } })).toBeUndefined();
    expect(tokenFromRecord({ kind: 'grant', payload: { version: 1, token: 'x' } })).toBe('x');
  });

  it('only allows the official inference origin', () => {
    expect(isSafeInferenceURL('https://api.deepseek.com/models', 'https://api.deepseek.com')).toBe(true);
    expect(isSafeInferenceURL('https://api.deepseek.example.evil.invalid/models', 'https://api.deepseek.com')).toBe(false);
    expect(isSafeInferenceURL('https://user:token@api.deepseek.example/models', 'https://api.deepseek.com')).toBe(false);
    expect(isSafeInferenceURL('not a url', 'https://api.deepseek.com')).toBe(false);
  });
});
