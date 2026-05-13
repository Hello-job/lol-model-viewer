# Image Prompt Reverse Extension MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first runnable Chrome/Edge MV3 extension skeleton for reverse-engineering image-generation prompts with custom OpenAI-compatible model configs.

**Architecture:** The extension uses a Manifest V3 service worker for context-menu events, provider calls, and secret access. Content scripts detect selected images and picker-mode targets, while React pages provide popup, side panel, and options UI. Pure TypeScript modules handle config validation, image normalization, provider request construction, and prompt result parsing so they can be tested with Vitest.

**Tech Stack:** TypeScript, React, Vite, Vitest, zod, Chrome Extension MV3 APIs.

---

## File Map

- Create `package.json`: npm scripts and dependencies.
- Create `pnpm-workspace.yaml`: workspace marker for pnpm.
- Create `tsconfig.json`: TypeScript project config.
- Create `tsconfig.node.json`: Vite config TypeScript settings.
- Create `vite.config.ts`: multi-entry extension build.
- Create `vitest.config.ts`: unit test config.
- Create `manifest.config.ts`: typed manifest source.
- Create `public/icons/icon.svg`: development icon.
- Create `src/background/service-worker.ts`: extension startup, menu registration, and message routing.
- Create `src/background/context-menu.ts`: context menu registration.
- Create `src/background/message-router.ts`: typed runtime message handling.
- Create `src/content/image-detector.ts`: DOM image target extraction.
- Create `src/content/image-picker.ts`: click-to-pick mode.
- Create `src/content/content-script.ts`: runtime message bridge for picker mode.
- Create `src/image/normalize-image.ts`: image payload normalization and size guards.
- Create `src/providers/types.ts`: provider and prompt shared types.
- Create `src/providers/openai-compatible.ts`: OpenAI-compatible request construction and response parsing.
- Create `src/prompt/result-schema.ts`: zod schema for prompt JSON.
- Create `src/prompt/templates.ts`: prompt instruction builder.
- Create `src/storage/settings-store.ts`: provider config validation and storage helpers.
- Create `src/storage/secret-store.ts`: API key storage helpers.
- Create `src/storage/history-store.ts`: local prompt history helpers.
- Create `src/ui/options/OptionsApp.tsx`: model settings UI.
- Create `src/ui/options/main.tsx`: options entry.
- Create `src/ui/options/index.html`: options HTML shell.
- Create `src/ui/popup/PopupApp.tsx`: quick action UI.
- Create `src/ui/popup/main.tsx`: popup entry.
- Create `src/ui/popup/index.html`: popup HTML shell.
- Create `src/ui/sidepanel/SidePanelApp.tsx`: result display UI.
- Create `src/ui/sidepanel/main.tsx`: side panel entry.
- Create `src/ui/sidepanel/index.html`: side panel HTML shell.
- Create `src/ui/shared/styles.css`: shared UI styles.
- Create `src/test/*.test.ts`: unit tests for settings, prompt parsing, and provider request construction.

## Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `vitest.config.ts`
- Create: `manifest.config.ts`
- Create: `public/icons/icon.svg`

- [ ] **Step 1: Create package and config files**

Create a Vite React TypeScript extension project with scripts:

```json
{
  "scripts": {
    "dev": "vite --host 0.0.0.0",
    "build": "tsc -b && vite build",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 2: Install dependencies**

Run: `pnpm install`

Expected: dependencies install without errors and a `pnpm-lock.yaml` file is created.

- [ ] **Step 3: Verify baseline config**

Run: `pnpm test`

Expected: Vitest starts and reports no tests or the current failing tests from later tasks.

## Task 2: Core Types and Settings Validation

**Files:**
- Create: `src/providers/types.ts`
- Create: `src/storage/settings-store.ts`
- Test: `src/test/settings-store.test.ts`

- [ ] **Step 1: Write failing tests**

Test these behaviors:

```ts
import { describe, expect, it } from 'vitest'
import { normalizeEndpoint, providerConfigSchema } from '../storage/settings-store'

