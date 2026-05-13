# Image Prompt Reverse Extension Design

Date: 2026-05-07
Status: Draft for user review

## 1. Product Goal

Build a Chrome and Edge Manifest V3 browser extension that lets users reverse-engineer a useful image-generation prompt from an image found on another platform.

The extension is a BYOK product: users bring their own API keys. The first version runs without a backend, stores configuration locally, and sends an image to the selected model only after explicit user action.

The product should be careful in its wording. It cannot recover the original prompt used to create an image. It can generate a high-quality inferred prompt that describes the image and helps recreate a similar result.

## 2. MVP Scope

The first release targets Chrome and Edge only. Firefox support, accounts, server-side proxying, team sharing, billing, and hosted prompt libraries are outside the first release.

MVP features:

- Right-click an image and choose "Reverse Image Prompt".
- Click the extension button to enter image-picking mode, then click a page image to analyze it.
- Support output language modes: Chinese, English, and bilingual.
- Support output templates: general prompt, Midjourney, SDXL, Flux, and negative prompt.
- Provide a built-in OpenAI-compatible provider adapter.
- Allow users to create custom model configs with `baseURL`, `apiKey`, `model`, `endpointPath`, optional headers, and image input mode.
- Show the result in a side panel with copy, regenerate, and save-to-history actions.
- Keep prompt history locally.

Deferred features:

- Native Gemini adapter.
- Native Anthropic adapter.
- OpenRouter-specific model browser.
- Cloud sync.
- Automatic batch analysis of all images on a page.
- Prompt marketplace or sharing.

## 3. Recommended Technical Stack

- Extension platform: Chrome Extension Manifest V3.
- Language: TypeScript.
- UI: React with Vite.
- Runtime APIs: `chrome.contextMenus`, `chrome.storage`, `chrome.activeTab`, `chrome.scripting`, `chrome.sidePanel`, `chrome.tabs.captureVisibleTab`.
- Validation: `zod` for user settings, provider configs, and model result parsing.
- Backend: none for MVP.

## 4. High-Level Architecture

```mermaid
flowchart LR
  A["User action: context menu or picker mode"] --> B["Content script detects target image"]
  B --> C["Service worker receives analysis request"]
  C --> D["Image resolver normalizes image input"]
  D --> E["Provider adapter calls selected model"]
  E --> F["Prompt parser validates JSON result"]
  F --> G["Side panel displays prompt and actions"]
  G --> H["Local history store"]
```

Main boundaries:

- Content scripts can inspect page elements but cannot read API keys.
- The service worker owns provider calls and secret access.
- UI pages read sanitized settings and results through extension messaging.
- Provider adapters hide API-specific request and response details behind one internal interface.

## 5. Project Structure

```text
extension/
  manifest.json
  package.json
  vite.config.ts
  src/
    background/
      service-worker.ts
      context-menu.ts
      message-router.ts
      analysis-controller.ts
    content/
      image-picker.ts
      image-detector.ts
      page-overlay.ts
    image/
      resolve-image.ts
      normalize-image.ts
      screenshot-crop.ts
      mime.ts
    providers/
      types.ts
      provider-registry.ts
      openai-compatible.ts
    prompt/
      templates.ts
      result-schema.ts
      parse-result.ts
    storage/
      settings-store.ts
      secret-store.ts
      history-store.ts
    ui/
      popup/
      sidepanel/
      options/
      shared/
```

## 6. User Flows

### 6.1 First Run

1. User installs the extension.
2. User opens the options page.
3. User creates a model config:
   - Provider type: OpenAI-compatible.
   - Base URL: for example `https://api.openai.com/v1` or a compatible gateway.
   - API key.
   - Model ID.
   - Image mode: `base64` by default.
4. User clicks "Test Connection".
5. Extension stores the config locally and marks it as the default provider if the test succeeds.

### 6.2 Right-Click Image

1. User right-clicks an image.
2. Chrome shows the extension context menu item.
3. Service worker receives the menu event.
4. The extension resolves the image source.
5. Service worker calls the default model config.
6. Side panel opens and displays the inferred prompt.

### 6.3 Picker Mode

1. User clicks the extension toolbar button.
2. Popup shows a primary action: "Pick Image".
3. Content script enters picker mode and highlights candidate images under the cursor.
4. User clicks an image.
5. The selected element descriptor is sent to the service worker.
6. The result appears in the side panel.

## 7. Image Detection and Resolution

The resolver should produce a normalized input that can be passed to provider adapters.

```ts
type NormalizedImageInput = {
  sourceKind: 'image-url' | 'background-url' | 'canvas-data-url' | 'screenshot-crop'
  mimeType: string
  url?: string
  dataUrl?: string
  width?: number
  height?: number
  pageUrl: string
}
```

Resolution order:

