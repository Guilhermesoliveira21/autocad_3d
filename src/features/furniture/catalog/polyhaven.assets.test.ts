/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { POLYHAVEN_ASSET_MANIFEST } from './polyhaven'

describe('ativos locais Poly Haven', () => {
  it('mantém os vinte pacotes GLTF completos e suas miniaturas', () => {
    expect(POLYHAVEN_ASSET_MANIFEST).toHaveLength(20)
    for (const asset of POLYHAVEN_ASSET_MANIFEST) {
      const modelPath = resolve('public', asset.localPath.slice(1))
      const thumbnailPath = resolve('public/assets/thumbnails/polyhaven', `${asset.sourceId}.webp`)
      expect(existsSync(modelPath), asset.sourceId).toBe(true)
      expect(existsSync(thumbnailPath), asset.sourceId).toBe(true)
      const gltf = JSON.parse(readFileSync(modelPath, 'utf8')) as { buffers?: Array<{ uri?: string }>; images?: Array<{ uri?: string }> }
      for (const dependency of [...(gltf.buffers ?? []), ...(gltf.images ?? [])]) {
        if (dependency.uri?.startsWith('data:')) continue
        expect(existsSync(resolve(dirname(modelPath), dependency.uri ?? '')), `${asset.sourceId}: ${dependency.uri}`).toBe(true)
      }
    }
  })
})
