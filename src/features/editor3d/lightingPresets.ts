export const LIGHTING_PRESETS = {
  studio: { label: "Estúdio", sky: "#edf4ff", ground: "#c3b6a5", sun: "#fff4e5", fill: "#e6efff", direction: [0.85, 1.3, 0.65], power: 2.1, ambient: 0.43, bounce: 0.32, environment: 0.85 },
  daylight: { label: "Luz natural", sky: "#e1edff", ground: "#c8b9a7", sun: "#fff4df", fill: "#e1edff", direction: [0.8, 1.6, -0.65], power: 2.8, ambient: 0.35, bounce: 0.24, environment: 0.9 },
  overcast: { label: "Dia nublado", sky: "#f0f4ff", ground: "#bfc4c5", sun: "#f3f6ff", fill: "#ffffff", direction: [0.4, 1.8, 0.6], power: 0.95, ambient: 0.65, bounce: 0.4, environment: 1.1 },
  sunset: { label: "Fim de tarde", sky: "#c7d9fa", ground: "#b99b86", sun: "#ffd09a", fill: "#d6e3ff", direction: [-1.3, 0.48, 0.7], power: 2.6, ambient: 0.3, bounce: 0.28, environment: 0.7 },
  night: { label: "Noturno", sky: "#9db7ed", ground: "#575c68", sun: "#b8cfff", fill: "#f4d6a9", direction: [0.7, 1.2, -0.6], power: 0.32, ambient: 0.24, bounce: 0.12, environment: 0.3 },
} as const;
export type VisualLightingPreset = keyof typeof LIGHTING_PRESETS;

