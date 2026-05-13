import type {
  ModelProviderConfig,
  NormalizedImageInput,
  OutputLanguage,
  PromptResult,
  PromptTemplate,
} from './types'
import { buildSystemPrompt, buildUserPrompt } from '../prompt/templates'
import { parsePromptResult } from '../prompt/result-schema'
import { normalizeEndpoint } from '../storage/settings-store'

type Fetcher = (input: string, init?: RequestInit) => Promise<Response>

type BuildRequestInput = {
  config: ModelProviderConfig
  apiKey: string
  image: NormalizedImageInput
  language: OutputLanguage
  template: PromptTemplate
}

type GeneratePromptInput = BuildRequestInput & {
  fetcher?: Fetcher
}

export function buildOpenAICompatibleRequest(input: BuildRequestInput): {
  url: string
  init: RequestInit
} {
  const imageUrl = input.config.imageMode === 'url' ? input.image.url : input.image.dataUrl

  if (!imageUrl) {
    throw new Error('Selected image is not available in the configured image mode')
  }

  const safeExtraHeaders = Object.fromEntries(
    Object.entries(input.config.extraHeaders ?? {}).filter(
      ([key]) => !['authorization', 'content-type'].includes(key.toLowerCase()),
    ),
  )

  const body = {
    model: input.config.model,
    messages: [
      {
        role: 'system',
        content: buildSystemPrompt(),
      },
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: buildUserPrompt(input.language, input.template),
          },
          {
            type: 'image_url',
            image_url: {
              url: imageUrl,
            },
          },
        ],
      },
    ],
    temperature: input.config.temperature,
  }

  return {
    url: normalizeEndpoint(input.config.baseURL, input.config.endpointPath),
    init: {
      method: 'POST',
      headers: {
        ...safeExtraHeaders,
        Authorization: `Bearer ${input.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    },
  }
}

export async function generatePromptWithOpenAICompatible(
  input: GeneratePromptInput,
): Promise<PromptResult> {
  const fetcher = input.fetcher ?? fetch
  const request = buildOpenAICompatibleRequest(input)
  const response = await fetcher(request.url, request.init)

  if (!response.ok) {
    throw new Error(`Model API request failed with status ${response.status}`)
  }

  const payload = (await response.json()) as {
    choices?: Array<{
      message?: {
        content?: string
      }
    }>
  }
  const content = payload.choices?.[0]?.message?.content

  if (!content) {
    throw new Error('Model API response did not include message content')
  }

  return {
    ...parsePromptResult(content),
    createdAt: Date.now(),
    providerConfigId: input.config.id,
  }
}
