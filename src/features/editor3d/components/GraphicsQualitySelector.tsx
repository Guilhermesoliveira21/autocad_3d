import { memo } from "react";
import { LIGHTING_PRESETS, type VisualLightingPreset } from "../lightingPresets";
import { usePlanStore } from "@/store";

const QUALITY_OPTIONS = [
  {
    value: "performance",
    label: "Desempenho",
    description: "Prioriza fluidez, estabilidade e menor consumo de recursos.",
    recommendedFor: "Computadores básicos e projetos grandes.",
    features: [
      "Renderização otimizada",
      "Sombras simplificadas",
      "Menor consumo de GPU",
    ],
  },
  {
    value: "balanced",
    label: "Equilibrado",
    description: "Equilíbrio entre qualidade visual e desempenho.",
    recommendedFor: "Edição diária de projetos.",
    features: [
      "Iluminação equilibrada",
      "Sombras moderadas",
      "Boa fluidez durante a edição",
    ],
  },
  {
    value: "high",
    label: "Alta qualidade",
    description: "Maior definição visual, iluminação e detalhes nas sombras.",
    recommendedFor: "Revisão visual e detalhamento de ambientes.",
    features: [
      "Sombras de maior resolução",
      "Materiais detalhados",
      "Maior definição visual",
    ],
  },
  {
    value: "ultra",
    label: "Ultra",
    description:
      "Prioriza a qualidade visual máxima disponível no motor gráfico.",
    recommendedFor:
      "Apresentações arquitetônicas e computadores com GPU dedicada.",
    features: [
      "Sombras de alta resolução",
      "Maior detalhamento gráfico",
      "Qualidade visual prioritária",
    ],
  },
] as const;

export type GraphicsQualityValue = (typeof QUALITY_OPTIONS)[number]["value"];

export const GRAPHICS_QUALITY_PROFILES = {
  performance: {
    label: "Desempenho",
    dpr: 1,
    antialias: true,
    shadows: true,
    shadowMapSize: 1024,
    contactShadows: false,
    ambientOcclusion: false,
    environmentIntensity: 0.85,
    exposure: 1,
    textureResolution: 512,
    geometryDetail: 2,
  },

  balanced: {
    label: "Equilibrado",
    dpr: 1.25,
    antialias: true,
    shadows: true,
    shadowMapSize: 1024,
    contactShadows: true,
    ambientOcclusion: false,
    environmentIntensity: 1,
    exposure: 1,
    textureResolution: 1024,
    geometryDetail: 3,
  },

  high: {
    label: "Alta qualidade",
    dpr: 1.5,
    antialias: true,
    shadows: true,
    shadowMapSize: 2048,
    contactShadows: true,
    ambientOcclusion: true,
    environmentIntensity: 1.1,
    exposure: 1,
    textureResolution: 2048,
    geometryDetail: 4,
  },

  ultra: {
    label: "Ultra",
    dpr: 2,
    antialias: true,
    shadows: true,
    shadowMapSize: 4096,
    contactShadows: true,
    ambientOcclusion: true,
    environmentIntensity: 1.15,
    exposure: 1,
    textureResolution: 4096,
    geometryDetail: 5,
  },
} as const;

export type GraphicsQualityProfile =
  (typeof GRAPHICS_QUALITY_PROFILES)[GraphicsQualityValue];

export function getGraphicsQualityProfile(
  quality: GraphicsQualityValue,
): GraphicsQualityProfile {
  return (
    GRAPHICS_QUALITY_PROFILES[quality] ?? GRAPHICS_QUALITY_PROFILES.balanced
  );
}

export const GraphicsQualitySelector = memo(function GraphicsQualitySelector({ lighting, onLightingChange }: { lighting?: VisualLightingPreset; onLightingChange?: (preset: VisualLightingPreset) => void } = {}) {
  const quality = usePlanStore((state) => state.graphicsQuality);

  const setQuality = usePlanStore((state) => state.setGraphicsQuality);

  const current =
    QUALITY_OPTIONS.find((option) => option.value === quality) ??
    QUALITY_OPTIONS[1];

  return (
    <div className="graphics-quality-container" data-quality={current.value}>
      <div
        className="quality-switch"
        role="group"
        aria-label="Qualidade gráfica"
      >
        {QUALITY_OPTIONS.map((option) => {
          const active = current.value === option.value;

          const tooltip = [
            option.description,
            "",
            ...option.features,
            "",
            option.recommendedFor,
          ].join("\n");

          return (
            <button
              key={option.value}
              type="button"
              title={tooltip}
              aria-label={option.label}
              aria-pressed={active}
              className={active ? "active" : ""}
              onClick={() => {
                if (!active) {
                  setQuality(option.value);
                }
              }}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {lighting && onLightingChange && <label className="scene-lighting-picker">
        <span>Iluminação</span>
        <select aria-label="Cenário de iluminação" value={lighting} onChange={e => onLightingChange(e.target.value as VisualLightingPreset)}>
          {Object.entries(LIGHTING_PRESETS).map(([value, preset]) => <option key={value} value={value}>{preset.label}</option>)}
        </select>
      </label>}
      <small className="graphics-quality-description" aria-live="polite">
        {current.description}
      </small>
    </div>
  );
});
