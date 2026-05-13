import { describe, expect, it } from 'vitest'
import { normalizeEndpoint, providerConfigSchema } from '../storage/settings-store'

describe('settings-store', () => {
  it('normalizes a base URL and endpoint path into one endpoint URL', () => {
    expect(normalizeEndpoint('https://api.example.com/v1/', '/chat/completions')).toBe(
      'https://api.example.com/v1/chat/completions',
    )
  })

  it('rejects non-http base URLs', () => {
    expect(() => normalizeEndpoint('file:///tmp/model', '/v1/chat/completions')).toThrow(
      'Base URL must use http or https',
    )
  })

  it('validates a custom OpenAI-compatible config', () => {
    const parsed = providerConfigSchema.parse({
      id: 'cfg_1',
      name: 'Custom Gateway',
      type: 'openai-compatible',
      baseURL: 'https://api.example.com/v1',
      endpointPath: '/chat/completions',
      model: 'vision-model',
      apiKeyRef: 'sec_1',
      imageMode: 'base64',
      enabled: true,
      timeoutMs: 60000,
      temperature: 0.3,
    })

    expect(parsed.type).toBe('openai-compatible')
  })
})
