import { describe, expect, it } from 'vitest'
import { parsePromptResult } from '../prompt/result-schema'

describe('parsePromptResult', () => {
  it('parses prompt JSON wrapped in a markdown code fence', () => {
    const raw = [
      '```json',
      '{"language":"zh","summary":"一张产品图","prompt":"高质量产品摄影","negativePrompt":"模糊","styleTags":["产品"],"subject":"耳机","composition":"居中","lighting":"柔光","camera":"50mm","colors":"黑色和银色","qualityHints":["sharp focus"],"modelSpecific":{"general":"高质量产品摄影"}}',
      '```',
    ].join('\n')

    const result = parsePromptResult(raw)

    expect(result.prompt).toBe('高质量产品摄影')
  })

  it('throws a clear error for invalid prompt JSON', () => {
    expect(() => parsePromptResult('not json')).toThrow('Model returned invalid JSON')
  })
})
