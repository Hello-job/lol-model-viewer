import type { OutputLanguage, PromptTemplate } from '../providers/types'

const languageLabels: Record<OutputLanguage, string> = {
  zh: 'Chinese',
  en: 'English',
  bilingual: 'Chinese and English',
}

const templateLabels: Record<PromptTemplate, string> = {
  general: 'general image-generation prompt',
  midjourney: 'Midjourney prompt',
  sdxl: 'Stable Diffusion XL prompt',
  flux: 'Flux prompt',
}

export function buildSystemPrompt(): string {
  return [
    'You are an expert image prompt reverse-engineering assistant.',
    'Infer a reusable prompt that can recreate a similar image.',
    'Do not claim to recover the original prompt.',
    'Return strict JSON only. Do not wrap the JSON in markdown.',
  ].join(' ')
}

export function buildUserPrompt(language: OutputLanguage, template: PromptTemplate): string {
  return [
    `Analyze this image and write the result in ${languageLabels[language]}.`,
    `Optimize the main result as a ${templateLabels[template]}.`,
    'Return keys: language, summary, prompt, negativePrompt, styleTags, subject, composition, lighting, camera, colors, qualityHints, modelSpecific, warnings.',
    'The modelSpecific object may contain general, midjourney, sdxl, and flux variants when useful.',
  ].join(' ')
}
