import { memo } from "react";

import {
  Expand,
  Eye,
  Focus,
  Presentation,
  Square,
  Activity,
  Box,
  Layers,
  Monitor,
  Timer,
  Gauge,
} from "lucide-react";

import type { CameraMode, SceneMetrics, WallDisplayMode } from "../types";

/* =========================================
   TYPES
========================================= */

type SceneViewControlsProps = {
  cameraMode: CameraMode;
  wallMode: WallDisplayMode;
  presentation: boolean;
  metrics: SceneMetrics;

  onCameraMode: (mode: CameraMode) => void;
  onWallMode: (mode: WallDisplayMode) => void;
  onPresentation: () => void;
  onRefit: () => void;
};

/* =========================================
   CAMERA OPTIONS
========================================= */

const CAMERA_OPTIONS: {
  value: CameraMode;
  label: string;
  description: string;
}[] = [
  {
    value: "perspective",
    label: "Perspectiva",
    description: "Visualização tridimensional natural.",
  },
  {
    value: "isometric",
    label: "Isométrica",
    description: "Vista arquitetônica ortográfica.",
  },
  {
    value: "top",
    label: "Superior",
    description: "Visualização superior da planta.",
  },
  {
    value: "front",
    label: "Frontal",
    description: "Elevação frontal do projeto.",
  },
  {
    value: "side",
    label: "Lateral",
    description: "Elevação lateral do projeto.",
  },
  {
    value: "walkthrough",
    label: "Passeio interno",
    description: "Visualização na altura dos olhos.",
  },
];

/* =========================================
   WALL OPTIONS
========================================= */

const WALL_OPTIONS: {
  value: WallDisplayMode;
  label: string;
  description: string;
}[] = [
  {
    value: "full",
    label: "Paredes completas",
    description: "Exibe a altura total das paredes.",
  },
  {
    value: "low",
    label: "Paredes baixas",
    description: "Reduz a altura visual das paredes.",
  },
  {
    value: "cutaway",
    label: "Corte automático",
    description: "Aplica cortes para visualizar o interior.",
  },
  {
    value: "open",
    label: "Planta aberta",
    description: "Exibe os ambientes com paredes reduzidas.",
  },
];

/* =========================================
   PERFORMANCE STATUS
========================================= */

function getPerformanceStatus(fps: number) {
  if (!Number.isFinite(fps) || fps <= 0) {
    return {
      label: "Calculando",
      color: "#94A3B8",
    };
  }

  if (fps >= 90) {
    return {
      label: "Desempenho máximo",
      color: "#059669",
    };
  }

  if (fps >= 55) {
    return {
      label: "Excelente",
      color: "#16A34A",
    };
  }

  if (fps >= 45) {
    return {
      label: "Muito bom",
      color: "#65A30D",
    };
  }

  if (fps >= 30) {
    return {
      label: "Estável",
      color: "#84CC16",
    };
  }

  if (fps >= 20) {
    return {
      label: "Moderado",
      color: "#D97706",
    };
  }

  return {
    label: "Baixo desempenho",
    color: "#DC2626",
  };
}

/* =========================================
   FORMATTERS
========================================= */

const integerFormatter = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 0,
});

const decimalFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});

function formatNumber(value: number) {
  return Number.isFinite(value)
    ? integerFormatter.format(Math.max(0, value))
    : "—";
}

function formatDecimal(value?: number) {
  return typeof value === "number" && Number.isFinite(value)
    ? decimalFormatter.format(value)
    : "—";
}

function resolveFrameTime(metrics: SceneMetrics) {
  if (
    typeof metrics.frameTime === "number" &&
    Number.isFinite(metrics.frameTime) &&
    metrics.frameTime > 0
  ) {
    return metrics.frameTime;
  }

  return Number.isFinite(metrics.fps) && metrics.fps > 0
    ? 1000 / metrics.fps
    : undefined;
}

/* =========================================
   COMPONENT
========================================= */

