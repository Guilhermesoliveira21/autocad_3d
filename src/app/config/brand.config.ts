export const brandConfig = {
  name: 'ArqPlan Studio',
  shortName: 'ArqPlan',
  nameParts: { primary: 'Arq', accent: 'Plan', descriptor: 'STUDIO' },
  slogan: 'Seu projeto. Infinitas possibilidades.',
  description: 'Plataforma para criação de plantas arquitetônicas em 2D, visualização 3D e planejamento de ambientes.',
  colors: {
    primary: '#34D399',
    secondary: '#059669',
    dark: '#0C1218',
    surface: '#162126',
    white: '#F8FAFC',
    muted: '#A8B5BF',
  },
  assets: {
    favicon: '/favicon.svg',
    icon: '/brand-icon.svg',
    horizontalLight: '/logo-horizontal-light.svg',
    horizontalDark: '/logo-horizontal-dark.svg',
  },
} as const

export type BrandTone = 'light' | 'dark'
