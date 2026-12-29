import { useEffect, useState } from 'react'

export const WORKSPACE_KEY = 'arqplan:workspace:v1'
export const PROFILES = [
  { id: 'architect', label: 'Arquitetura', library: 'construction', favorites: ['wall', 'room', 'measure'], hint: 'Paredes, ambientes e medidas à mão.' },
  { id: 'engineer', label: 'Engenharia', library: 'electrical', favorites: ['measure', 'cad', 'wall'], hint: 'Instalações e precisão. Cálculos técnicos exigem revisão especializada.' },
  { id: 'joiner', label: 'Marcenaria', library: 'planned', favorites: ['select', 'measure', 'pan'], hint: 'Comece pela biblioteca de planejados e personalize cada módulo.' },
  { id: 'interior', label: 'Design de interiores', library: 'furniture', favorites: ['select', 'room', 'measure'], hint: 'Mobiliário, materiais e organização de ambientes.' },
  { id: 'beginner', label: 'Iniciante', library: 'construction', favorites: ['wall', 'room', 'pan'], hint: 'Comece com uma parede (W) ou cômodo (R). Esc cancela; Ctrl+Z desfaz.' },
] as const
export type ProfileId = typeof PROFILES[number]['id']
export type Preferences = { left: number; right: number; dark: boolean; favorites: string[]; profile: ProfileId; leftOpen: boolean; rightOpen: boolean; analytics: boolean; profileFavorites: Partial<Record<ProfileId, string[]>> }
const defaults: Preferences = { left: 248, right: 294, dark: false, favorites: ['wall', 'room', 'pan'], profile: 'beginner', leftOpen: true, rightOpen: true, analytics: false, profileFavorites: {} }
export function readWorkspacePreferences(raw: string | null): Preferences {
  try {
    const value: unknown = JSON.parse(raw ?? 'null')
    if (!value || typeof value !== 'object' || Array.isArray(value)) return structuredClone(defaults)
    const p = value as Record<string, unknown>
    const limit = (v: unknown, min: number, max: number, fallback: number) => typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback
    return {
      left: limit(p.left, 200, 420, 248), right: limit(p.right, 240, 480, 294), dark: p.dark === true,
      favorites: Array.isArray(p.favorites) ? [...new Set(p.favorites.filter((x): x is string => typeof x === 'string' && ['select','area','wall','room','measure','offset','cad','pan'].includes(x)))] : [...defaults.favorites],
      profile: PROFILES.find(profile => profile.id === p.profile)?.id ?? defaults.profile,
      profileFavorites: Object.fromEntries(PROFILES.flatMap(profile => {
        const saved = p.profileFavorites;
        if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return [];
        const items = (saved as Record<string, unknown>)[profile.id];
        return Array.isArray(items) ? [[profile.id, [...new Set(items.filter((x): x is string => typeof x === 'string' && ['select','area','wall','room','measure','offset','cad','pan'].includes(x)))]]] : [];
      })),
      leftOpen: p.leftOpen !== false, rightOpen: p.rightOpen !== false, analytics: p.analytics === true,
    }
  } catch { return structuredClone(defaults) }
}
export function useWorkspacePreferences() {
  const [prefs, setPrefs] = useState(() => { try { return readWorkspacePreferences(localStorage.getItem(WORKSPACE_KEY)) } catch { return structuredClone(defaults) } })
  useEffect(() => { try { localStorage.setItem(WORKSPACE_KEY, JSON.stringify(prefs)) } catch { /* Preference storage may be unavailable. */ } }, [prefs])
  return [prefs, setPrefs] as const
}
