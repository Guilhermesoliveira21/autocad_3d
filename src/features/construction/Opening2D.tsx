import { Arc, Circle, Group, Line, Rect, Text } from "react-konva";
import type Konva from "konva";

import { activeProject, usePlanStore } from "../../store";
import { isEntityLocked } from "../layers/layerModel";
import { PPM } from "../dimensions/geometry";
import type { Door, Wall, WallOpening } from "../../types";

import {
  clampOpeningOffset,
  isRenderableOpening,
  projectPointToWall,
  wallLength,
  openingOverlap,
} from "./openingGeometry";

const OPENING_STYLE = {
  background: "#F1F0E9",

  frame: "#B8AEA0",
  frameBorder: "#555C57",

  doorFill: "#D4C4AD",
  doorBorder: "#6B6256",

  arc: "#858D85",
  handle: "#555B57",

  glass: "#DCEEF2",
  glassBorder: "#78949C",

  windowFrame: "#D4DAD9",
  windowBorder: "#596B70",

  selected: "#2563EB",
};

interface DrawingProps {
  width: number;
  thickness: number;
  scale: number;
}

/* =========================================
   BATENTES
========================================= */

function OpeningFrame({
  width,
  thickness,
  scale,
  color = OPENING_STYLE.frame,
}: DrawingProps & {
  color?: string;
}) {
  const frameWidth = Math.min(0.035 * PPM, width * 0.08);

  const lineWidth = 0.8 / scale;

  return (
    <>
      {/* Batente esquerdo */}
      <Rect
        x={-width / 2}
        y={-thickness / 2}
        width={frameWidth}
        height={thickness}
        fill={color}
        stroke={OPENING_STYLE.frameBorder}
        strokeWidth={lineWidth}
        listening={false}
      />

      {/* Batente direito */}
      <Rect
        x={width / 2 - frameWidth}
        y={-thickness / 2}
        width={frameWidth}
        height={thickness}
        fill={color}
        stroke={OPENING_STYLE.frameBorder}
        strokeWidth={lineWidth}
        listening={false}
      />
    </>
  );
}

/* =========================================
   PORTAS DE CORRER
========================================= */

function SlidingDoorDrawing({
  door,
  width,
  thickness,
  scale,
}: DrawingProps & {
  door: Door;
}) {
  const left = -width / 2;
  const right = width / 2;

  const frameWidth = Math.min(0.035 * PPM, width * 0.08);

  const innerWidth = width - frameWidth * 2;

  const panelWidth = innerWidth * 0.54;

  const panelThickness = Math.min(0.04 * PPM, thickness * 0.3);

  const trackOffset = thickness * 0.25;

  const leftPanelX = left + frameWidth;
  const rightPanelX = right - frameWidth - panelWidth;

  return (
    <>
      {/* Trilho superior */}
      <Line
        points={[
          left + frameWidth,
          -trackOffset,
          right - frameWidth,
          -trackOffset,
        ]}
        stroke={OPENING_STYLE.frameBorder}
        strokeWidth={0.7 / scale}
        listening={false}
      />

      {/* Trilho inferior */}
      <Line
        points={[
          left + frameWidth,
          trackOffset,
          right - frameWidth,
          trackOffset,
        ]}
        stroke={OPENING_STYLE.frameBorder}
        strokeWidth={0.7 / scale}
        listening={false}
      />

      {/* Primeira folha */}
      <Rect
        x={leftPanelX}
        y={-trackOffset - panelThickness / 2}
        width={panelWidth}
        height={panelThickness}
        fill={door.color || OPENING_STYLE.doorFill}
        stroke={OPENING_STYLE.doorBorder}
        strokeWidth={0.8 / scale}
        listening={false}
      />

      {/* Segunda folha */}
      <Rect
        x={rightPanelX}
        y={trackOffset - panelThickness / 2}
        width={panelWidth}
        height={panelThickness}
        fill={door.color || OPENING_STYLE.doorFill}
        stroke={OPENING_STYLE.doorBorder}
        strokeWidth={0.8 / scale}
        listening={false}
      />

      {/* Puxador */}
      <Line
        points={[
          leftPanelX + panelWidth * 0.85,
          -trackOffset - panelThickness,
          leftPanelX + panelWidth * 0.85,
          -trackOffset + panelThickness,
        ]}
        stroke={OPENING_STYLE.handle}
        strokeWidth={1.2 / scale}
        lineCap="round"
        listening={false}
      />

      <OpeningFrame width={width} thickness={thickness} scale={scale} />
    </>
  );
}