describe('settings-store', () => {
  it('normalizes a base URL and endpoint path into one endpoint URL', () => {
    expect(normalizeEndpoint('https://api.example.com/v1/', '/chat/completions')).toBe(
      'https://api.example.com/v1/chat/completions',
    )
  })

  it('rejects non-http base URLs', () => {
    expect(() => normalizeEndpoint('file:///tmp/model', '/v1/chat/completions')).toThrow(
      'Base URL must use http or https',
    )
  })

  it('validates a custom OpenAI-compatible config', () => {
    const parsed = providerConfigSchema.parse({
      id: 'cfg_1',
      name: 'Custom Gateway',
      type: 'openai-compatible',
      baseURL: 'https://api.example.com/v1',
      endpointPath: '/chat/completions',
      model: 'vision-model',
      apiKeyRef: 'sec_1',
      imageMode: 'base64',
      enabled: true,
      timeoutMs: 60000,
      temperature: 0.3,
    })

    expect(parsed.type).toBe('openai-compatible')
  })
})
```

- [ ] **Step 2: Run tests and verify red**

Run: `pnpm test src/test/settings-store.test.ts`

Expected: FAIL because `settings-store` does not exist.

- [ ] **Step 3: Implement minimal settings code**

Define `ProviderType`, `ImageMode`, `ModelProviderConfig`, `providerConfigSchema`, and `normalizeEndpoint`.

- [ ] **Step 4: Run tests and verify green**

Run: `pnpm test src/test/settings-store.test.ts`

Expected: PASS.

## Task 3: Prompt Result Parsing

**Files:**
- Create: `src/prompt/result-schema.ts`
- Test: `src/test/result-schema.test.ts`

- [ ] **Step 1: Write failing tests**

Test strict prompt JSON parsing and markdown fence stripping:

```ts
import { describe, expect, it } from 'vitest'
import { parsePromptResult } from '../prompt/result-schema'

describe('parsePromptResult', () => {
  it('parses prompt JSON wrapped in a markdown code fence', () => {
    const result = parsePromptResult(````json
{"language":"zh","summary":"一张产品图","prompt":"高质量产品摄影","negativePrompt":"模糊","styleTags":["产品"],"subject":"耳机","composition":"居中","lighting":"柔光","camera":"50mm","colors":"黑色和银色","qualityHints":["sharp focus"],"modelSpecific":{"general":"高质量产品摄影"}}
````)

    expect(result.prompt).toBe('高质量产品摄影')
  })

  it('throws a clear error for invalid prompt JSON', () => {
    expect(() => parsePromptResult('not json')).toThrow('Model returned invalid JSON')
  })
})
```

- [ ] **Step 2: Run tests and verify red**

Run: `pnpm test src/test/result-schema.test.ts`

Expected: FAIL because `result-schema` does not exist.

- [ ] **Step 3: Implement parser and zod schema**

Implement `promptResultSchema`, `stripJsonFence`, and `parsePromptResult`.

- [ ] **Step 4: Run tests and verify green**

Run: `pnpm test src/test/result-schema.test.ts`

Expected: PASS.

## Task 4: OpenAI-Compatible Provider Adapter

**Files:**
- Create: `src/providers/openai-compatible.ts`
- Create: `src/prompt/templates.ts`
- Test: `src/test/openai-compatible.test.ts`

- [ ] **Step 1: Write failing tests**

Test request URL, authorization, image payload, and response parsing:

```ts
import { describe, expect, it, vi } from 'vitest'
import { buildOpenAICompatibleRequest, generatePromptWithOpenAICompatible } from '../providers/openai-compatible'

