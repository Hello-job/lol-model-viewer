const localSecretPrefix = 'secret:'
const sessionSecretPrefix = 'session-secret:'

export type SecretStorageMode = 'local' | 'session'

function keyForSecret(secretId: string, mode: SecretStorageMode): string {
  return `${mode === 'local' ? localSecretPrefix : sessionSecretPrefix}${secretId}`
}

export async function configureSecretAccess(): Promise<void> {
  if ('setAccessLevel' in chrome.storage.local) {
    await chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' })
  }
}

export async function saveApiKey(
  secretId: string,
  apiKey: string,
  mode: SecretStorageMode = 'local',
): Promise<void> {
  const key = keyForSecret(secretId, mode)
  const target = mode === 'local' ? chrome.storage.local : chrome.storage.session

  await target.set({ [key]: apiKey })
}

export async function loadApiKey(
  secretId: string,
  mode: SecretStorageMode = 'local',
): Promise<string | undefined> {
  const key = keyForSecret(secretId, mode)
  const target = mode === 'local' ? chrome.storage.local : chrome.storage.session
  const stored = await target.get(key)

  return stored[key] as string | undefined
}
