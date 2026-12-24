import {
  ACESFilmicToneMapping,
  PCFShadowMap,
  SRGBColorSpace,
  type WebGLRendererParameters,
} from 'three'
import type { GraphicsQuality } from './types'
import { getGraphicsQualityProfile } from './components/GraphicsQualitySelector'

export const GRAPHICS_COLOR_PIPELINE = Object.freeze({
  outputColorSpace: SRGBColorSpace,
  toneMapping: ACESFilmicToneMapping,
})

export const GRAPHICS_SHADOWS = Object.freeze({ type: PCFShadowMap })

/** Renderer-only settings. Visual effects never alter the project model. */
export function getRendererConfig(quality: GraphicsQuality, exposureMultiplier = 1) {
  const profile = getGraphicsQualityProfile(quality)
  const exposure = Number.isFinite(exposureMultiplier)
    ? Math.max(0.25, Math.min(4, exposureMultiplier))
    : 1

  return {
    antialias: profile.antialias,
    powerPreference: 'high-performance' as WebGLRendererParameters['powerPreference'],
    outputColorSpace: GRAPHICS_COLOR_PIPELINE.outputColorSpace,
    toneMapping: GRAPHICS_COLOR_PIPELINE.toneMapping,
    toneMappingExposure: profile.exposure * exposure,
    transmissionResolutionScale:
      quality === 'performance' ? 0.5 : quality === 'balanced' ? 0.75 : 1,
  }
}
