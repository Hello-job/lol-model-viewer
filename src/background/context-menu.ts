export const REVERSE_IMAGE_CONTEXT_MENU_ID = 'reverse-image-prompt'

export function registerContextMenus(): void {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: REVERSE_IMAGE_CONTEXT_MENU_ID,
      title: 'Reverse Image Prompt',
      contexts: ['image'],
    })
  })
}
