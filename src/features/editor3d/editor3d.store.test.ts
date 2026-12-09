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

  it('preserva a seleção durante edições consecutivas de propriedades', async () => {
    const { usePlanStore } = await import('@/store')
    const state = usePlanStore.getState()
    state.addFurniture('sofa-3', 2, 2)
    const selected = usePlanStore.getState().selected
    expect(selected?.type).toBe('furniture')
    const id = selected!.id

    usePlanStore.getState().updateFurniture(id, { color: '#c7aa8c' })
    usePlanStore.getState().updateFurniture(id, { material: 'Tecido bege' })
    usePlanStore.getState().updateFurniture(id, { width: 2.35 })
    usePlanStore.getState().updateFurniture(id, { rotation: 45 })

    expect(usePlanStore.getState().selected).toEqual({ type: 'furniture', id })
    const project = usePlanStore.getState().projects.find(item => item.id === usePlanStore.getState().activeProjectId)!
    expect(project.furniture.find(item => item.id === id)).toMatchObject({ color: '#c7aa8c', material: 'Tecido bege', width: 2.35, rotation: 45 })
  })

  it('substitui o modelo preservando transformação, seleção e histórico', async () => {
    const { usePlanStore } = await import('@/store')
    usePlanStore.getState().addFurniture('microwave', 2.4, 1.6)
    const selected = usePlanStore.getState().selected
    expect(selected?.type).toBe('furniture')
    if (selected?.type !== 'furniture') return
    usePlanStore.getState().updateFurniture(selected.id, { rotation: 35, width: .7 })
    const historyBefore = usePlanStore.getState().history.length
    usePlanStore.getState().replaceFurniture(selected.id, 'pro-microwave-micro-ondas-de-embutir', true)
    const state = usePlanStore.getState()
    const item = state.projects.find(project=>project.id===state.activeProjectId)!.furniture.find(value=>value.id===selected.id)!
    expect(item).toMatchObject({ definitionId: 'pro-microwave-micro-ondas-de-embutir', rotation: 35, width: .7 })
    expect(state.selected).toEqual(selected)
    expect(state.history.length).toBeGreaterThan(historyBefore)
  })

  it('insere e edita um planejado sem duplicar nem perder sua configuração', async () => {
    const { usePlanStore } = await import('@/store')
    const { getPlannedDefinition } = await import('@/features/custom-furniture/catalog/plannedCatalog')
    const config = structuredClone(getPlannedDefinition('planned-wall-cabinet')!.defaults)
    Object.assign(config, { width: 1.2, height: .72, depth: .38, elevation: 1.45, doors: 2, material: 'Freijó', doorMaterial: 'Vidro fumê', handleType: 'Concha', handleMaterial: 'Alumínio' })
    const before = usePlanStore.getState().projects.find(item => item.id === usePlanStore.getState().activeProjectId)!.furniture.length

    usePlanStore.getState().startPlannedFurniturePlacement(config)
    expect(usePlanStore.getState()).toMatchObject({ tool: 'place-furniture', pendingPlannedFurniture: config })
    usePlanStore.getState().placePendingPlannedFurniture(8, 8)

    const selected = usePlanStore.getState().selected!
    const project = usePlanStore.getState().projects.find(item => item.id === usePlanStore.getState().activeProjectId)!
    const furniture = project.furniture.find(item => item.id === selected.id)!
    expect(project.furniture).toHaveLength(before + 1)
    expect(furniture).toMatchObject({ id: selected.id, width: 1.2, height: .72, depth: .38, elevation: 1.45, placementType: 'wall' })
    expect(furniture.customProperties).toMatchObject({ planned: true, doors: 2, doorMaterial: 'Vidro fumê', handleType: 'Concha', handleMaterial: 'Alumínio' })

    const original = { x: furniture.x, y: furniture.y, rotation: furniture.rotation }
    usePlanStore.getState().updatePlannedFurniture(furniture.id, { ...config, width: 1.4, drawers: 2 })
    const updatedProject = usePlanStore.getState().projects.find(item => item.id === project.id)!
    const updated = updatedProject.furniture.find(item => item.id === furniture.id)!
    expect(updatedProject.furniture).toHaveLength(before + 1)
    expect(updated).toMatchObject({ id: furniture.id, width: 1.4, ...original })
    expect(updated.customProperties).toMatchObject({ drawers: 2, doorMaterial: 'Vidro fumê' })
  })
})
