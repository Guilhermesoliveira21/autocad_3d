import { memo } from "react";

import type { DimensionSettings, Point, Room } from "../../types";

import { DimensionLine } from "./DimensionLine";

import { formatMeasure, PPM } from "./geometry";

/* =========================================
   TYPES
========================================= */

export type RoomSide = "top" | "bottom" | "left" | "right";

type RoomDimensionsProps = {
  room: Room;
  scale: number;
  settings: DimensionSettings;
  onEdit: (side: RoomSide) => void;
};

type DimensionDefinition = {
  side: RoomSide;
  start: Point;
  end: Point;
  normal: Point;
  value: number;
};

/* =========================================
   CONFIGURATION
========================================= */

const DIMENSION_CONFIG = {
  minScreenLength: 42,
  minScreenOffset: 18,
  minRoomDimension: 0.01,
  minFontSize: 9,
  maxFontSize: 16,
  minInternalOffset: 12,
  maxInternalOffset: 36,
};

/* =========================================
   HELPERS
========================================= */

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

function createDimensions(room: Room): DimensionDefinition[] {
  const x = room.x * PPM;
  const y = room.y * PPM;

  const width = room.width * PPM;
  const height = room.length * PPM;

  return [
    {
      side: "top",
      start: { x, y },
      end: { x: x + width, y },
      normal: { x: 0, y: -1 },
      value: room.width,
    },

    {
      side: "bottom",
      start: { x, y: y + height },
      end: { x: x + width, y: y + height },
      normal: { x: 0, y: 1 },
      value: room.width,
    },

    {
      side: "left",
      start: { x, y },
      end: { x, y: y + height },
      normal: { x: -1, y: 0 },
      value: room.length,
    },

    {
      side: "right",
      start: { x: x + width, y },
      end: { x: x + width, y: y + height },
      normal: { x: 1, y: 0 },
      value: room.length,
    },
  ];
}

/* =========================================
   COMPONENT
========================================= */

export const RoomDimensions = memo(function RoomDimensions({
  room,
  scale,
  settings,
  onEdit,
}: RoomDimensionsProps) {
  if (!settings.visible || room.showDimensions === false) {
    return null;
  }

  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;

  const validGeometry =
    Number.isFinite(room.x) &&
    Number.isFinite(room.y) &&
    Number.isFinite(room.width) &&
    Number.isFinite(room.length) &&
    room.width >= DIMENSION_CONFIG.minRoomDimension &&
    room.length >= DIMENSION_CONFIG.minRoomDimension;

  if (!validGeometry) {
    return null;
  }

  /* =====================================
       SCREEN DIMENSIONS
    ===================================== */

  const screenWidth = room.width * PPM * safeScale;

  const screenHeight = room.length * PPM * safeScale;

  const fontSize = clamp(
    Number.isFinite(settings.fontSize) ? settings.fontSize : 11,
    DIMENSION_CONFIG.minFontSize,
    DIMENSION_CONFIG.maxFontSize,
  );

  const configuredOffset = Number.isFinite(settings.offset)
    ? Math.max(0, settings.offset) * PPM
    : 0.28 * PPM;

  const externalOffset = Math.max(
    configuredOffset,
    DIMENSION_CONFIG.minScreenOffset / safeScale,
  );

  const dimensions = createDimensions(room);

  const showInternal = settings.mode === "internal" || settings.mode === "all";

  const showExternal = settings.mode === "external" || settings.mode === "all";

  /* =====================================
       DIMENSION VISIBILITY
    ===================================== */

  const canRender = (dimension: DimensionDefinition) => {
    const length = dimension.value * PPM * safeScale;

    const label = formatMeasure(dimension.value, settings);

    const estimatedLabelWidth = label.length * fontSize * 0.6;

    return (
      length >=
      Math.max(DIMENSION_CONFIG.minScreenLength, estimatedLabelWidth + 18)
    );
  };

  /* =====================================
       EXTERNAL DIMENSIONS

       Uma cota horizontal e uma vertical
       por ambiente.
    ===================================== */

  const externalDimensions = dimensions.filter(
    (dimension) => dimension.side === "bottom" || dimension.side === "right",
  );

  /* =====================================
       INTERNAL DIMENSIONS

       Utiliza as extremidades opostas
       para reduzir a repetição visual.
    ===================================== */

  const internalDimensions = dimensions.filter(
    (dimension) => dimension.side === "top" || dimension.side === "left",
  );

  /* =====================================
       RENDER
    ===================================== */

  return (
    <>
      {/* COTAS EXTERNAS */}

      {showExternal &&
        externalDimensions
          .filter(canRender)
          .map((dimension) => (
            <DimensionLine
              key={`external-${room.id}-${dimension.side}`}
              start={dimension.start}
              end={dimension.end}
              normal={dimension.normal}
              offset={externalOffset}
              label={formatMeasure(dimension.value, settings)}
              scale={safeScale}
              color={settings.lineColor}
              textColor={settings.textColor}
              fontSize={fontSize}
              onEdit={() => onEdit(dimension.side)}
            />
          ))}

      {/* COTAS INTERNAS */}

      {showInternal &&
        internalDimensions
          .filter(canRender)
          .filter((dimension) => {
            const horizontal =
              dimension.side === "top" || dimension.side === "bottom";

            const availableSpace = horizontal ? screenHeight : screenWidth;

            return availableSpace >= 48;
          })
          .map((dimension) => {
            const horizontal =
              dimension.side === "top" || dimension.side === "bottom";

            const availableSpace = horizontal ? screenHeight : screenWidth;

            const internalOffset =
              clamp(
                availableSpace * 0.12,
                DIMENSION_CONFIG.minInternalOffset,
                DIMENSION_CONFIG.maxInternalOffset,
              ) / safeScale;

            return (
              <DimensionLine
                key={`internal-${room.id}-${dimension.side}`}
                start={dimension.start}
                end={dimension.end}
                normal={{
                  x: -dimension.normal.x,
                  y: -dimension.normal.y,
                }}
                offset={internalOffset}
                label={formatMeasure(dimension.value, settings)}
                scale={safeScale}
                color={settings.lineColor}
                textColor={settings.textColor}
                fontSize={fontSize}
                onEdit={() => onEdit(dimension.side)}
              />
            );
          })}
    </>
  );
});
