import { describe, expect, it } from 'vitest'
import { projectRotationToScene, projectToScene, sceneRotationToProject, sceneToProject } from './coordinateConverter'
import { snapAngle, snapValue } from './snapping'

describe('coordenadas do editor 3D', () => {
  it('converte entre o plano 2D e a cena sem perda', () => {
    const scene = projectToScene(2.4, 5.8, .3)
    expect(scene).toEqual({ x: 2.4, y: .3, z: 5.8 })
    expect(sceneToProject(scene)).toEqual({ x: 2.4, y: 5.8, elevation: .3 })
  })
  it('preserva o sentido da rotação e aplica snapping', () => {
    expect(sceneRotationToProject(projectRotationToScene(90))).toBe(90)
    expect(snapValue(1.23, .1)).toBeCloseTo(1.2)
    expect(snapAngle(88, 15)).toBe(90)
  })
})
