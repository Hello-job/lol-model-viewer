import { describe, expect, it, vi } from 'vitest'
import {
  buildOpenAICompatibleRequest,
  generatePromptWithOpenAICompatible,
} from '../providers/openai-compatible'

const config = {
  id: 'cfg_1',
  name: 'Gateway',
  type: 'openai-compatible' as const,
  baseURL: 'https://api.example.com/v1/',
  endpointPath: '/chat/completions',
  model: 'vision-model',
  apiKeyRef: 'sec_1',
  imageMode: 'base64' as const,
  enabled: true,
  timeoutMs: 60000,
  temperature: 0.3,
}

const image = {
  sourceKind: 'image-url' as const,
  mimeType: 'image/png',
  dataUrl: 'data:image/png;base64,abc',
  pageUrl: 'https://example.com',
}

describe('openai-compatible provider', () => {
  it('builds a chat completions request with a base64 image', () => {
    const request = buildOpenAICompatibleRequest({
      config,
      apiKey: 'sk-test',
      image,
      language: 'zh',
      template: 'general',
    })

    expect(request.url).toBe('https://api.example.com/v1/chat/completions')
    expect(request.init.headers).toMatchObject({ Authorization: 'Bearer sk-test' })
    expect(request.init.method).toBe('POST')
  })

  it('parses choices[0].message.content as prompt result', async () => {
    const fetcher = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  '{"language":"en","summary":"Poster","prompt":"cinematic poster","negativePrompt":"blur","styleTags":["cinematic"],"subject":"poster","composition":"centered","lighting":"rim light","camera":"35mm","colors":"red and black","qualityHints":["high detail"],"modelSpecific":{"general":"cinematic poster"}}',
              },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    )

    const result = await generatePromptWithOpenAICompatible({
      fetcher,
      apiKey: 'sk-test',
      config,
      image,
      language: 'en',
      template: 'general',
    })

    expect(result.prompt).toBe('cinematic poster')
  })
})
