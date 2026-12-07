import { useEffect, useState } from 'react'

export type MarketingTheme = 'light' | 'dark'

const getInitialTheme = (): MarketingTheme => {
  const saved = localStorage.getItem('arqplan-theme') ?? localStorage.getItem('homestudio-theme')
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function useMarketingTheme() {
  const [theme, setTheme] = useState<MarketingTheme>(getInitialTheme)
  useEffect(() => { localStorage.setItem('arqplan-theme', theme) }, [theme])
  return { theme, toggleTheme: () => setTheme(value => value === 'dark' ? 'light' : 'dark') }
}