export const SceneViewControls = memo(function SceneViewControls({
  cameraMode,
  wallMode,
  presentation,
  metrics,
  onCameraMode,
  onWallMode,
  onPresentation,
  onRefit,
}: SceneViewControlsProps) {
  const camera = CAMERA_OPTIONS.find((option) => option.value === cameraMode);

  const wall = WALL_OPTIONS.find((option) => option.value === wallMode);

  const performance = getPerformanceStatus(metrics.fps);

  const frameTime = resolveFrameTime(metrics);

  const hasPixelRatio =
    typeof metrics.pixelRatio === "number" &&
    Number.isFinite(metrics.pixelRatio) &&
    metrics.pixelRatio > 0;

  return (
    <div
      className={`scene-view-controls ${presentation ? "is-presentation" : ""}`}
      role="group"
      aria-label="Controles de visualização 3D"
    >
      {/* CAMERA */}

      <div className="scene-control-group">
        <label className="scene-control-field" title={camera?.description}>
          <Eye size={16} strokeWidth={1.8} aria-hidden="true" />

          <span>Câmera</span>

          <select
            aria-label="Modo da câmera"
            value={cameraMode}
            onChange={(event) => onCameraMode(event.target.value as CameraMode)}
          >
            {CAMERA_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="scene-control-divider" aria-hidden="true" />

      {/* WALLS */}

      <div className="scene-control-group">
        <label className="scene-control-field" title={wall?.description}>
          <Square size={16} strokeWidth={1.8} aria-hidden="true" />

          <span>Paredes</span>

          <select
            aria-label="Visualização das paredes"
            value={wallMode}
            onChange={(event) =>
              onWallMode(event.target.value as WallDisplayMode)
            }
          >
            {WALL_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="scene-control-divider" aria-hidden="true" />

      {/* ACTIONS */}

      <div className="scene-control-actions">
        <button
          type="button"
          className="scene-action-button"
          onClick={onRefit}
          title="Centralizar e enquadrar o projeto"
          aria-label="Enquadrar projeto"
        >
          <Focus size={16} strokeWidth={1.8} aria-hidden="true" />

          <span>Enquadrar</span>
        </button>

        <button
          type="button"
          className={`scene-action-button ${presentation ? "active" : ""}`}
          aria-pressed={presentation}
          onClick={onPresentation}
          title={
            presentation
              ? "Sair do modo apresentação"
              : "Ativar apresentação arquitetônica"
          }
        >
          {presentation ? (
            <Expand size={16} strokeWidth={1.8} aria-hidden="true" />
          ) : (
            <Presentation size={16} strokeWidth={1.8} aria-hidden="true" />
          )}

          <span>{presentation ? "Sair da apresentação" : "Apresentar"}</span>
        </button>
      </div>

      {/* PERFORMANCE METRICS */}

      {!presentation && (
        <>
          <div className="scene-control-divider" aria-hidden="true" />

          <output
            className="scene-performance"
            aria-label="Desempenho do motor gráfico"
            aria-live="off"
            title={`Desempenho: ${performance.label}`}
          >
            {/* FPS */}

            <div className="scene-performance-item" title={performance.label}>
              <Activity size={14} color={performance.color} />

              <strong
                style={{
                  color: performance.color,
                }}
              >
                {metrics.fps > 0 ? `${formatNumber(metrics.fps)} FPS` : "— FPS"}
              </strong>

              <span
                className="scene-performance-status"
                style={{
                  backgroundColor: performance.color,
                }}
                aria-hidden="true"
              />
            </div>

            {/* FRAME TIME */}

            <div
              className="scene-performance-item"
              title="Intervalo médio entre frames"
            >
              <Timer size={14} />

              <span>{formatDecimal(frameTime)} ms</span>
            </div>

            {/* DRAW CALLS */}

            <div
              className="scene-performance-item"
              title="Média de chamadas de renderização por frame"
            >
              <Layers size={14} />

              <span>
                {formatNumber(metrics.drawCalls)}
                {" chamadas"}
              </span>
            </div>

            {/* TRIANGLES */}

            <div
              className="scene-performance-item"
              title="Média de triângulos renderizados por frame"
            >
              <Box size={14} />

              <span>
                {formatNumber(metrics.triangles)}
                {" tri"}
              </span>
            </div>

            {/* TEXTURES */}

            <div
              className="scene-performance-item"
              title="Texturas alocadas pelo renderizador"
            >
              <Monitor size={14} />

              <span>
                {formatNumber(metrics.textures)}
                {" texturas"}
              </span>
            </div>

            {/* GEOMETRIES */}

            <div
              className="scene-performance-item"
              title="Geometrias alocadas pelo renderizador"
            >
              <Square size={14} />

              <span>
                {formatNumber(metrics.geometries)}
                {" geom"}
              </span>
            </div>

            {/* PIXEL RATIO */}

            {hasPixelRatio && (
              <div
                className="scene-performance-item"
                title="Densidade de pixels da renderização"
              >
                <Gauge size={14} />

                <span>{formatDecimal(metrics.pixelRatio)}x DPR</span>
              </div>
            )}
          </output>
        </>
      )}
    </div>
  );
});
