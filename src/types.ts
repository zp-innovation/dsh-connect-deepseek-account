export type Locale = 'zh' | 'en';

export interface AccountGrant {
  version?: number;
  token?: string;
  issuer?: string;
}

export interface CredentialRecordLike {
  kind: string;
  payload?: unknown;
}

export interface ModelDescriptor {
  id: string;
  name: string;
  contextWindow: number;
  maxTokens: number;
  reasoning?: boolean;
  inputModalities?: string[];
}

export interface ProviderConfig {
  enabled: boolean;
  visibleModels: string[];
  reasoningEnabledModels: string[];
  baseURL: string;
}

export interface PluginConfigShape {
  enabled: boolean;
  pollIntervalSec: number;
  showSidebarPanel: boolean;
  providers: Record<string, ProviderConfig>;
}

export interface AccountSummary {
  signedIn: boolean;
  models: ModelDescriptor[];
  grantOrigin?: string;
  issue?: string;
}
