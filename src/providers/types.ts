export type ProviderType = 'openai-compatible'

export type ImageMode = 'url' | 'base64'

export type OutputLanguage = 'zh' | 'en' | 'bilingual'

export type PromptTemplate = 'general' | 'midjourney' | 'sdxl' | 'flux'

export type ModelProviderConfig = {
  id: string
  name: string
  type: ProviderType
  baseURL: string
  endpointPath: string
  model: string
  apiKeyRef: string
  imageMode: ImageMode
  enabled: boolean
  timeoutMs: number
  temperature: number
  extraHeaders?: Record<string, string>
}

export type NormalizedImageInput = {
  sourceKind: 'image-url' | 'background-url' | 'canvas-data-url' | 'screenshot-crop'
  mimeType: string
  url?: string
  dataUrl?: string
  width?: number
  height?: number
  pageUrl: string
}

export type PromptResult = {
  language: OutputLanguage
  summary: string
  prompt: string
  negativePrompt: string
  styleTags: string[]
  subject: string
  composition: string
  lighting: string
  camera: string
  colors: string
  qualityHints: string[]
  modelSpecific: {
    midjourney?: string
    sdxl?: string
    flux?: string
    general?: string
  }
  warnings?: string[]
  createdAt?: number
  providerConfigId?: string
}
