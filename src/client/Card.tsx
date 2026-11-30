import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createTranslator, type Locale } from './i18n.js';
import { DEEPSEEK_ACCOUNT_CARD_CSS } from './styles.js';

const BASE_ROUTE = '/plugins/dsh-connect-deepseek-account';

function resolveRequestUrl(logical: string): string {
  const base = typeof document !== 'undefined' ? document.baseURI : undefined;
  if (!base) return logical;
  try {
    const u = new URL(logical.replace(/^\//, ''), base);
    return u.pathname + u.search;
  } catch {
    return logical;
  }
}

export async function apiFetch<T = any>(subPath: string, init?: RequestInit): Promise<T> {
  const res = await fetch(resolveRequestUrl(`${BASE_ROUTE}${subPath}`), {
    credentials: 'same-origin',
    ...init,
    headers: {
      accept: 'application/json',
      ...(init?.body ? { 'content-type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  let data: any;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Invalid server response (${res.status})`);
  }
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data as T;
}

interface Status {
  signedIn: boolean;
  models: string[];
  grantOrigin?: string;
  issue?: string;
}

interface ConfigSnapshot {
  enabled: boolean;
  pollIntervalSec: number;
}

export function DeepSeekAccountCard(props: { locale?: Locale; surface?: 'settings' | 'main' }) {
  const locale: Locale = props.locale === 'en' ? 'en' : 'zh';
  const t = createTranslator(locale);
  const [status, setStatus] = useState<Status | undefined>();
  const [config, setConfig] = useState<ConfigSnapshot | undefined>();
  const [poll, setPoll] = useState(60);
  const [enabled, setEnabled] = useState(true);
  const [error, setError] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const mounted = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const [nextStatus, nextConfig] = await Promise.all([
        apiFetch<Status>('/status'),
        apiFetch<ConfigSnapshot>('/config'),
      ]);
      if (!mounted.current) return;
      setStatus(nextStatus);
      setConfig(nextConfig);
      setPoll(nextConfig.pollIntervalSec || 60);
      setEnabled(nextConfig.enabled !== false);
      setError(undefined);
    } catch (e) {
      if (!mounted.current) return;
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    if (typeof document !== 'undefined') {
      const cssId = 'dsh-connect-deepseek-account/client.css';
      let tag = document.querySelector(`style[data-plugin-css="${cssId}"]`) as HTMLStyleElement | null;
      if (!tag) {
        tag = document.createElement('style');
        tag.dataset.plugin = 'dsh-connect-deepseek-account';
        tag.dataset.pluginCss = cssId;
        document.head.appendChild(tag);
      }
      tag.textContent = DEEPSEEK_ACCOUNT_CARD_CSS;
    }
    void refresh();
    return () => { mounted.current = false; };
  }, [refresh]);

  const save = async () => {
    try {
      await apiFetch('/config', {
        method: 'POST',
        body: JSON.stringify({ enabled, pollIntervalSec: Math.max(15, Math.min(3600, poll)) }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const state = status?.signedIn ? 'signed-in' : status?.issue || error ? 'error' : 'signed-out';
  const stateLabel = state === 'signed-in' ? t('status.signedIn') : state === 'error' ? t('status.error') : t('status.signedOut');

  return (
    <div className={`dsm-deepseek-account-page ${props.surface === 'settings' ? 'dsm-deepseek-account-settings' : ''}`}>
      <div className="dsm-deepseek-account-head">
        <span className={`dsm-deepseek-account-dot ${state}`} />
        <h2 className="dsm-deepseek-account-title">{t('title')}</h2>
      </div>
      <p className="dsm-deepseek-account-desc">{t('desc')}</p>
      <div className="dsm-deepseek-account-body">
        <div className="dsm-deepseek-account-row"><label>{t('status.title')}</label><span>{stateLabel}</span></div>
        <div className="dsm-deepseek-account-row"><label>{t('status.models')}</label><span>{(status?.models ?? []).length}</span></div>
        <div className="dsm-deepseek-account-row">
          <label>{t('status.enable')}</label>
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        </div>
        <div className="dsm-deepseek-account-row">
          <label>{t('status.poll')}</label>
          <input className="dsm-deepseek-account-input" type="number" min={15} max={3600} value={poll} onChange={(e) => setPoll(Number(e.target.value))} />
        </div>
        <div className="dsm-deepseek-account-row">
          <button className="dsm-deepseek-account-btn" onClick={() => void refresh()}>{t('action.refresh')}</button>
          <button className="dsm-deepseek-account-btn" onClick={() => void save()}>{saved ? t('action.saved') : t('action.save')}</button>
        </div>
        {(status?.issue || error) && <div className="dsm-deepseek-account-note">{status?.issue || error}</div>}
        {(status?.models ?? []).map((id) => <div key={id} className="dsm-deepseek-account-model">{id}</div>)}
      </div>
    </div>
  );
}