/* =========================================
   PORTAS DE ABRIR
========================================= */

function DoorDrawing({
  door,
  width,
  thickness,
  scale,
}: DrawingProps & {
  door: Door;
}) {
  if (door.openingType === "sliding") {
    return (
      <SlidingDoorDrawing
        door={door}
        width={width}
        thickness={thickness}
        scale={scale}
      />
    );
  }

  const frameWidth = Math.min(0.035 * PPM, width * 0.08);
  const leafThickness = Math.min(0.035 * PPM, width * 0.06);
  const innerWidth = width - frameWidth * 2;
  const isLeft = door.openingSide === "left";
  const vertical = door.openingDirection === "inside" ? 1 : -1;
  const angle = Number.isFinite(door.openAngle)
    ? Math.max(0, Math.min(180, door.openAngle))
    : 90;
  const pivot = door.openingType === "pivot";
  const count = !pivot && door.leaves >= 2 ? 2 : 1;
  const leafLength = innerWidth / count;
  const arcWidth = Math.min(0.75 / scale, leafLength);

  return (
    <>
      {Array.from({ length: count }, (_, index) => {
        const left = count === 2 ? index === 0 : isLeft;
        const direction = left ? 1 : -1;
        // Pivot offset is illustrative: the model has no exact pivot position.
        const pivotInset = pivot ? leafLength * 0.15 : 0;
        const hingeX = direction * (-innerWidth / 2 + pivotInset);
        const rotation = direction * vertical * angle;
        const closedAngle = left ? 0 : 180;
        const openAngle = closedAngle + rotation;
        const radius = leafLength - pivotInset;
        const localX = left ? -pivotInset : -radius;
        return (
          <Group key={index} x={hingeX} listening={false}>
            {angle > 0 && (
              <Arc
                innerRadius={Math.max(0, radius - arcWidth)}
                outerRadius={radius}
                angle={angle}
                rotation={Math.min(closedAngle, openAngle)}
                fill={OPENING_STYLE.arc}
                opacity={0.85}
              />
            )}
            <Group rotation={rotation}>
              <Rect
                x={localX}
                y={-leafThickness / 2}
                width={leafLength}
                height={leafThickness}
                fill={door.color || OPENING_STYLE.doorFill}
                stroke={OPENING_STYLE.doorBorder}
                strokeWidth={0.8 / scale}
              />
              {leafLength * scale >= 24 && (
                <Line
                  points={[
                    direction * radius * 0.85,
                    -leafThickness / 2,
                    direction * radius * 0.85,
                    -leafThickness / 2 - 3 / scale,
                  ]}
                  stroke={OPENING_STYLE.handle}
                  strokeWidth={1.2 / scale}
                  lineCap="round"
                />
              )}
            </Group>
            <Circle radius={1.4 / scale} fill={OPENING_STYLE.doorBorder} />
          </Group>
        );
      })}
      <OpeningFrame width={width} thickness={thickness} scale={scale} />
    </>
  );
}

/* =========================================
   JANELAS
========================================= */

