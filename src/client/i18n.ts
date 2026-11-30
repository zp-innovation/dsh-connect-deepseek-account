export type Locale = 'zh' | 'en';

type Dict = Record<string, string>;

const MESSAGES: Record<Locale, Dict> = {
  zh: {
    'nav.panel': 'DeepSeek 账户',
    'title': 'DeepSeek 账户接入',
    'desc': '复用本机 agent platform 已登录的 DeepSeek 账户，不保存任何额外令牌。',
    'status.title': '连接状态',
    'status.signedIn': '已登录',
    'status.signedOut': '未登录',
    'status.error': '异常',
    'status.models': '可用模型',
    'status.poll': '刷新间隔（秒）',
    'status.enable': '启用账户提供者',
    'action.refresh': '刷新',
    'action.save': '保存',
    'action.saved': '已保存',
    'issue.signedOut': '请先在 agent platform 中登录 DeepSeek 账户。',
  },
  en: {
    'nav.panel': 'DeepSeek Account',
    'title': 'DeepSeek Account Connect',
    'desc': 'Reuse the DeepSeek account already signed in to agent platform; no extra token is stored.',
    'status.title': 'Connection status',
    'status.signedIn': 'Signed in',
    'status.signedOut': 'Signed out',
    'status.error': 'Error',
    'status.models': 'Available models',
    'status.poll': 'Refresh interval (s)',
    'status.enable': 'Enable account provider',
    'action.refresh': 'Refresh',
    'action.save': 'Save',
    'action.saved': 'Saved',
    'issue.signedOut': 'Sign in to DeepSeek in agent platform first.',
  },
};

export function createTranslator(locale: Locale) {
  const dict = MESSAGES[locale] ?? MESSAGES.zh;
  return (key: string): string => dict[key] ?? key;
}
