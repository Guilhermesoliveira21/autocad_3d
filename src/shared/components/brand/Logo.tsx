import type { HTMLAttributes } from 'react'
import type { BrandTone } from '@/app/config/brand.config'
import { brandConfig } from '@/app/config/brand.config'
import { BrandIcon } from './BrandIcon'
import { BrandName } from './BrandName'

type LogoProps = HTMLAttributes<HTMLSpanElement> & { tone?: BrandTone; orientation?: 'horizontal' | 'symbol'; showStudio?: boolean }

export function Logo({ tone = 'dark', orientation = 'horizontal', showStudio = true, className = '', ...props }: LogoProps) {
  return <span className={`brand-logo brand-logo-${orientation} ${className}`.trim()} aria-label={brandConfig.name} {...props}><BrandIcon className="brand-icon" title="" />{orientation === 'horizontal' && <BrandName tone={tone} showStudio={showStudio} />}</span>
}

export { BrandIcon } from './BrandIcon'
export { BrandName } from './BrandName'