describe('openai-compatible provider', () => {
  it('builds a chat completions request with a base64 image', () => {
    const request = buildOpenAICompatibleRequest({
      config: {
        id: 'cfg_1',
        name: 'Gateway',
        type: 'openai-compatible',
        baseURL: 'https://api.example.com/v1/',
        endpointPath: '/chat/completions',
        model: 'vision-model',
        apiKeyRef: 'sec_1',
        imageMode: 'base64',
        enabled: true,
        timeoutMs: 60000,
        temperature: 0.3,
      },
      apiKey: 'sk-test',
      image: {
        sourceKind: 'image-url',
        mimeType: 'image/png',
        dataUrl: 'data:image/png;base64,abc',
        pageUrl: 'https://example.com',
      },
      language: 'zh',
      template: 'general',
    })

    expect(request.url).toBe('https://api.example.com/v1/chat/completions')
    expect(request.init.headers).toMatchObject({ Authorization: 'Bearer sk-test' })
  })

  it('parses choices[0].message.content as prompt result', async () => {
    const fetcher = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content:
                  '{"language":"en","summary":"Poster","prompt":"cinematic poster","negativePrompt":"blur","styleTags":["cinematic"],"subject":"poster","composition":"centered","lighting":"rim light","camera":"35mm","colors":"red and black","qualityHints":["high detail"],"modelSpecific":{"general":"cinematic poster"}}',
              },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    )

    const result = await generatePromptWithOpenAICompatible({
      fetcher,
      apiKey: 'sk-test',
      config: {
        id: 'cfg_1',
        name: 'Gateway',
        type: 'openai-compatible',
        baseURL: 'https://api.example.com/v1',
        endpointPath: '/chat/completions',
        model: 'vision-model',
        apiKeyRef: 'sec_1',
        imageMode: 'base64',
        enabled: true,
        timeoutMs: 60000,
        temperature: 0.3,
      },
      image: {
        sourceKind: 'image-url',
        mimeType: 'image/png',
        dataUrl: 'data:image/png;base64,abc',
        pageUrl: 'https://example.com',
      },
      language: 'en',
      template: 'general',
    })

    expect(result.prompt).toBe('cinematic poster')
  })
})
```

- [ ] **Step 2: Run tests and verify red**

Run: `pnpm test src/test/openai-compatible.test.ts`

Expected: FAIL because the provider adapter does not exist.

- [ ] **Step 3: Implement adapter and template builder**

Build requests for `/v1/chat/completions`, inject `Authorization: Bearer <apiKey>`, pass image as `image_url.url`, parse `choices[0].message.content`, and validate prompt JSON.

- [ ] **Step 4: Run tests and verify green**

Run: `pnpm test src/test/openai-compatible.test.ts`

Expected: PASS.

## Task 5: Extension Runtime Skeleton

**Files:**
- Create: `src/background/context-menu.ts`
- Create: `src/background/message-router.ts`
- Create: `src/background/service-worker.ts`
- Create: `src/content/image-detector.ts`
- Create: `src/content/image-picker.ts`
- Create: `src/content/content-script.ts`

- [ ] **Step 1: Add context menu and message types**

Create a context menu item with id `reverse-image-prompt` for image contexts and route messages for `START_PICKER`, `IMAGE_PICKED`, and `ANALYSIS_RESULT`.

- [ ] **Step 2: Add image detector**

Implement detection for `img.currentSrc`, `img.src`, CSS background image, and video poster.

- [ ] **Step 3: Add picker mode**

On `START_PICKER`, highlight image candidates and send the selected image descriptor to the background service worker.

- [ ] **Step 4: Build**

Run: `pnpm build`

Expected: TypeScript and Vite build pass.

## Task 6: UI Shell

**Files:**
- Create: `src/ui/shared/styles.css`
- Create: `src/ui/options/OptionsApp.tsx`
- Create: `src/ui/options/main.tsx`
- Create: `src/ui/options/index.html`
- Create: `src/ui/popup/PopupApp.tsx`
- Create: `src/ui/popup/main.tsx`
- Create: `src/ui/popup/index.html`
- Create: `src/ui/sidepanel/SidePanelApp.tsx`
- Create: `src/ui/sidepanel/main.tsx`
- Create: `src/ui/sidepanel/index.html`

- [ ] **Step 1: Add shared tool UI styles**

Use a dense, quiet operations-tool style: neutral background, compact panels, restrained accent color, clear form controls, and stable button dimensions.

- [ ] **Step 2: Add Options UI**

Create fields for name, base URL, endpoint path, model, API key, image mode, language, and save/test buttons.

- [ ] **Step 3: Add Popup UI**

Create quick controls for picker mode, side panel open, current language, and selected model.

- [ ] **Step 4: Add Side Panel UI**

Create empty, loading, result, and error states with copy buttons.

- [ ] **Step 5: Build**

Run: `pnpm build`

Expected: extension assets build into `dist/`.

## Task 7: Manual Load Test

**Files:**
- No new files.

- [ ] **Step 1: Run production build**

Run: `pnpm build`

Expected: build passes.

- [ ] **Step 2: Load extension manually**

Open Chrome or Edge extension management, enable developer mode, and load the `dist/` folder.

- [ ] **Step 3: Verify MVP shell**

Confirm the toolbar popup opens, options page saves a model config, side panel opens, and context menu appears on images.

## Self-Review

Spec coverage:

- Custom OpenAI-compatible provider: covered by Tasks 2 and 4.
- Base URL/API key/model settings: covered by Tasks 2 and 6.
- Right-click image entry: covered by Task 5.
- Picker mode: covered by Task 5.
- Side panel, popup, options UI: covered by Task 6.
- Prompt JSON schema and parsing: covered by Task 3.
- Local-only secret handling: covered by Task 2 foundation, then expanded in later implementation after the first skeleton.
- Full screenshot crop fallback and history persistence: intentionally deferred after this initial project-start plan; they remain Phase 2 from the design spec.

No placeholder markers are intentionally left in this plan. Type names used across tasks match the design spec and the initial implementation target.
