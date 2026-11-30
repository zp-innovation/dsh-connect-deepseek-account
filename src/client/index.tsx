import React from 'react';
import { DeepSeekAccountCard } from './Card.js';
import { createTranslator, type Locale } from './i18n.js';

export const name = 'dsh-connect-deepseek-account';
export const inject = ['slots'];

const LOCALE_NS = 'settings.dsh-connect-deepseek-account';

export function apply(ctx: any) {
  let locale: Locale = 'zh';
  try {
    locale = ctx?.locale?.getSnapshot?.()?.active === 'en' ? 'en' : 'zh';
  } catch {}
  const t = createTranslator(locale);
  const sectionId = 'dsh-connect-deepseek-account.settings';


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

}
