import type { NormalizedImageInput } from '../providers/types'

const maxParentDepth = 5

function extractUrlFromCssImage(value: string): string | undefined {
  const match = value.match(/^url\(["']?(.+?)["']?\)$/)

  return match?.[1]
}

function absolutizeUrl(value: string): string {
  return new URL(value, location.href).toString()
}

export function detectImageFromElement(
  element: Element,
  pageUrl = location.href,
): NormalizedImageInput | null {
  if (element instanceof HTMLImageElement) {
    const url = element.currentSrc || element.src

    if (!url) {
      return null
    }

    return {
      sourceKind: 'image-url',
      mimeType: 'image/*',
      url,
      width: element.naturalWidth || element.clientWidth,
      height: element.naturalHeight || element.clientHeight,
      pageUrl,
    }
  }

  if (element instanceof HTMLVideoElement && element.poster) {
    return {
      sourceKind: 'image-url',
      mimeType: 'image/*',
      url: absolutizeUrl(element.poster),
      width: element.clientWidth,
      height: element.clientHeight,
      pageUrl,
    }
  }

  const backgroundImage = getComputedStyle(element).backgroundImage
  const backgroundUrl = backgroundImage && backgroundImage !== 'none'
    ? extractUrlFromCssImage(backgroundImage)
    : undefined

  if (backgroundUrl) {
    return {
      sourceKind: 'background-url',
      mimeType: 'image/*',
      url: absolutizeUrl(backgroundUrl),
      width: element.clientWidth,
      height: element.clientHeight,
      pageUrl,
    }
  }

  if (element instanceof HTMLCanvasElement) {
    try {
      return {
        sourceKind: 'canvas-data-url',
        mimeType: 'image/png',
        dataUrl: element.toDataURL('image/png'),
        width: element.width,
        height: element.height,
        pageUrl,
      }
    } catch {
      return {
        sourceKind: 'screenshot-crop',
        mimeType: 'image/png',
        width: element.clientWidth,
        height: element.clientHeight,
        pageUrl,
      }
    }
  }

  return null
}

export function findImageTarget(start: Element | null): NormalizedImageInput | null {
  let current = start
  let depth = 0

  while (current && depth <= maxParentDepth) {
    const detected = detectImageFromElement(current)

    if (detected) {
      return detected
    }

    current = current.parentElement
    depth += 1
  }

  return null
}
