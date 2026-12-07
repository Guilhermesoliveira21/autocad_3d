let draggedElectricalId: string | null = null
export const setDraggedElectricalId = (id: string) => { draggedElectricalId = id }
export const getDraggedElectricalId = () => draggedElectricalId
export const clearDraggedElectricalId = () => { draggedElectricalId = null }