1. Standard image element: use `<img src>` or `currentSrc`.
2. CSS background image: extract URL from computed style.
3. Video poster: use `poster`.
4. Canvas: try `toDataURL`; if blocked or tainted, use screenshot crop.
5. Any other visual target: use `captureVisibleTab` and crop the clicked bounding box.

Default provider image mode should be `base64` because it works better with authenticated, private, blob, or short-lived image URLs. URL mode is still useful for public images and some gateways.

## 8. Model Provider Config

```ts
type ProviderType = 'openai-compatible'

type ImageMode = 'url' | 'base64'

type ModelProviderConfig = {
  id: string
  name: string
  type: ProviderType
  baseURL: string
  endpointPath: string
  model: string
  apiKeyRef: string
  imageMode: ImageMode
  enabled: boolean
  timeoutMs: number
  temperature: number
  extraHeaders?: Record<string, string>
}
```

Default values:

- `type`: `openai-compatible`
- `endpointPath`: `/v1/chat/completions`
- `imageMode`: `base64`
- `timeoutMs`: `60000`
- `temperature`: `0.3`

The options UI should allow multiple configs. One config is marked as default. A disabled config remains stored but cannot be selected for analysis.

## 9. Secret Storage

API keys are stored separately from regular provider configs.

```ts
type SecretRecord = {
  id: string
  providerConfigId: string
  value?: string
  storageMode: 'local' | 'session'
  createdAt: number
  updatedAt: number
}
```

MVP storage behavior:

- Use `chrome.storage.local` for persistent API keys.
- Offer `session only` mode using `chrome.storage.session`.
- Call `chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' })` where supported so content scripts cannot directly access secrets.
- Treat browser extension storage as local storage with access isolation, not as cryptographic secret management.
- Never send API keys to content scripts.
- Never include API keys in history records, logs, or user-visible error details.

## 10. Permissions

Initial manifest permissions:

```json
{
  "permissions": [
    "contextMenus",
    "storage",
    "activeTab",
    "scripting",
    "sidePanel"
  ],
  "host_permissions": [],
  "optional_host_permissions": [
    "https://*/*",
    "http://*/*"
  ]
}
```

Permission behavior:

- Request model API host permission when the user saves or tests a custom `baseURL`.
- Use `activeTab` for user-triggered page access.
- Avoid broad page host permissions in the default install prompt.
- If a site blocks image fetching, fall back to screenshot crop after user action.

## 11. Provider Adapter Interface

```ts
type PromptGenerationInput = {
  image: NormalizedImageInput
  language: 'zh' | 'en' | 'bilingual'
  template: 'general' | 'midjourney' | 'sdxl' | 'flux'
  config: ModelProviderConfig
}

type ProviderAdapter = {
  type: ProviderType
  testConnection(config: ModelProviderConfig): Promise<void>
  generatePrompt(input: PromptGenerationInput): Promise<PromptResult>
}
```

OpenAI-compatible request shape:

```json
{
  "model": "user-model-id",
  "messages": [
    {
      "role": "system",
      "content": "You are an expert image prompt reverse-engineering assistant. Return strict JSON only."
    },
    {
      "role": "user",
      "content": [
        {
          "type": "text",
          "text": "Analyze this image and infer a reusable image-generation prompt."
        },
        {
          "type": "image_url",
          "image_url": {
            "url": "data:image/png;base64,..."
          }
        }
      ]
    }
  ],
  "temperature": 0.3
}
```

## 12. Prompt Result Schema

```ts
type PromptResult = {
  language: 'zh' | 'en' | 'bilingual'
  summary: string
  prompt: string
  negativePrompt: string
  styleTags: string[]
  subject: string
  composition: string
  lighting: string
  camera: string
  colors: string
  qualityHints: string[]
  modelSpecific: {
    midjourney?: string
    sdxl?: string
    flux?: string
    general?: string
  }
  warnings?: string[]
  createdAt: number
  providerConfigId: string
}
```

Parsing strategy:

- Ask the model for strict JSON.
- For OpenAI-compatible responses, read `choices[0].message.content`.
- Strip markdown fences if the model wraps JSON in code blocks.
- Validate with `zod`.
- If validation fails, show a concise error and allow retry.
- If the model returns partial JSON, do not silently guess missing fields; display a structured failure.

## 13. UI Design

### Popup

Purpose: quick actions.

Controls:

- Pick Image.
- Open Side Panel.
- Current model selector.
- Output language selector.

### Side Panel

Purpose: result review and repeated work.

Sections:

- Image thumbnail.
- Summary.
- Main prompt.
- Negative prompt.
- Model-specific prompt tabs.
- Copy buttons.
- Regenerate button.
- Save or remove from history.
- Error state with retry.

### Options Page

Purpose: configuration.

Sections:

