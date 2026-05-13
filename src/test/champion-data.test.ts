import { describe, expect, it } from 'vitest'
import { getAdjacentChampionId, getChampionViewModel, pedestalModelUrl } from '../ui/champions/champion-data'

describe('champion selection data', () => {
  it('maps each available champion selection to its own model and skills', () => {
    const yasuo = getChampionViewModel('yasuo')
    const jinx = getChampionViewModel('jinx')
    const lux = getChampionViewModel('lux')

    expect(yasuo.modelUrl).toBe('/champions/models/yasuo.glb')
    expect(jinx.modelUrl).toBe('/champions/models/jks.glb')
    expect(lux.modelUrl).toBe('/champions/models/lks.glb')
    expect([yasuo.name, jinx.name, lux.name]).toEqual(['亚索', '金克丝', '拉克丝'])

    expect(jinx.skills.map((skill) => skill.name)).not.toEqual(yasuo.skills.map((skill) => skill.name))
    expect(lux.skills.map((skill) => skill.name)).not.toEqual(yasuo.skills.map((skill) => skill.name))
  })

  it('uses the custom pedestal GLB asset', () => {
    expect(pedestalModelUrl).toBe('/champions/models/dizuo.glb')
  })

  it('cycles through only selectable champions for arrow navigation', () => {
    expect(getAdjacentChampionId('yasuo', 'next')).toBe('jinx')
    expect(getAdjacentChampionId('jinx', 'next')).toBe('lux')
    expect(getAdjacentChampionId('lux', 'next')).toBe('yasuo')

    expect(getAdjacentChampionId('yasuo', 'previous')).toBe('lux')
    expect(getAdjacentChampionId('lux', 'previous')).toBe('jinx')
  })
})
