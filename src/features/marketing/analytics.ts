export type MarketingEventName =
  | 'try_free_clicked'
  | 'demo_opened'
  | 'demo_view_changed'
  | 'pricing_interest_clicked'
  | 'interest_form_validated'

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const

export function getMarketingAttribution() {
  if (typeof window === 'undefined') return {}
  const params = new URLSearchParams(window.location.search)
  return Object.fromEntries(UTM_KEYS.flatMap(key => params.get(key) ? [[key, params.get(key)]] : []))
}

export function trackMarketingEvent(name: MarketingEventName, detail: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('arqplan:marketing', {
    detail: { name, detail, attribution: getMarketingAttribution(), timestamp: new Date().toISOString() },
  }))
}
