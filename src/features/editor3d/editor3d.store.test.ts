import { beforeAll, describe, expect, it } from 'vitest'

const values = new Map<string, string>()
beforeAll(() => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value), removeItem: (key: string) => values.delete(key), clear: () => values.clear(), key: (index: number) => [...values.keys()][index] ?? null, get length() { return values.size } } })
})

describe('sincronização da edição 3D', () => {
  it('registra uma única alteração ao finalizar o gizmo e permite undo', async () => {
    const { usePlanStore } = await import('@/store')
    const state = usePlanStore.getState()
    state.addFurniture('sofa-2', 1, 1)
    const project = usePlanStore.getState().projects.find(item => item.id === usePlanStore.getState().activeProjectId)!
    const furniture = project.furniture.at(-1)!
    usePlanStore.setState({ history: [], future: [] })

    usePlanStore.getState().beginInteraction()
    usePlanStore.getState().previewFurnitureTransform(furniture.id, { x: 3.2, y: 2.4, rotation: 45 })
    usePlanStore.getState().previewFurnitureTransform(furniture.id, { x: 3.4, y: 2.6, rotation: 60 })
    usePlanStore.getState().commitInteraction()

    const changed = usePlanStore.getState().projects.find(item => item.id === project.id)!.furniture.find(item => item.id === furniture.id)!
    expect(changed).toMatchObject({ x: 3.4, y: 2.6, rotation: 60 })
    expect(usePlanStore.getState().history).toHaveLength(1)
    expect(values.get('arqplan-projects')).toContain('3.4')

    usePlanStore.getState().undo()
    const restored = usePlanStore.getState().projects.find(item => item.id === project.id)!.furniture.find(item => item.id === furniture.id)!
    expect(restored).toMatchObject({ x: 1, y: 1, rotation: 0 })
  })

  it('mantém materiais independentes nas duas faces da parede', async () => {
    const { usePlanStore } = await import('@/store')
    usePlanStore.getState().addWall({ x: 0, y: 0 }, { x: 4, y: 0 })
    const project = usePlanStore.getState().projects.find(item => item.id === usePlanStore.getState().activeProjectId)!, wall = project.walls.at(-1)!
    usePlanStore.getState().updateWallFace(wall.id, 'front', { color: '#d8c09d', material: 'Tinta areia', finish: 'Acetinado', roughness: .68 })
    usePlanStore.getState().updateWallFace(wall.id, 'back', { color: '#78918a', material: 'Tinta sálvia', finish: 'Fosco', roughness: .9 })
    const changed = usePlanStore.getState().projects.find(item => item.id === project.id)!.walls.find(item => item.id === wall.id)!
    expect(changed.faceMaterials?.front?.color).toBe('#d8c09d')
    expect(changed.faceMaterials?.back?.color).toBe('#78918a')
    expect(changed.faceMaterials?.front?.material).not.toBe(changed.faceMaterials?.back?.material)
  })

  it('persiste qualidade gráfica e opções de snap', async () => {
    const { usePlanStore } = await import('@/store')
    usePlanStore.getState().setGraphicsQuality('high')
    usePlanStore.getState().setTransformSnap(.05)
    usePlanStore.getState().setRotationSnap(30)
    expect(usePlanStore.getState()).toMatchObject({ graphicsQuality: 'high', transformSnap: .05, rotationSnap: 30 })
    const persisted = values.get('arqplan-projects') ?? ''
    expect(persisted).toContain('"graphicsQuality":"high"')
    expect(persisted).toContain('"transformSnap":0.05')
  })
})
