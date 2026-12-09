import { memo } from "react";

import { Group, Line, Rect, Text } from "react-konva";

import type { Point } from "../../types";

/* =========================================
   TYPES
========================================= */

type DimensionLineProps = {
  start: Point;
  end: Point;
  normal: Point;
  offset: number;
  label: string;
  scale: number;
  color: string;
  textColor: string;
  fontSize: number;
  onEdit?: () => void;
};

/* =========================================
   CONFIGURATION
========================================= */

const DIMENSION_STYLE = {
  lineWidth: 0.85,
  extensionWidth: 0.65,

  tickLength: 4.5,
  tickWidth: 1.25,

  extensionGap: 3,
  extensionOvershoot: 4,

  labelPadding: 5,
  labelGap: 3,

  minFontSize: 8,
  maxFontSize: 18,

  minScreenLength: 16,

  hitAreaHeight: 24,

  fontFamily: "Inter, DM Sans, sans-serif",
};

/* =========================================
   HELPERS
========================================= */

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

function isValidPoint(point: Point) {
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}

function normalizeAngle(angle: number) {
  if (angle > 90) return angle - 180;

  if (angle < -90) return angle + 180;

  return angle;
}

/* =========================================
   COMPONENT
========================================= */

export const DimensionLine = memo(function DimensionLine({
  start,
  end,
  normal,
  offset,
  label,
  scale,
  color,
  textColor,
  fontSize,
  onEdit,
}: DimensionLineProps) {
  /* =====================================
       VALIDATION
    ===================================== */

  if (
    !isValidPoint(start) ||
    !isValidPoint(end) ||
    !isValidPoint(normal) ||
    !Number.isFinite(offset)
  ) {
    return null;
  }

  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;

  const dx = end.x - start.x;
  const dy = end.y - start.y;

  const length = Math.hypot(dx, dy);

  if (
    !Number.isFinite(length) ||
    length < 0.000001 ||
    length * safeScale < DIMENSION_STYLE.minScreenLength
  ) {
    return null;
  }

  /* =====================================
       GEOMETRY
    ===================================== */

  const direction = {
    x: dx / length,
    y: dy / length,
  };

  const perpendicular = {
    x: -direction.y,
    y: direction.x,
  };

  const normalSign =
    normal.x * perpendicular.x + normal.y * perpendicular.y >= 0 ? 1 : -1;

  const offsetSign = offset < 0 ? -1 : 1;

  const unitNormal = {
    x: perpendicular.x * normalSign * offsetSign,
    y: perpendicular.y * normalSign * offsetSign,
  };

  const safeOffset = Math.abs(offset);

  const q1 = {
    x: start.x + unitNormal.x * safeOffset,
    y: start.y + unitNormal.y * safeOffset,
  };

  const q2 = {
    x: end.x + unitNormal.x * safeOffset,
    y: end.y + unitNormal.y * safeOffset,
  };

  const center = {
    x: (q1.x + q2.x) / 2,
    y: (q1.y + q2.y) / 2,
  };

  const angle = Math.atan2(dy, dx) * (180 / Math.PI);

  const displayAngle = normalizeAngle(angle);

  /* =====================================
       RESPONSIVE STYLE
    ===================================== */

  const lineWidth = DIMENSION_STYLE.lineWidth / safeScale;

  const extensionWidth = DIMENSION_STYLE.extensionWidth / safeScale;

  const tickWidth = DIMENSION_STYLE.tickWidth / safeScale;

  const tickLength = DIMENSION_STYLE.tickLength / safeScale;

  const extensionGap = Math.min(
    DIMENSION_STYLE.extensionGap / safeScale,
    safeOffset,
  );

  const extensionOvershoot = DIMENSION_STYLE.extensionOvershoot / safeScale;

  const safeFontSize = clamp(
    Number.isFinite(fontSize) ? fontSize : 11,
    DIMENSION_STYLE.minFontSize,
    DIMENSION_STYLE.maxFontSize,
  );

  const worldFontSize = safeFontSize / safeScale;

  /* =====================================
       LABEL DIMENSIONS
    ===================================== */

  const labelWidth = Math.max(
    24,
    label.length * safeFontSize * 0.68 + DIMENSION_STYLE.labelPadding * 2,
  );

  const worldLabelWidth = labelWidth / safeScale;

  const labelHeight = (safeFontSize + 6) / safeScale;

  const labelGap = DIMENSION_STYLE.labelGap / safeScale;

  const requiredLength = worldLabelWidth + tickLength * 4;

  const labelFits = length >= requiredLength;

  /* =====================================
       LABEL POSITION
    ===================================== */

  const labelPosition = labelFits
    ? center
    : {
        x: center.x + unitNormal.x * (labelHeight / 2 + labelGap),

        y: center.y + unitNormal.y * (labelHeight / 2 + labelGap),
      };

  /* =====================================
       EXTENSION LINES
    ===================================== */

  const extensionStart1 = {
    x: start.x + unitNormal.x * extensionGap,
    y: start.y + unitNormal.y * extensionGap,
  };

  const extensionStart2 = {
    x: end.x + unitNormal.x * extensionGap,
    y: end.y + unitNormal.y * extensionGap,
  };

  const extensionEnd1 = {
    x: q1.x + unitNormal.x * extensionOvershoot,
    y: q1.y + unitNormal.y * extensionOvershoot,
  };

  const extensionEnd2 = {
    x: q2.x + unitNormal.x * extensionOvershoot,
    y: q2.y + unitNormal.y * extensionOvershoot,
  };

  /* =====================================
       ARCHITECTURAL TICKS
    ===================================== */

  const tickDirection = {
    x: (direction.x + perpendicular.x) / Math.sqrt(2),

    y: (direction.y + perpendicular.y) / Math.sqrt(2),
  };

  const createTick = (point: Point) => [
    point.x - tickDirection.x * tickLength,
    point.y - tickDirection.y * tickLength,

    point.x + tickDirection.x * tickLength,
    point.y + tickDirection.y * tickLength,
  ];

  /* =====================================
       DIMENSION LINE GAP
    ===================================== */

  const halfGap = worldLabelWidth / 2 + labelGap;

  const gapStart = {
    x: center.x - direction.x * halfGap,
    y: center.y - direction.y * halfGap,
  };

  const gapEnd = {
    x: center.x + direction.x * halfGap,
    y: center.y + direction.y * halfGap,
  };

  /* =====================================
       CURSOR
    ===================================== */

  const updateCursor = (
    event: {
      target: {
        getStage: () => {
          container: () => HTMLElement;
        } | null;
      };
    },
    cursor: string,
  ) => {
    const stage = event.target.getStage();

    if (stage) {
      stage.container().style.cursor = cursor;
    }
  };

  /* =====================================
       RENDER
    ===================================== */

  return (
    <Group listening={Boolean(onEdit)}>
      {/* PRIMEIRA LINHA AUXILIAR */}

      <Line
        points={[
          extensionStart1.x,
          extensionStart1.y,
          extensionEnd1.x,
          extensionEnd1.y,
        ]}
        stroke={color}
        strokeWidth={extensionWidth}
        opacity={0.85}
        lineCap="butt"
        listening={false}
        perfectDrawEnabled={false}
      />

      {/* SEGUNDA LINHA AUXILIAR */}

      <Line
        points={[
          extensionStart2.x,
          extensionStart2.y,
          extensionEnd2.x,
          extensionEnd2.y,
        ]}
        stroke={color}
        strokeWidth={extensionWidth}
        opacity={0.85}
        lineCap="butt"
        listening={false}
        perfectDrawEnabled={false}
      />

      {/* LINHA PRINCIPAL */}

      {labelFits ? (
        <>
          <Line
            points={[q1.x, q1.y, gapStart.x, gapStart.y]}
            stroke={color}
            strokeWidth={lineWidth}
            lineCap="butt"
            listening={false}
            perfectDrawEnabled={false}
          />

          <Line
            points={[gapEnd.x, gapEnd.y, q2.x, q2.y]}
            stroke={color}
            strokeWidth={lineWidth}
            lineCap="butt"
            listening={false}
            perfectDrawEnabled={false}
          />
        </>
      ) : (
        <Line
          points={[q1.x, q1.y, q2.x, q2.y]}
          stroke={color}
          strokeWidth={lineWidth}
          listening={false}
          perfectDrawEnabled={false}
        />
      )}

      {/* MARCADOR INICIAL */}

      <Line
        points={createTick(q1)}
        stroke={color}
        strokeWidth={tickWidth}
        lineCap="square"
        listening={false}
        perfectDrawEnabled={false}
      />

      {/* MARCADOR FINAL */}

      <Line
        points={createTick(q2)}
        stroke={color}
        strokeWidth={tickWidth}
        lineCap="square"
        listening={false}
        perfectDrawEnabled={false}
      />

      {/* ETIQUETA DA COTA */}

      <Group
        x={labelPosition.x}
        y={labelPosition.y}
        rotation={displayAngle}
        listening={Boolean(onEdit)}
        onMouseDown={(event) => {
          if (onEdit) {
            event.cancelBubble = true;
          }
        }}
        onDblClick={(event) => {
          if (!onEdit) return;

          event.cancelBubble = true;

          onEdit();
        }}
        onDblTap={(event) => {
          if (!onEdit) return;

          event.cancelBubble = true;

          onEdit();
        }}
        onMouseEnter={(event) => {
          if (onEdit) {
            updateCursor(event, "pointer");
          }
        }}
        onMouseLeave={(event) => {
          if (onEdit) {
            updateCursor(event, "default");
          }
        }}
      >
        {/* ÁREA DE INTERAÇÃO INVISÍVEL */}

        {onEdit && (
          <Rect
            x={-worldLabelWidth / 2}
            y={-DIMENSION_STYLE.hitAreaHeight / 2 / safeScale}
            width={worldLabelWidth}
            height={DIMENSION_STYLE.hitAreaHeight / safeScale}
            fill="rgba(0,0,0,0.001)"
          />
        )}

        {/* TEXTO DA MEDIDA */}

        <Text
          x={-worldLabelWidth / 2}
          y={-labelHeight / 2}
          width={worldLabelWidth}
          height={labelHeight}
          text={label}
          align="center"
          verticalAlign="middle"
          fontSize={worldFontSize}
          fontFamily={DIMENSION_STYLE.fontFamily}
          fontStyle="normal"
          fill={textColor}
          wrap="none"
          listening={false}
          perfectDrawEnabled={false}
        />
      </Group>
    </Group>
  );
});
