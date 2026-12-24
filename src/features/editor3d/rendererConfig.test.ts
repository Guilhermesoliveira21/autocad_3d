import { describe, expect, it } from 'vitest'
import { ACESFilmicToneMapping, SRGBColorSpace } from 'three'
import { getRendererConfig } from './rendererConfig'

describe('configuração central do renderer 3D', () => {
  it('mantém saída sRGB e tone mapping ACES em todos os níveis', () => {
    for (const quality of ['performance', 'balanced', 'high', 'ultra'] as const) {
      expect(getRendererConfig(quality)).toMatchObject({
        outputColorSpace: SRGBColorSpace,
        toneMapping: ACESFilmicToneMapping,
        powerPreference: 'high-performance',
      })
    }
  })

  it('reduz o render target de transmissão nos modos interativos leves', () => {
    expect(getRendererConfig('performance').transmissionResolutionScale).toBe(0.5)
    expect(getRendererConfig('balanced').transmissionResolutionScale).toBe(0.75)
    expect(getRendererConfig('ultra').transmissionResolutionScale).toBe(1)
  })

  it('limita multiplicadores de exposição inválidos ou extremos', () => {
    expect(getRendererConfig('balanced', Number.NaN).toneMappingExposure).toBe(1)
    expect(getRendererConfig('balanced', 100).toneMappingExposure).toBe(4)
    expect(getRendererConfig('balanced', 0).toneMappingExposure).toBe(0.25)
  })
})
