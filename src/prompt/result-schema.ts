import { z } from 'zod'
import type { PromptResult } from '../providers/types'

export const promptResultSchema = z.object({
  language: z.enum(['zh', 'en', 'bilingual']),
  summary: z.string().min(1),
  prompt: z.string().min(1),
  negativePrompt: z.string(),
  styleTags: z.array(z.string()),
  subject: z.string(),
  composition: z.string(),
  lighting: z.string(),
  camera: z.string(),
  colors: z.string(),
  qualityHints: z.array(z.string()),
  modelSpecific: z.object({
    midjourney: z.string().optional(),
    sdxl: z.string().optional(),
    flux: z.string().optional(),
    general: z.string().optional(),
  }),
  warnings: z.array(z.string()).optional(),
  createdAt: z.number().optional(),
  providerConfigId: z.string().optional(),
}) satisfies z.ZodType<PromptResult>

export function stripJsonFence(raw: string): string {
  const trimmed = raw.trim()
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)

  return fenced?.[1]?.trim() ?? trimmed
}

export function parsePromptResult(raw: string): PromptResult {
  try {
    return promptResultSchema.parse(JSON.parse(stripJsonFence(raw)))
  } catch {
    throw new Error('Model returned invalid JSON')
  }
}
