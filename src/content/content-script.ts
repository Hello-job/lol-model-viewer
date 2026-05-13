import { startImagePicker } from './image-picker'
import { isRuntimeMessage, type RuntimeMessageResponse } from '../background/message-router'

const globalState = window as typeof window & {
  __imagePromptReverseContentScriptLoaded?: boolean
}

if (!globalState.__imagePromptReverseContentScriptLoaded) {
  globalState.__imagePromptReverseContentScriptLoaded = true

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!isRuntimeMessage(message)) {
      sendResponse({ ok: false, error: 'Unknown message' } satisfies RuntimeMessageResponse)
      return false
    }

    if (message.type === 'START_PICKER') {
      startImagePicker()
      sendResponse({ ok: true } satisfies RuntimeMessageResponse)
      return false
    }

    return false
  })
}
