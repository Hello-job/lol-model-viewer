import type { RuntimeMessage } from '../background/message-router'

export const START_IMAGE_PICKER_COMMAND = 'start-image-picker'
export const CONTENT_SCRIPT_FILE = 'assets/content-script.js'

export async function startPickerInTab(tabId: number): Promise<void> {
  const message: RuntimeMessage = { type: 'START_PICKER' }

  await chrome.scripting.executeScript({
    target: { tabId },
    files: [CONTENT_SCRIPT_FILE],
  })
  await chrome.tabs.sendMessage(tabId, message)
}

export async function startPickerInActiveTab(): Promise<void> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })

  if (!tab?.id) {
    throw new Error('No active tab')
  }

  await startPickerInTab(tab.id)
}
