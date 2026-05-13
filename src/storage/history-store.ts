import type { PromptResult } from '../providers/types'

const historyKey = 'promptHistory'
const maxHistoryItems = 100

export type PromptHistoryItem = PromptResult & {
  id: string
  pageUrl?: string
  thumbnail?: string
}

export async function listHistory(): Promise<PromptHistoryItem[]> {
  const stored = await chrome.storage.local.get(historyKey)

  return (stored[historyKey] as PromptHistoryItem[] | undefined) ?? []
}

export async function addHistoryItem(item: PromptHistoryItem): Promise<void> {
  const current = await listHistory()
  const next = [item, ...current.filter((entry) => entry.id !== item.id)].slice(0, maxHistoryItems)

  await chrome.storage.local.set({ [historyKey]: next })
}

export async function clearHistory(): Promise<void> {
  await chrome.storage.local.remove(historyKey)
}
