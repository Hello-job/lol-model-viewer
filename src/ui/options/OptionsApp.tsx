import { useEffect, useMemo, useState } from 'react'
import { defaultSettings, loadSettings, saveSettings } from '../../storage/settings-store'
import { saveApiKey } from '../../storage/secret-store'
import type { ImageMode, ModelProviderConfig, OutputLanguage } from '../../providers/types'
import '../shared/styles.css'

type FormState = {
  name: string
  baseURL: string
  endpointPath: string
  model: string
  apiKey: string
  imageMode: ImageMode
  outputLanguage: OutputLanguage
}

const initialForm: FormState = {
  name: 'Custom Vision Model',
  baseURL: 'https://api.openai.com/v1',
  endpointPath: '/chat/completions',
  model: '',
  apiKey: '',
  imageMode: 'base64',
  outputLanguage: 'zh',
}

function createId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`
}

export function OptionsApp() {
  const [form, setForm] = useState<FormState>(initialForm)
  const [configs, setConfigs] = useState<ModelProviderConfig[]>([])
  const [defaultConfigId, setDefaultConfigId] = useState<string | undefined>()
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    void loadSettings().then((settings) => {
      setConfigs(settings.providerConfigs)
      setDefaultConfigId(settings.defaultProviderConfigId)
      setForm((current) => ({
        ...current,
        outputLanguage: settings.outputLanguage,
      }))
    })
  }, [])

  const selectedConfig = useMemo(
    () => configs.find((config) => config.id === defaultConfigId) ?? configs[0],
    [configs, defaultConfigId],
  )

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const saveConfig = async () => {
    setError('')
    setStatus('')

    try {
      const id = selectedConfig?.id ?? createId('cfg')
      const apiKeyRef = selectedConfig?.apiKeyRef ?? createId('sec')
      const nextConfig: ModelProviderConfig = {
        id,
        name: form.name.trim(),
        type: 'openai-compatible',
        baseURL: form.baseURL.trim(),
        endpointPath: form.endpointPath.trim(),
        model: form.model.trim(),
        apiKeyRef,
        imageMode: form.imageMode,
        enabled: true,
        timeoutMs: 60000,
        temperature: 0.3,
      }
      const nextConfigs = [nextConfig, ...configs.filter((config) => config.id !== id)]

      if (form.apiKey.trim()) {
        await saveApiKey(apiKeyRef, form.apiKey.trim())
      }

      await saveSettings({
        ...defaultSettings,
        outputLanguage: form.outputLanguage,
        providerConfigs: nextConfigs,
        defaultProviderConfigId: id,
      })

      setConfigs(nextConfigs)
      setDefaultConfigId(id)
      setStatus('Saved')
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Save failed')
    }
  }

  return (
    <main className="app-shell">
      <div className="header">
        <div>
          <h1 className="title">Image Prompt Reverse</h1>
          <p className="subtitle">Local BYOK settings for OpenAI-compatible vision models.</p>
        </div>
        <span className="pill">MV3</span>
      </div>

      <section className="surface">
        <div className="section stack">
          <div className="grid">
            <label className="field">
              <span>Name</span>
              <input value={form.name} onChange={(event) => updateField('name', event.target.value)} />
            </label>
            <label className="field">
              <span>Model</span>
              <input
                placeholder="vision-model-id"
                value={form.model}
                onChange={(event) => updateField('model', event.target.value)}
              />
            </label>
          </div>

          <div className="grid">
            <label className="field">
              <span>Base URL</span>
              <input
                value={form.baseURL}
                onChange={(event) => updateField('baseURL', event.target.value)}
              />
            </label>
            <label className="field">
              <span>Endpoint Path</span>
              <input
                value={form.endpointPath}
                onChange={(event) => updateField('endpointPath', event.target.value)}
              />
            </label>
          </div>

          <div className="grid">
            <label className="field">
              <span>API Key</span>
              <input
                type="password"
                autoComplete="off"
                value={form.apiKey}
                onChange={(event) => updateField('apiKey', event.target.value)}
              />
            </label>
            <label className="field">
              <span>Image Mode</span>
              <select
                value={form.imageMode}
                onChange={(event) => updateField('imageMode', event.target.value as ImageMode)}
              >
                <option value="base64">Base64</option>
                <option value="url">URL</option>
              </select>
            </label>
          </div>

          <label className="field">
            <span>Output Language</span>
            <select
              value={form.outputLanguage}
              onChange={(event) => updateField('outputLanguage', event.target.value as OutputLanguage)}
            >
              <option value="zh">Chinese</option>
              <option value="en">English</option>
              <option value="bilingual">Bilingual</option>
            </select>
          </label>

          <div className="button-row">
            <button className="primary-button" type="button" onClick={saveConfig}>
              Save
            </button>
            <button className="secondary-button" type="button" onClick={() => setForm(initialForm)}>
              Reset
            </button>
          </div>

          <div className={`status${error ? ' error' : ''}`}>{error || status}</div>
        </div>

        <div className="section stack">
          <h2 className="title">Configured Models</h2>
          {configs.length === 0 ? (
            <div className="empty-state">No model config saved.</div>
          ) : (
            configs.map((config) => (
              <button
                className="secondary-button"
                key={config.id}
                type="button"
                onClick={() => setDefaultConfigId(config.id)}
              >
                {config.name} · {config.model || 'No model'} {config.id === defaultConfigId ? '· Default' : ''}
              </button>
            ))
          )}
        </div>
      </section>
    </main>
  )
}
