import { useId, type SVGProps } from 'react'

type BrandIconProps = SVGProps<SVGSVGElement> & { title?: string }

export function BrandIcon({ title = 'ArqPlan Studio', ...props }: BrandIconProps) {
  const titleId = useId()
  return <svg viewBox="0 0 64 64" role={title ? 'img' : undefined} aria-labelledby={title ? titleId : undefined} aria-hidden={title ? undefined : true} fill="none" {...props}>{title && <title id={titleId}>{title}</title>}<rect x="3" y="3" width="58" height="58" rx="12" fill="#0C1218"/><g stroke="#34D399" strokeWidth="3.5" strokeLinecap="square"><path d="M13 12H51M52 12V27M52 36V52H35M27 52H12V35M12 26V12"/><path d="M12 29H27M36 29H52M32 12V22M32 31V52"/></g><g stroke="#F8FAFC" strokeWidth="2" strokeLinecap="round"><path d="M27 29A9 9 0 0 1 36 38"/><path d="M32 22A8 8 0 0 0 24 30"/><path d="M27 52A8 8 0 0 1 35 44"/></g></svg>
}
