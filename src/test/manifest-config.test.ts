import { describe, expect, it } from 'vitest'
import manifest from '../../manifest.config'

describe('manifest config', () => {
  it('declares a keyboard command for image picker mode', () => {
    expect(manifest.commands).toMatchObject({
      'start-image-picker': {
        description: 'Start image picker mode',
        suggested_key: {
          default: 'Ctrl+Shift+Y',
          mac: 'Command+Shift+Y',
        },
      },
    })
  })
})
