import { cn } from '@/lib/utils'

/** Decorative brand mark; the adjacent wordmark provides its accessible name. */
export function BrandIcon({ className }: { className?: string }) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 100 100" fill="none" className={cn('size-9 shrink-0 text-primary', className)}>
    <path
      d="M 12 86 H 31 Q 37 86 37 80 V 60 Q 37 54 43 54 H 62 Q 68 54 68 48 V 29 Q 68 23 74 23 H 88"
      stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"
    />
    <rect x="81" y="5" width="14" height="14" rx="3" className="fill-[#a5bbd8] dark:fill-accent-foreground" />
  </svg>
}
