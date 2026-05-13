import { findImageTarget } from './image-detector'
import type { RuntimeMessage } from '../background/message-router'

let activeCleanup: (() => void) | undefined

function sendPickedImage(target: Element): void {
  const image = findImageTarget(target)

  if (!image) {
    return
  }

  const message: RuntimeMessage = {
    type: 'IMAGE_PICKED',
    image,
  }

  void chrome.runtime.sendMessage(message)
}

export function startImagePicker(): void {
  activeCleanup?.()

  const overlay = document.createElement('div')
  overlay.style.position = 'fixed'
  overlay.style.pointerEvents = 'none'
  overlay.style.zIndex = '2147483647'
  overlay.style.border = '2px solid #2f6fed'
  overlay.style.boxShadow = '0 0 0 9999px rgba(16, 20, 24, 0.18)'
  overlay.style.borderRadius = '6px'
  overlay.style.transition = 'all 80ms ease'
  overlay.hidden = true
  document.documentElement.append(overlay)

  const updateOverlay = (target: Element | null) => {
    const image = findImageTarget(target)
    const element = image ? target : null

    if (!element) {
      overlay.hidden = true
      return
    }

    const rect = element.getBoundingClientRect()
    overlay.hidden = false
    overlay.style.left = `${rect.left}px`
    overlay.style.top = `${rect.top}px`
    overlay.style.width = `${rect.width}px`
    overlay.style.height = `${rect.height}px`
  }

  const onMouseMove = (event: MouseEvent) => updateOverlay(event.target as Element | null)
  const onClick = (event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    sendPickedImage(event.target as Element)
    activeCleanup?.()
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      activeCleanup?.()
    }
  }

  document.addEventListener('mousemove', onMouseMove, true)
  document.addEventListener('click', onClick, true)
  document.addEventListener('keydown', onKeyDown, true)

  activeCleanup = () => {
    document.removeEventListener('mousemove', onMouseMove, true)
    document.removeEventListener('click', onClick, true)
    document.removeEventListener('keydown', onKeyDown, true)
    overlay.remove()
    activeCleanup = undefined
  }
}
