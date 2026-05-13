import { z } from 'zod'
import type { ModelProviderConfig } from '../providers/types'

export const providerConfigSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: z.literal('openai-compatible'),
  baseURL: z.string().url(),
  endpointPath: z.string().min(1),
  model: z.string().min(1),
  apiKeyRef: z.string().min(1),
  imageMode: z.enum(['url', 'base64']),
  enabled: z.boolean(),
  timeoutMs: z.number().int().positive(),
  temperature: z.number().min(0).max(2),
  extraHeaders: z.record(z.string(), z.string()).optional(),
}) satisfies z.ZodType<ModelProviderConfig>

export type StoredSettings = {
  defaultProviderConfigId?: string
  outputLanguage: 'zh' | 'en' | 'bilingual'
  providerConfigs: ModelProviderConfig[]
}

export const defaultSettings: StoredSettings = {
  outputLanguage: 'zh',
  providerConfigs: [],
}

export function normalizeEndpoint(baseURL: string, endpointPath: string): string {
  const parsed = new URL(baseURL)

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Base URL must use http or https')
  }

  const trimmedBase = baseURL.replace(/\/+$/, '')
  const normalizedPath = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`

  return `${trimmedBase}${normalizedPath}`
}

export async function loadSettings(): Promise<StoredSettings> {
  const stored = await chrome.storage.local.get('settings')
  const settings = stored.settings as StoredSettings | undefined

  return settings ?? defaultSettings
}

export async function saveSettings(settings: StoredSettings): Promise<void> {
  const parsedConfigs = settings.providerConfigs.map((config) => providerConfigSchema.parse(config))

  await chrome.storage.local.set({
    settings: {
      ...settings,
      providerConfigs: parsedConfigs,
    },
  })
}
