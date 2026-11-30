import React from 'react';
import { DeepSeekAccountCard } from './Card.js';
import { createTranslator, type Locale } from './i18n.js';

export const name = 'dsh-connect-deepseek-account';
export const inject = ['slots', 'locale'];

const LOCALE_NS = 'settings.dsh-connect-deepseek-account';

export function apply(ctx: any) {
  const locale: Locale = ctx?.locale?.getSnapshot?.()?.active === 'en' ? 'en' : 'zh';
  const t = createTranslator(locale);
  const sectionId = 'dsh-connect-deepseek-account.settings';

  ctx?.locale?.register?.(LOCALE_NS, {
    zh: { 'nav.panel': 'DeepSeek 账户' },
    en: { 'nav.panel': 'DeepSeek Account' },
  });

  ctx?.slots?.inject?.('settings.section', () => {
    const inner: any[] = [];
    inner.push(ctx.slots.register({
      name: 'settings.section',
      id: sectionId,
      order: 36,
      locale: LOCALE_NS,
      label: () => t('nav.panel'),
      inject: () => ({ surface: 'settings' }),
    }, DeepSeekAccountCard));
    return inner;
  });

  ctx?.slots?.inject?.('main', () => [
    ctx.slots.register({
      name: 'main',
      id: 'dsh-connect-deepseek-account.main',
      inject: () => ({ surface: 'main' }),
    }, DeepSeekAccountCard),
  ]);
}
