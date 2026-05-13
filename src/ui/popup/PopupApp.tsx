import { useEffect, useState } from 'react'
import { loadSettings } from '../../storage/settings-store'
import type { OutputLanguage } from '../../providers/types'
import { startPickerInActiveTab } from '../../extension/start-picker'
import '../shared/styles.css'

export function PopupApp() {
  const [language, setLanguage] = useState<OutputLanguage>('zh')
  const [modelName, setModelName] = useState('No model')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    void loadSettings().then((settings) => {
      setLanguage(settings.outputLanguage)
      const selected =
        settings.providerConfigs.find((config) => config.id === settings.defaultProviderConfigId) ??
        settings.providerConfigs[0]
      setModelName(selected?.name ?? 'No model')
    })
  }, [])

  const startPicker = async () => {
    setError('')
    setStatus('')

    try {
      await startPickerInActiveTab()
      setStatus('Picker active')
      window.close()
    } catch {
      setError('Reload the page and try again')
    }
  }

  const openPanel = async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (tab?.windowId && chrome.sidePanel?.open) {
      await chrome.sidePanel.open({ windowId: tab.windowId })
      window.close()
    }
  }

  return (
    <main className="app-shell toolbar-shell">
      <div className="header">
        <div>
          <h1 className="title">Prompt Reverse</h1>
          <p className="subtitle">{modelName}</p>
        </div>
        <span className="pill">{language}</span>
      </div>

      <section className="surface">
        <div className="section stack">
          <button className="primary-button" type="button" onClick={startPicker}>
            Pick Image
          </button>
          <button className="secondary-button" type="button" onClick={openPanel}>
            Open Panel
          </button>
          <label className="field">
            <span>Output</span>
            <select value={language} onChange={(event) => setLanguage(event.target.value as OutputLanguage)}>
              <option value="zh">Chinese</option>
              <option value="en">English</option>
              <option value="bilingual">Bilingual</option>
            </select>
          </label>
          <div className={`status${error ? ' error' : ''}`}>{error || status}</div>
        </div>
      </section>
    </main>
  )
}