function WindowDrawing({
  opening,
  width,
  thickness,
  scale,
}: DrawingProps & {
  opening: Extract<WallOpening, { kind: "window" }>;
}) {
  const left = -width / 2;

  const frameWidth = Math.min(0.035 * PPM, width * 0.08, thickness * 0.2);

  const frameDepth = thickness * 0.76;

  const innerWidth = width - frameWidth * 2;

  const innerDepth = Math.max(0.01, frameDepth - frameWidth * 2);

  const leaves = Math.max(
    1,
    Math.min(
      12,
      Math.floor(Number.isFinite(opening.leaves) ? opening.leaves : 1),
    ),
  );

  const leafWidth = innerWidth / leaves;

  const frameColor = opening.color || OPENING_STYLE.windowFrame;
  const glassColor =
    opening.glassType === "smoked"
      ? "#91A4AD"
      : opening.glassType === "frosted"
        ? "#E8EFF0"
        : opening.glassType === "reflective"
          ? "#A7C2CB"
          : OPENING_STYLE.glass;

  return (
    <>
      {/* Marco externo da janela */}
      <Rect
        x={left}
        y={-frameDepth / 2}
        width={width}
        height={frameDepth}
        fill={frameColor}
        stroke={OPENING_STYLE.windowBorder}
        strokeWidth={0.8 / scale}
        listening={false}
      />

      {/* Folhas e vidros */}
      {Array.from({ length: leaves }, (_, index) => {
        const leafX = left + frameWidth + index * leafWidth;

        const margin = Math.min(frameWidth * 0.45, leafWidth * 0.15);

        return (
          <Group key={`window-leaf-${index}`} listening={false}>
            {/* Esquadria da folha */}
            <Rect
              x={leafX}
              y={-innerDepth / 2}
              width={leafWidth}
              height={innerDepth}
              fill={frameColor}
              stroke={OPENING_STYLE.windowBorder}
              strokeWidth={0.65 / scale}
            />

            {/* Vidro */}
            <Rect
              x={leafX + margin}
              y={-innerDepth / 2 + margin}
              width={Math.max(0.01, leafWidth - margin * 2)}
              height={Math.max(0.01, innerDepth - margin * 2)}
              fillLinearGradientStartPoint={{
                x: 0,
                y: -innerDepth / 2,
              }}
              fillLinearGradientEndPoint={{
                x: 0,
                y: innerDepth / 2,
              }}
              fillLinearGradientColorStops={[
                0,
                "#F3FAFB",
                0.45,
                glassColor,
                1,
                "#BFDCE3",
              ]}
              stroke={OPENING_STYLE.glassBorder}
              strokeWidth={0.5 / scale}
            />

            {/* Linha central do vidro */}
            <Line
              points={[leafX + margin, 0, leafX + leafWidth - margin, 0]}
              stroke={OPENING_STYLE.glassBorder}
              strokeWidth={0.5 / scale}
              opacity={0.7}
            />
          </Group>
        );
      })}

      {/* Linha superior da esquadria */}
      <Line
        points={[left, -frameDepth / 2, left + width, -frameDepth / 2]}
        stroke={OPENING_STYLE.windowBorder}
        strokeWidth={0.8 / scale}
        listening={false}
      />

      {/* Linha inferior da esquadria */}
      <Line
        points={[left, frameDepth / 2, left + width, frameDepth / 2]}
        stroke={OPENING_STYLE.windowBorder}
        strokeWidth={0.8 / scale}
        listening={false}
      />

      {/* Encontros com a parede */}
      <Line
        points={[left, -thickness / 2, left, thickness / 2]}
        stroke={OPENING_STYLE.windowBorder}
        strokeWidth={0.8 / scale}
        listening={false}
      />

      <Line
        points={[left + width, -thickness / 2, left + width, thickness / 2]}
        stroke={OPENING_STYLE.windowBorder}
        strokeWidth={0.8 / scale}
        listening={false}
      />
    </>
  );
}

/* =========================================
   COMPONENTE PRINCIPAL
========================================= */

interface Opening2DProps {
  opening: WallOpening;
  wall: Wall;
  scale?: number;
  backgroundColor?: string;
}

