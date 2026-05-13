import type { NormalizedImageInput, PromptResult } from '../providers/types'

export type RuntimeMessage =
  | {
      type: 'START_PICKER'
    }
  | {
      type: 'IMAGE_PICKED'
      image: NormalizedImageInput
    }
  | {
      type: 'ANALYSIS_RESULT'
      result: PromptResult
    }
  | {
      type: 'ANALYSIS_ERROR'
      error: string
    }

export type RuntimeMessageResponse = {
  ok: boolean
  error?: string
}

export function isRuntimeMessage(value: unknown): value is RuntimeMessage {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    typeof (value as { type: unknown }).type === 'string'
  )
}

export async function sendRuntimeMessage(message: RuntimeMessage): Promise<RuntimeMessageResponse> {
  return chrome.runtime.sendMessage(message)
}
