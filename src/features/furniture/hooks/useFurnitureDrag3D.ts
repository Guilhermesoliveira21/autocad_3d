import { useCallback, useEffect, useMemo, useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { Plane, Vector2, Vector3, type Group } from 'three'
import { usePlanStore } from '@/store'
import type { FurnitureInstance } from '@/types'
import { sceneToProject } from '@/features/editor3d/utils/coordinateConverter'
import { snapValue } from '@/features/editor3d/utils/snapping'

const DRAG_THRESHOLD_PX = 4
type PointerCaptureTarget = EventTarget & Pick<Element, 'setPointerCapture' | 'hasPointerCapture' | 'releasePointerCapture'>

type DragSession = {
  pointerId: number
  target: PointerCaptureTarget
  start: Vector2
  offset: Vector3
  dragged: boolean
}

type FurnitureDragOptions = {
  item: FurnitureInstance
  objectRef: React.RefObject<Group | null>
  enabled: boolean
  onDraggingChange: (dragging: boolean) => void
}

export function useFurnitureDrag3D({ item, objectRef, enabled, onDraggingChange }: FurnitureDragOptions) {
  const setSelected = usePlanStore(state => state.setSelected)
  const beginInteraction = usePlanStore(state => state.beginInteraction)
  const previewTransform = usePlanStore(state => state.previewFurnitureTransform)
  const commitInteraction = usePlanStore(state => state.commitInteraction)
  const cancelInteraction = usePlanStore(state => state.cancelInteraction)
  const snap = usePlanStore(state => state.transformSnap)
  const plane = useMemo(() => new Plane(new Vector3(0, 1, 0), -item.elevation), [item.elevation])
  const intersection = useMemo(() => new Vector3(), [])
  const session = useRef<DragSession | null>(null)
  const escapeHandler = useRef<((event: KeyboardEvent) => void) | null>(null)

  const finish = useCallback((cancelled: boolean) => {
    if (!session.current) return
    const current = session.current
    session.current = null
    if (current.target.hasPointerCapture(current.pointerId)) current.target.releasePointerCapture(current.pointerId)
    if (escapeHandler.current) window.removeEventListener('keydown', escapeHandler.current, true)
    escapeHandler.current = null
    onDraggingChange(false)
    if (cancelled) cancelInteraction()
    else if (current.dragged) commitInteraction()
    else cancelInteraction()
  }, [cancelInteraction, commitInteraction, onDraggingChange])

  useEffect(() => () => finish(true), [finish])

  const onPointerDown = useCallback((event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    setSelected({ type: 'furniture', id: item.id })
    if (!enabled || item.locked || event.button !== 0 || !objectRef.current) return
    if (!event.ray.intersectPlane(plane, intersection)) return
    beginInteraction()
    const target = event.target as PointerCaptureTarget
    session.current = {
      pointerId: event.pointerId,
      target,
      start: new Vector2(event.clientX, event.clientY),
      offset: objectRef.current.position.clone().sub(intersection),
      dragged: false,
    }
    onDraggingChange(true)
    escapeHandler.current = keyboardEvent => {
      if (keyboardEvent.key === 'Escape') finish(true)
    }
    window.addEventListener('keydown', escapeHandler.current, true)
    target.setPointerCapture(event.pointerId)
  }, [beginInteraction, enabled, finish, intersection, item.id, item.locked, objectRef, onDraggingChange, plane, setSelected])

  const onPointerMove = useCallback((event: ThreeEvent<PointerEvent>) => {
    const current = session.current
    if (!current || current.pointerId !== event.pointerId || !objectRef.current) return
    event.stopPropagation()
    if (!current.dragged && current.start.distanceTo(new Vector2(event.clientX, event.clientY)) < DRAG_THRESHOLD_PX) return
    if (!event.ray.intersectPlane(plane, intersection)) return
    if (!current.dragged) current.dragged = true
    const next = intersection.add(current.offset)
    const project = sceneToProject(next)
    previewTransform(item.id, {
      x: snapValue(project.x, snap),
      y: snapValue(project.y, snap),
      elevation: item.elevation,
    })
  }, [intersection, item.elevation, item.id, objectRef, plane, previewTransform, snap])

  const onPointerUp = useCallback((event: ThreeEvent<PointerEvent>) => {
    if (!session.current || session.current.pointerId !== event.pointerId) return
    event.stopPropagation()
    finish(false)
  }, [finish])

  const onPointerCancel = useCallback((event: ThreeEvent<PointerEvent>) => {
    if (!session.current || session.current.pointerId !== event.pointerId) return
    event.stopPropagation()
    finish(true)
  }, [finish])

  const onLostPointerCapture = useCallback((event: ThreeEvent<PointerEvent>) => {
    if (session.current?.pointerId === event.pointerId) finish(false)
  }, [finish])

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onLostPointerCapture }
}
