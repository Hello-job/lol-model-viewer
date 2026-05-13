import { useEffect, useState } from 'react'
import type { NormalizedImageInput } from '../../providers/types'
import '../shared/styles.css'

const latestImageKey = 'latestImage'

export function SidePanelApp() {
  const [image, setImage] = useState<NormalizedImageInput | undefined>()
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const loadImage = async () => {
      const stored = await chrome.storage.session.get(latestImageKey)
      setImage(stored[latestImageKey] as NormalizedImageInput | undefined)
    }

    const onChanged = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: chrome.storage.AreaName,
    ) => {
      if (areaName === 'session' && changes[latestImageKey]) {
        setImage(changes[latestImageKey].newValue as NormalizedImageInput | undefined)
      }
    }

    void loadImage()
    chrome.storage.onChanged.addListener(onChanged)

    return () => chrome.storage.onChanged.removeListener(onChanged)
  }, [])

  const previewSrc = image?.dataUrl ?? image?.url
  const draftPrompt = image
    ? `Image source: ${image.sourceKind}\nPage: ${image.pageUrl}\n\nModel generation wiring is the next implementation step.`
    : ''

  const copyDraft = async () => {
    await navigator.clipboard.writeText(draftPrompt)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1200)
  }

  return (
    <main className="app-shell panel-shell">
      <div className="header">
        <div>
          <h1 className="title">Result Panel</h1>
          <p className="subtitle">Selected image and prompt output.</p>
        </div>
        <span className="pill">{image?.sourceKind ?? 'idle'}</span>
      </div>

      <section className="surface">
        <div className="section stack">
          <div className="image-preview">
            {previewSrc ? <img src={previewSrc} alt="Selected target" /> : <div className="empty-state">No image selected.</div>}
          </div>
        </div>

        <div className="section stack">
          <h2 className="title">Prompt</h2>
          <div className="result-box">{draftPrompt || 'Waiting for image selection.'}</div>
          <div className="button-row">
            <button className="primary-button" type="button" onClick={copyDraft} disabled={!draftPrompt}>
              Copy
            </button>
            <button className="secondary-button" type="button" disabled>
              Generate
            </button>
            <span className="status">{copied ? 'Copied' : ''}</span>
          </div>
        </div>
      </section>
    </main>
  )
}
