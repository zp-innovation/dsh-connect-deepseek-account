export const PLUGIN_NAME = 'dsh-connect-deepseek-account';
export const PROVIDER_ID = 'deepseek-account-plugin';
export const PROVIDER_DISPLAY_NAME = 'DeepSeek Account (Plugin)';
export const SETTINGS_PATH_SEGMENT = 'provider';
export const BASE_ROUTE = '/plugins/dsh-connect-deepseek-account';
export const INFERENCE_ORIGIN = 'https://api.deepseek.com';
export const MODELS_URL = INFERENCE_ORIGIN + '/models';
export const DEFAULT_MODELS = [
  { id: 'deepseek-chat', name: 'DeepSeek Chat', contextWindow: 65536, maxTokens: 8192 },
  { id: 'deepseek-reasoner', name: 'DeepSeek Reasoner', contextWindow: 65536, maxTokens: 8192 },
];
export const REQUEST_TIMEOUT_MS = 30_000;
export const STATUS_CACHE_MS = 15_000;
export const TOKEN_HEADER = 'x-dsh-auth-token';
