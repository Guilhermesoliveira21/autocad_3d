export type ProjectPoint3D = { x: number; y: number; z: number }
export const projectToScene = (x: number, y: number, elevation = 0): ProjectPoint3D => ({ x, y: elevation, z: y })
export const sceneToProject = ({ x, y, z }: ProjectPoint3D) => ({ x, y: z, elevation: Math.max(0, y) })
export const projectRotationToScene = (degrees: number) => -degrees * Math.PI / 180
export const sceneRotationToProject = (radians: number) => ((-radians * 180 / Math.PI) % 360 + 360) % 360