export function Opening2D({
  opening,
  wall,
  scale = 1,
  backgroundColor = OPENING_STYLE.background,
}: Opening2DProps) {
  const selected = usePlanStore(
    (state) =>
      state.selected?.id === opening.id &&
      state.selected?.type === opening.kind,
  );

  const tool = usePlanStore((state) => state.tool);

  const setSelected = usePlanStore((state) => state.setSelected);

  const update = usePlanStore((state) => state.updateOpening);
  const project = usePlanStore(activeProject);
  const locked =
    isEntityLocked(
      project,
      opening,
      opening.kind === "door" ? "doors" : "windows",
    ) || isEntityLocked(project, wall, "walls");
  const canDrag = tool === "select" && !locked;

  if (!isRenderableOpening(opening, wall)) {
    return null;
  }

  const safeScale =
    Number.isFinite(scale) && scale > 0 ? Math.max(scale, 0.01) : 1;

  const dx = wall.end.x - wall.start.x;
  const dy = wall.end.y - wall.start.y;

  const length = wallLength(wall);

  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

  const offset = clampOpeningOffset(opening.offset, opening.width, length);

  const x = (wall.start.x + dx * offset) * PPM;

  const y = (wall.start.y + dy * offset) * PPM;

  const width = opening.width * PPM;

  // Espessura real da parede.
  const thickness = wall.thickness * PPM;

  if (
    !Number.isFinite(width) ||
    !Number.isFinite(thickness) ||
    !Number.isFinite(length) ||
    width <= 0 ||
    thickness <= 0 ||
    length <= 0
  ) {
    return null;
  }

  const boundToWall = (position: { x: number; y: number }) => {
    const projection = projectPointToWall(
      {
        x: position.x / PPM,
        y: position.y / PPM,
      },
      wall,
    );

    if (!projection) {
      return { x, y };
    }

    const bounded = clampOpeningOffset(
      projection.offset,
      opening.width,
      length,
    );

    return {
      x: (wall.start.x + dx * bounded) * PPM,

      y: (wall.start.y + dy * bounded) * PPM,
    };
  };

  const finishDrag = (event: Konva.KonvaEventObject<DragEvent>) => {
    event.cancelBubble = true;

    const position = boundToWall(event.target.position());

    const projection = projectPointToWall(
      {
        x: position.x / PPM,
        y: position.y / PPM,
      },
      wall,
    );

    event.target.position(position);

    if (!projection || !canDrag) {
      event.target.position({ x, y });
      return;
    }
    const nextOffset = clampOpeningOffset(
      projection.offset,
      opening.width,
      length,
    );
    // The store remains responsible for validating and committing the change.
    if (
      openingOverlap(
        project.openings ?? [],
        opening.wallId,
        nextOffset,
        opening.width,
        length,
        opening.id,
      )
    ) {
      event.target.position({ x, y });
      update(opening.id, { offset: nextOffset });
      return;
    }
    update(opening.id, { offset: nextOffset });
    const committed = activeProject(usePlanStore.getState()).openings.find(
      (item) => item.id === opening.id,
    );
    const committedOffset = committed?.offset ?? offset;
    event.target.position({
      x: (wall.start.x + dx * committedOffset) * PPM,
      y: (wall.start.y + dy * committedOffset) * PPM,
    });
  };

  const selectOpening = () => {
    if (tool !== "select") return;

    setSelected({
      type: opening.kind,
      id: opening.id,
    });
  };

  return (
    <Group
      x={x}
      y={y}
      rotation={angle}
      draggable={canDrag}
      dragBoundFunc={function (absolutePosition) {
        // O dragBoundFunc utiliza coordenadas
        // absolutas. Converte para coordenadas
        // locais antes de projetar na parede.
        const parent = this.getParent();

        if (!parent) {
          return absolutePosition;
        }

        const transform = parent.getAbsoluteTransform().copy();

        const localPosition = transform.copy().invert().point(absolutePosition);

        const bounded = boundToWall(localPosition);

        return transform.point(bounded);
      }}
      onMouseEnter={(event) => {
        if (tool !== "select") return;

        const stage = event.target.getStage();

        if (stage) {
          stage.container().style.cursor = locked ? "default" : "move";
        }
      }}
      onMouseLeave={(event) => {
        const stage = event.target.getStage();

        if (stage) {
          stage.container().style.cursor = "default";
        }
      }}
      onMouseDown={(event) => {
        if (tool === "select") event.cancelBubble = true;
      }}
      onClick={(event) => {
        if (tool !== "select") return;

        event.cancelBubble = true;

        selectOpening();
      }}
      onTap={(event) => {
        if (tool !== "select") return;

        event.cancelBubble = true;

        selectOpening();
      }}
      onDragStart={(event) => {
        event.cancelBubble = true;

        selectOpening();
      }}
      onDragEnd={finishDrag}
    >
      {/* Máscara visual da abertura.
          Cobre o preenchimento e os contornos
          existentes da parede. */}
      <Rect
        x={-width / 2}
        y={-thickness / 2 - 1 / safeScale}
        width={width}
        height={thickness + 2 / safeScale}
        fill={backgroundColor}
        strokeEnabled={false}
      />

      {/* Representação arquitetônica */}
      {opening.kind === "door" ? (
        <DoorDrawing
          door={opening}
          width={width}
          thickness={thickness}
          scale={safeScale}
        />
      ) : (
        <WindowDrawing
          opening={opening}
          width={width}
          thickness={thickness}
          scale={safeScale}
        />
      )}

      {/* Destaque da seleção */}
      {selected && (
        <>
          <Rect
            x={-width / 2 - 2 / safeScale}
            y={-thickness / 2 - 3 / safeScale}
            width={width + 4 / safeScale}
            height={thickness + 6 / safeScale}
            stroke={OPENING_STYLE.selected}
            strokeWidth={1.3 / safeScale}
            dash={[4 / safeScale, 3 / safeScale]}
            cornerRadius={2 / safeScale}
            listening={false}
          />

          <Text
            x={-Math.max(width, 65 / safeScale) / 2}
            y={-thickness / 2 - 20 / safeScale}
            width={Math.max(width, 65 / safeScale)}
            align="center"
            text={`${opening.width.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m`}
            fontFamily="Inter, sans-serif"
            fontSize={11 / safeScale}
            fontStyle="bold"
            fill={OPENING_STYLE.selected}
            listening={false}
          />
        </>
      )}
    </Group>
  );
}
