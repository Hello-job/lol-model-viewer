import { registerContextMenus, REVERSE_IMAGE_CONTEXT_MENU_ID } from './context-menu'
import { isRuntimeMessage, type RuntimeMessageResponse } from './message-router'
import { configureSecretAccess } from '../storage/secret-store'
import type { NormalizedImageInput } from '../providers/types'
import { START_IMAGE_PICKER_COMMAND, startPickerInActiveTab } from '../extension/start-picker'

const latestImageKey = 'latestImage'

async function openSidePanel(tabId?: number, windowId?: number): Promise<void> {
  if (!chrome.sidePanel?.open) {
    return
  }

  if (typeof tabId === 'number') {
    await chrome.sidePanel.open({ tabId })
    return
  }

  if (typeof windowId === 'number') {
    await chrome.sidePanel.open({ windowId })
  }
}

async function storePickedImage(image: NormalizedImageInput): Promise<void> {
  await chrome.storage.session.set({ [latestImageKey]: image })
}

chrome.runtime.onInstalled.addListener(() => {
  registerContextMenus()
  void configureSecretAccess()
})

chrome.runtime.onStartup.addListener(() => {
  registerContextMenus()
  void configureSecretAccess()
})

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== REVERSE_IMAGE_CONTEXT_MENU_ID || !info.srcUrl) {
    return
  }

  const image: NormalizedImageInput = {
    sourceKind: 'image-url',
    mimeType: 'image/*',
    url: info.srcUrl,
    pageUrl: info.pageUrl ?? tab?.url ?? '',
  }

  void storePickedImage(image).then(() => openSidePanel(tab?.id, tab?.windowId))
})

chrome.commands.onCommand.addListener((command) => {
  if (command === START_IMAGE_PICKER_COMMAND) {
    void startPickerInActiveTab()
  }
})

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!isRuntimeMessage(message)) {
    sendResponse({ ok: false, error: 'Unknown message' } satisfies RuntimeMessageResponse)
    return false
  }

  if (message.type === 'IMAGE_PICKED') {
    void storePickedImage(message.image)
      .then(() => openSidePanel(sender.tab?.id, sender.tab?.windowId))
      .then(() => sendResponse({ ok: true } satisfies RuntimeMessageResponse))
      .catch((error: unknown) =>
        sendResponse({
          ok: false,
          error: error instanceof Error ? error.message : 'Failed to store selected image',
        } satisfies RuntimeMessageResponse),
      )

    return true
  }

  sendResponse({ ok: true } satisfies RuntimeMessageResponse)
  return false
})