- Default model config.
- Provider config list.
- Add custom OpenAI-compatible model.
- API key entry.
- Base URL and endpoint path.
- Model ID.
- Image input mode.
- Extra headers advanced section.
- Test connection.
- Default output language.
- History retention setting.
- Export and import non-secret settings.

## 14. Error Handling

User-facing error categories:

- Missing API key.
- Missing default model.
- Host permission denied.
- Image could not be read.
- Model API returned unauthorized.
- Model API timed out.
- Model does not support image input.
- Model returned invalid JSON.
- Network unavailable.

Each error should include one practical action, such as opening settings, requesting permission, switching to base64 mode, or retrying.

## 15. Privacy and Safety

Privacy commitments:

- The extension only analyzes images after explicit user action.
- Images are sent to the selected provider or custom endpoint.
- API keys stay in local browser extension storage.
- Prompt history stays local.
- The extension does not collect analytics in MVP.

Safety wording:

- Use "infer prompt" or "generate similar prompt".
- Avoid "recover original prompt" or "restore exact prompt".
- Warn users before analyzing private or sensitive images.

## 16. Testing Plan

Unit tests:

- Provider config validation.
- Base URL normalization.
- Endpoint path joining.
- Secret reference handling.
- Prompt result parsing.
- JSON fence stripping.

Integration tests:

- OpenAI-compatible adapter request construction.
- Missing API key behavior.
- Unauthorized response handling.
- Timeout handling.
- Image URL mode and base64 mode.

Manual browser tests:

- Right-click standard image.
- Pick standard image.
- Pick CSS background image.
- Pick canvas-like visual target and trigger screenshot fallback.
- Test a public image URL.
- Test a site with authenticated images.
- Save and switch between multiple provider configs.
- Verify content scripts cannot read API keys.

## 17. Development Phases

### Phase 1: Functional MVP

- Set up Manifest V3 project with Vite, React, and TypeScript.
- Add context menu registration.
- Add basic side panel.
- Add options page for one OpenAI-compatible config.
- Implement secret storage.
- Implement image URL and base64 resolution for normal images.
- Implement OpenAI-compatible adapter.
- Display prompt result and copy buttons.

### Phase 2: Better Capture and Usability

- Add picker mode.
- Add CSS background image detection.
- Add screenshot crop fallback.
- Add history store.
- Add multiple model configs and default model selection.
- Add test connection.
- Add stronger error states.

### Phase 3: Product Polish

- Add prompt template tabs.
- Add import and export for non-secret settings.
- Add native Gemini and Anthropic adapters if needed.
- Add Chrome Web Store privacy copy.
- Add release packaging.

## 18. Acceptance Criteria

The MVP is acceptable when:

- A user can install the unpacked extension in Chrome.
- A user can configure a custom OpenAI-compatible model with `baseURL`, `apiKey`, and `model`.
- A user can right-click a normal image and generate a prompt.
- A user can use picker mode to select an image.
- The result can be generated in Chinese or English.
- API keys are not accessible to content scripts.
- The extension shows clear errors for missing config, permission denial, unauthorized API responses, and invalid model output.
- Prompt history stores results locally without storing secrets.

## 19. Implementation Notes

Base URL normalization:

- Trim trailing slashes from `baseURL`.
- Ensure `endpointPath` begins with `/`.
- Join as `${baseURL}${endpointPath}`.
- Reject non-HTTP(S) URLs.

Custom header handling:

- Allow advanced users to set additional headers.
- Block users from overriding `Authorization` and `Content-Type` in extra headers.
- Generate `Authorization: Bearer <apiKey>` internally.

Image payload handling:

- Prefer compressed PNG or JPEG data URL for screenshot fallback.
- Enforce a maximum payload size before calling the model.
- If an image is too large, downscale before sending.

History retention:

- Store the most recent 100 results by default.
- Allow users to clear all history.
- Store thumbnail data only if the user enables it; otherwise store prompt text and page metadata.

## 20. External Documentation References

- Chrome Extensions context menus: https://developer.chrome.com/docs/extensions/reference/api/contextMenus
- Chrome Extensions activeTab: https://developer.chrome.com/docs/extensions/develop/concepts/activeTab
- Chrome Extensions side panel: https://developer.chrome.com/docs/extensions/reference/api/sidePanel
- Chrome Extensions storage: https://developer.chrome.com/docs/extensions/reference/api/storage
- Chrome Extensions permissions: https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions
- OpenAI image and vision guide: https://platform.openai.com/docs/guides/vision
- Gemini image understanding: https://ai.google.dev/gemini-api/docs/image-understanding
- Anthropic vision: https://docs.anthropic.com/en/docs/build-with-claude/vision
- OpenRouter image inputs: https://openrouter.ai/docs/features/multimodal/images
