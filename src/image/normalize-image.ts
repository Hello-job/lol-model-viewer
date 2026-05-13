import type { ImageMode, NormalizedImageInput } from '../providers/types'

export function getImagePayloadForMode(image: NormalizedImageInput, imageMode: ImageMode): string {
  const payload = imageMode === 'url' ? image.url : image.dataUrl

  if (!payload) {
    throw new Error('Selected image is not available in the configured image mode')
  }

  return payload
}

export function isLikelyDataUrl(value: string): boolean {
  return /^data:image\/[a-z0-9.+-]+;base64,/i.test(value)
}
