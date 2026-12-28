import type { ReactNode } from 'react'

const icon = (d: ReactNode) =>
  function Icon({ size = 18, className = '' }: { size?: number; className?: string }) {
    return (
      <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={`flex-none ${className}`}>
        {d}
      </svg>
    )
  }

export const SearchIcon = icon(<><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>)
/** Leaves the site. */
export const OutIcon = icon(<path d="M8 16l8.5-8.5M9.5 7.5h7v7" />)
export const ArrowIcon = icon(<path d="M5 12h14M13 6l6 6-6 6" />)
export const ChevronIcon = icon(<path d="M9 6l6 6-6 6" />)
