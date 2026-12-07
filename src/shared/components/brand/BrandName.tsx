import type { HTMLAttributes } from 'react'
import type { BrandTone } from '@/app/config/brand.config'
import { brandConfig } from '@/app/config/brand.config'

type BrandNameProps = HTMLAttributes<HTMLSpanElement> & { tone?: BrandTone; showStudio?: boolean }

export function BrandName({ tone = 'dark', showStudio = true, className = '', ...props }: BrandNameProps) {
  const { primary, accent, descriptor } = brandConfig.nameParts
  return <span className={`brand-name brand-name-${tone} ${className}`.trim()} {...props}><span className="brand-word"><b>{primary}</b><b>{accent}</b></span>{showStudio && <small>{descriptor}</small>}</span>
}
