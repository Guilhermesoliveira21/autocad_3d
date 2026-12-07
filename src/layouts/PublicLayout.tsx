import { Outlet } from 'react-router-dom'
import { MarketingFooter, MarketingHeader } from '@/features/marketing/components/MarketingNavigation'
import { useMarketingTheme } from '@/features/marketing/hooks/useMarketingTheme'

export default function PublicLayout() {
  const { theme, toggleTheme } = useMarketingTheme()
  return <div className="public-shell" data-theme={theme}><MarketingHeader theme={theme} onThemeToggle={toggleTheme} /><Outlet /><MarketingFooter /></div>
}
